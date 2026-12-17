import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  PACKAGE_SIZES,
  WRAPPING_PAPERS,
  RIBBON_COLORS,
  AVATARS,
  createRoom,
  joinRoom,
  addBotPlayer,
  removePlayer,
  updateSettings,
  submitGift,
  startGame,
  unwrapGift,
  stealGift,
  resolveFinalSwap,
  resetForNewGame,
  runBotTurn,
  findPlayerByToken,
  getClientState,
} from './gameEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const DEFAULT_DATA_PATH = path.resolve(__dirname, '../data/rooms.json');

const ALLOWED_REACTIONS = new Set(['🎁', '😂', '😱', '🔥', '❄️', '😈', '🎉', '❤️']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function getLanAddress() {
  try {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name] || []) {
        if (net.family === 'IPv4' && !net.internal) {
          return net.address;
        }
      }
    }
  } catch {
    // Some sandboxed environments restrict networkInterfaces()
  }
  return null;
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
    'CDN-Cache-Control': 'no-store',
  });
  res.end(payload);
}

export function createAppServer({
  persistPath = DEFAULT_DATA_PATH,
  botDelayMs = 1500,
} = {}) {
  const rooms = new Map(); // code -> room
  const subscribers = new Map(); // code -> Set<{ res, playerId }>
  const recentReactions = new Map(); // code -> Array<{ id, emoji, senderName, senderAvatar, timestamp }>
  const botTimers = new Map(); // code -> Timeout
  let saveTimer = null;

  // Load persisted rooms if available
  if (persistPath && fs.existsSync(persistPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(persistPath, 'utf8'));
      const cutoff = Date.now() - 48 * 60 * 60 * 1000;
      for (const room of raw.rooms || []) {
        if (room && room.code && (room.updatedAt || 0) > cutoff) {
          for (const p of room.players || []) {
            p.connected = Boolean(p.isBot);
            p.lastSeenAt = 0;
          }
          if (!room.version) room.version = 1;
          rooms.set(room.code, room);
        }
      }
    } catch {
      // Ignore corrupt persistence file
    }
  }

  function scheduleSave() {
    if (!persistPath) return;
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try {
        fs.mkdirSync(path.dirname(persistPath), { recursive: true });
        const payload = JSON.stringify({ rooms: Array.from(rooms.values()) }, null, 2);
        fs.writeFileSync(persistPath, payload, 'utf8');
      } catch {
        // Non-fatal persistence error
      }
    }, 300);
  }

  function broadcastState(room) {
    scheduleSave();
    const subs = subscribers.get(room.code);
    if (subs) {
      for (const sub of subs) {
        try {
          const state = getClientState(room, sub.playerId);
          sub.res.write(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
        } catch {
          subs.delete(sub);
        }
      }
    }
    maybeScheduleBotTurn(room);
  }

  function recordReaction(code, payload) {
    const now = Date.now();
    const list = recentReactions.get(code) || [];
    list.push({ ...payload, timestamp: now });
    const pruned = list.filter((r) => now - r.timestamp < 20000).slice(-25);
    recentReactions.set(code, pruned);
  }

  function getRecentReactions(code, sinceTs = 0) {
    const now = Date.now();
    const list = (recentReactions.get(code) || []).filter((r) => now - r.timestamp < 20000);
    recentReactions.set(code, list);
    return list.filter((r) => r.timestamp > sinceTs);
  }

  function broadcastReaction(code, payload) {
    recordReaction(code, payload);
    const subs = subscribers.get(code);
    if (!subs) return;
    const serialized = JSON.stringify(payload);
    for (const sub of subs) {
      try {
        sub.res.write(`event: reaction\ndata: ${serialized}\n\n`);
      } catch {
        subs.delete(sub);
      }
    }
  }

  function maybeScheduleBotTurn(room) {
    if (botTimers.has(room.code)) {
      clearTimeout(botTimers.get(room.code));
      botTimers.delete(room.code);
    }
    if (room.phase !== 'playing' && room.phase !== 'final_swap') return;
    const active = room.players.find((p) => p.id === room.activePlayerId);
    if (!active || !active.isBot) return;

    const timer = setTimeout(() => {
      botTimers.delete(room.code);
      if (!rooms.has(room.code)) return;
      const acted = runBotTurn(room);
      if (acted) {
        broadcastState(room);
      }
    }, botDelayMs);
    botTimers.set(room.code, timer);
  }

  function recomputePresence(room) {
    const now = Date.now();
    const subs = subscribers.get(room.code) || new Set();
    const connectedIds = new Set();
    for (const sub of subs) {
      if (sub.playerId) connectedIds.add(sub.playerId);
    }
    let changed = false;
    for (const p of room.players) {
      const nextConnected =
        Boolean(p.isBot) ||
        connectedIds.has(p.id) ||
        now - (p.lastSeenAt || 0) < 12000;
      if (Boolean(p.connected) !== nextConnected) {
        p.connected = nextConnected;
        changed = true;
      }
    }
    if (changed) {
      room.version = (room.version || 0) + 1;
      room.updatedAt = now;
    }
    return changed;
  }

  function getRoomOr404(code, res) {
    const normalized = String(code || '').trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) {
      sendJson(res, 404, { error: `Room "${normalized}" not found. Double-check the invite code!` });
      return null;
    }
    return room;
  }

  function getToken(req, urlObj) {
    return req.headers['x-player-token'] || urlObj.searchParams.get('token') || '';
  }

  function serveStatic(reqPath, res) {
    let target = reqPath === '/' ? '/index.html' : reqPath;
    // Prevent directory traversal
    const resolved = path.resolve(PUBLIC_DIR, `.${target}`);
    if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.readFile(resolved, (err, data) => {
      if (err) {
        // Fallback to index.html for clean URLs
        if (err.code === 'ENOENT' && !path.extname(target)) {
          fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err2, html) => {
            if (err2) {
              res.writeHead(404);
              res.end('Not Found');
              return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
          });
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
    });
  }

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;
    const method = req.method.toUpperCase();

    try {
      // Static files
      if (!pathname.startsWith('/api/')) {
        if (method !== 'GET' && method !== 'HEAD') {
          res.writeHead(405);
          res.end('Method Not Allowed');
          return;
        }
        serveStatic(pathname, res);
        return;
      }

      // GET /api/catalog
      if (method === 'GET' && pathname === '/api/catalog') {
        const lanIp = getLanAddress();
        sendJson(res, 200, {
          sizes: PACKAGE_SIZES,
          papers: WRAPPING_PAPERS,
          ribbons: RIBBON_COLORS,
          avatars: AVATARS,
          lanIp,
        });
        return;
      }

      // POST /api/rooms -> Create room
      if (method === 'POST' && pathname === '/api/rooms') {
        const body = await readJsonBody(req);
        const existingCodes = new Set(rooms.keys());
        const { room, playerId, playerToken } = createRoom(body, existingCodes);
        rooms.set(room.code, room);
        scheduleSave();
        sendJson(res, 201, {
          code: room.code,
          playerId,
          playerToken,
          state: getClientState(room, playerId),
        });
        return;
      }

      // Match /api/rooms/:code/...
      const roomMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9_-]+)(?:\/(.*))?$/);
      if (!roomMatch) {
        sendJson(res, 404, { error: 'API endpoint not found.' });
        return;
      }

      const code = roomMatch[1].toUpperCase();
      const subPath = roomMatch[2] || '';
      const room = getRoomOr404(code, res);
      if (!room) return;

      // GET /api/rooms/:code
      if (method === 'GET' && subPath === '') {
        const token = getToken(req, urlObj);
        const viewer = findPlayerByToken(room, token);
        if (viewer) {
          viewer.lastSeenAt = Date.now();
          const presenceChanged = recomputePresence(room);
          if (presenceChanged) {
            broadcastState(room);
          }

          const sinceParam = urlObj.searchParams.get('since');
          const sinceVersion = sinceParam !== null ? Number.parseInt(sinceParam, 10) : NaN;
          const sinceRxTs = Number.parseInt(urlObj.searchParams.get('sinceRx') || '0', 10) || 0;
          const reactions = sinceRxTs > 0 ? getRecentReactions(room.code, sinceRxTs) : [];
          const currentVersion = room.version || 1;

          if (!Number.isNaN(sinceVersion) && sinceVersion === currentVersion) {
            sendJson(res, 200, {
              exists: true,
              authenticated: true,
              unchanged: true,
              version: currentVersion,
              reactions,
            });
            return;
          }

          sendJson(res, 200, {
            exists: true,
            authenticated: true,
            unchanged: false,
            version: currentVersion,
            state: getClientState(room, viewer.id),
            reactions,
          });
        } else {
          sendJson(res, 200, {
            exists: true,
            authenticated: false,
            summary: {
              code: room.code,
              title: room.title,
              phase: room.phase,
              playerCount: room.players.length,
              giftCount: room.gifts.length,
            },
          });
        }
        return;
      }

      // GET /api/rooms/:code/stream (SSE — HTTP/2 & Cloudflare Tunnel safe)
      if (method === 'GET' && subPath === 'stream') {
        const token = getToken(req, urlObj);
        const viewer = findPlayerByToken(room, token);
        if (!viewer) {
          sendJson(res, 401, { error: 'Invalid player session for stream.' });
          return;
        }

        req.setTimeout(0);
        res.setTimeout(0);
        req.socket?.setNoDelay?.(true);

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, no-transform',
          'CDN-Cache-Control': 'no-store',
          'X-Accel-Buffering': 'no',
        });
        res.flushHeaders?.();
        res.write('retry: 2000\n\n');

        const sub = { res, playerId: viewer.id };
        if (!subscribers.has(room.code)) {
          subscribers.set(room.code, new Set());
        }
        subscribers.get(room.code).add(sub);
        viewer.lastSeenAt = Date.now();
        recomputePresence(room);

        // Immediately push current state to all clients so presence updates
        broadcastState(room);

        const heartbeat = setInterval(() => {
          try {
            viewer.lastSeenAt = Date.now();
            res.write(`event: ping\ndata: ${Date.now()}\n\n`);
          } catch {
            clearInterval(heartbeat);
          }
        }, 12000);

        req.on('close', () => {
          clearInterval(heartbeat);
          const set = subscribers.get(room.code);
          if (set) {
            set.delete(sub);
            if (set.size === 0) subscribers.delete(room.code);
          }
          if (rooms.has(room.code)) {
            if (recomputePresence(room)) {
              broadcastState(room);
            }
          }
        });
        return;
      }

      // POST /api/rooms/:code/join
      if (method === 'POST' && subPath === 'join') {
        const body = await readJsonBody(req);
        const { playerId, playerToken } = joinRoom(room, body);
        broadcastState(room);
        sendJson(res, 200, {
          code: room.code,
          playerId,
          playerToken,
          state: getClientState(room, playerId),
        });
        return;
      }

      // All remaining endpoints require a valid player token
      const token = getToken(req, urlObj);
      const actor = findPlayerByToken(room, token);
      if (!actor) {
        sendJson(res, 401, { error: 'Unauthorized player session.' });
        return;
      }

      // POST /api/rooms/:code/gift
      if (method === 'POST' && subPath === 'gift') {
        const body = await readJsonBody(req);
        submitGift(room, token, body);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/settings
      if (method === 'POST' && subPath === 'settings') {
        const body = await readJsonBody(req);
        updateSettings(room, token, body);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/bot
      if (method === 'POST' && subPath === 'bot') {
        addBotPlayer(room, token);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // DELETE /api/rooms/:code/players/:playerId
      const removeMatch = subPath.match(/^players\/([A-Za-z0-9_-]+)$/);
      if (method === 'DELETE' && removeMatch) {
        removePlayer(room, token, removeMatch[1]);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/start
      if (method === 'POST' && subPath === 'start') {
        startGame(room, token);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/unwrap
      if (method === 'POST' && subPath === 'unwrap') {
        const body = await readJsonBody(req);
        unwrapGift(room, token, body.giftId);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/steal
      if (method === 'POST' && subPath === 'steal') {
        const body = await readJsonBody(req);
        stealGift(room, token, body.giftId);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/final-swap
      if (method === 'POST' && subPath === 'final-swap') {
        const body = await readJsonBody(req);
        resolveFinalSwap(room, token, {
          keep: Boolean(body.keep),
          giftId: body.giftId || null,
        });
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/reset
      if (method === 'POST' && subPath === 'reset') {
        resetForNewGame(room, token);
        broadcastState(room);
        sendJson(res, 200, { state: getClientState(room, actor.id) });
        return;
      }

      // POST /api/rooms/:code/react
      if (method === 'POST' && subPath === 'react') {
        const body = await readJsonBody(req);
        const emoji = ALLOWED_REACTIONS.has(body.emoji) ? body.emoji : '🎁';
        const reaction = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          emoji,
          senderName: actor.name,
          senderAvatar: actor.avatar,
          timestamp: Date.now(),
        };
        broadcastReaction(room.code, reaction);
        sendJson(res, 200, { ok: true, reaction });
        return;
      }

      sendJson(res, 404, { error: 'Unknown action.' });
    } catch (err) {
      sendJson(res, 400, { error: err?.message || 'Something went wrong.' });
    }
  });

  function closeAll() {
    for (const timer of botTimers.values()) clearTimeout(timer);
    botTimers.clear();
    if (saveTimer) clearTimeout(saveTimer);
    for (const subs of subscribers.values()) {
      for (const sub of subs) {
        try {
          sub.res.end();
        } catch {
          // ignore
        }
      }
    }
    subscribers.clear();
  }

  return { server, rooms, closeAll };
}

// Start server if invoked directly
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const PORT = Number.parseInt(process.env.PORT || '3000', 10);
  const HOST = process.env.HOST || '0.0.0.0';
  const { server } = createAppServer();
  server.listen(PORT, HOST, () => {
    const lan = getLanAddress();
    console.log('\n🎄 Virtual White Elephant Server Running!');
    console.log(`   Local:   http://localhost:${PORT}`);
    if (lan) {
      console.log(`   Network: http://${lan}:${PORT}  (share with friends on Wi-Fi!)`);
    }
    console.log('');
  });
}
