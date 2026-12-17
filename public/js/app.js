import { renderGiftSVG, renderPaperSwatchSVG, SIZE_SPECS } from './gifts.js';
import { renderTreeSVG, renderUnderTreeGifts } from './tree.js';
import { sound } from './sound.js';

const GIFT_EMOJIS = ['🎁', '☕', '🕯️', '🧦', '🍫', '🎲', '🎧', '🪴', '🧸', '🌶️', '🍳', '🕹️', '🧣', '🍾'];
const REACTION_EMOJIS = ['🎁', '😂', '😱', '🔥', '❄️', '😈', '🎉', '❤️'];

const state = {
  catalog: null,
  lanIp: null,
  session: null, // { code, playerId, playerToken }
  room: null,
  connected: false,
  eventSource: null,
  syncTimer: null,
  syncInFlight: false,
  lastSseActivityAt: 0,
  lastRenderedVersion: null,
  lastReactionTs: Date.now(),
  seenReactionIds: new Set(),
  landingTab: 'create', // 'create' | 'join'
  landingDraft: {
    name: '',
    partyTitle: '',
    code: '',
    avatar: '🦌',
    joinSummary: null,
  },
  workbenchOpen: false,
  workbenchDraft: {
    title: '',
    description: '',
    link: '',
    emoji: '🎁',
    size: 'medium',
    paper: 'tartan',
    ribbon: 'gold',
  },
  revealModal: null, // lastAction object shown in modal
  seenActionId: null,
  busy: false,
};

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastContainer = document.getElementById('toast-container');
const reactionsLayer = document.getElementById('reactions-layer');

// ============================================================================
// Utilities
// ============================================================================

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function saveSession(session) {
  state.session = session;
  if (session) {
    sessionStorage.setItem('we_session', JSON.stringify(session));
    const url = new URL(window.location.href);
    url.searchParams.set('room', session.code);
    window.history.replaceState({}, '', url.toString());
  } else {
    sessionStorage.removeItem('we_session');
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }
}

function loadSession() {
  try {
    const raw = sessionStorage.getItem('we_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.session?.playerToken) {
    headers['x-player-token'] = state.session.playerToken;
  }
  const res = await fetch(path, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// ============================================================================
// Snowfall & Confetti Canvases
// ============================================================================

function initSnowfall() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const flakes = Array.from({ length: 54 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1 + Math.random() * 2.4,
    vy: 0.35 + Math.random() * 0.85,
    vx: (Math.random() - 0.5) * 0.4,
    alpha: 0.25 + Math.random() * 0.5,
  }));

  window.addEventListener('resize', () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.y * 0.01) * 0.25;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = Math.random() * w;
      }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 250, 255, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
}

let confettiParticles = [];
let confettiRunning = false;

function launchConfetti(count = 75) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#eab949', '#d1383e', '#2d9667', '#7ad7e8', '#fdf6e9', '#ff9e80'];

  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x: canvas.width * (0.25 + Math.random() * 0.5),
      y: canvas.height * 0.32,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[i % colors.length],
      life: 1,
    });
  }

  if (confettiRunning) return;
  confettiRunning = true;

  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParticles = confettiParticles.filter((p) => p.life > 0.02);
    for (const p of confettiParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.life -= 0.012;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (confettiParticles.length > 0) {
      requestAnimationFrame(step);
    } else {
      confettiRunning = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  step();
}

function spawnFloatingReaction(rx) {
  if (!rx || !rx.emoji) return;
  if (rx.id) {
    if (state.seenReactionIds.has(rx.id)) return;
    state.seenReactionIds.add(rx.id);
    if (state.seenReactionIds.size > 100) {
      const first = state.seenReactionIds.values().next().value;
      state.seenReactionIds.delete(first);
    }
  }
  if (rx.timestamp && rx.timestamp > state.lastReactionTs) {
    state.lastReactionTs = rx.timestamp;
  }

  const el = document.createElement('div');
  el.className = 'floating-reaction';
  const leftPct = 14 + Math.random() * 72;
  el.style.left = `${leftPct}%`;
  el.innerHTML = `
    <span class="rx-emoji">${escapeHtml(rx.emoji)}</span>
    <span class="rx-name">${escapeHtml(rx.senderName || '')}</span>
  `;
  reactionsLayer.appendChild(el);
  sound.playPop();
  setTimeout(() => el.remove(), 2700);
}

// ============================================================================
// Real-Time Sync (SSE + Automatic Smart Polling Fallback)
// ============================================================================

function stopSyncLoop() {
  if (state.syncTimer) {
    clearTimeout(state.syncTimer);
    state.syncTimer = null;
  }
}

function disconnectStream() {
  stopSyncLoop();
  if (state.eventSource) {
    state.eventSource.close();
    state.eventSource = null;
  }
  state.connected = false;
  state.lastSseActivityAt = 0;
}

function scheduleNextSync() {
  stopSyncLoop();
  if (!state.session) return;
  const sseHealthy = Date.now() - state.lastSseActivityAt < 18000;
  // Poll every 1.2s when SSE is buffered/stalled (e.g. Cloudflare/proxy/mobile),
  // or every 3.5s as a tiny lightweight safety check when SSE is streaming cleanly.
  const delayMs = sseHealthy ? 3500 : 1200;
  state.syncTimer = setTimeout(async () => {
    await syncNow();
    scheduleNextSync();
  }, delayMs);
}

async function syncNow() {
  if (!state.session || state.syncInFlight) return;
  state.syncInFlight = true;
  try {
    const { code } = state.session;
    const since = state.room?.version ?? 0;
    const sinceRx = state.lastReactionTs || 0;
    const data = await api(
      `/api/rooms/${encodeURIComponent(code)}?since=${encodeURIComponent(since)}&sinceRx=${encodeURIComponent(sinceRx)}`
    );
    if (!state.connected) {
      state.connected = true;
      renderApp();
    }
    if (Array.isArray(data.reactions)) {
      for (const rx of data.reactions) {
        spawnFloatingReaction(rx);
      }
    }
    if (!data.unchanged && data.state) {
      applyIncomingRoomState(data.state);
    }
  } catch (err) {
    // Only mark offline if SSE is also inactive
    if (Date.now() - state.lastSseActivityAt >= 18000 && state.connected) {
      state.connected = false;
      renderApp();
    }
  } finally {
    state.syncInFlight = false;
  }
}

function connectStream() {
  disconnectStream();
  if (!state.session) return;

  state.lastReactionTs = Date.now();
  const { code, playerToken } = state.session;
  const url = `/api/rooms/${encodeURIComponent(code)}/stream?token=${encodeURIComponent(playerToken)}`;
  const es = new EventSource(url);
  state.eventSource = es;

  es.onopen = () => {
    state.connected = true;
    renderApp();
  };

  es.addEventListener('ping', () => {
    state.lastSseActivityAt = Date.now();
    if (!state.connected) {
      state.connected = true;
      renderApp();
    }
  });

  es.addEventListener('state', (ev) => {
    state.lastSseActivityAt = Date.now();
    try {
      const nextRoom = JSON.parse(ev.data);
      applyIncomingRoomState(nextRoom);
    } catch {
      // ignore malformed event
    }
  });

  es.addEventListener('reaction', (ev) => {
    state.lastSseActivityAt = Date.now();
    try {
      const rx = JSON.parse(ev.data);
      spawnFloatingReaction(rx);
    } catch {
      // ignore
    }
  });

  es.onerror = () => {
    // Immediately pull fresh state via fallback sync when SSE hiccups
    state.lastSseActivityAt = 0;
    syncNow();
  };

  scheduleNextSync();
}

function applyIncomingRoomState(nextRoom) {
  if (!nextRoom) return;
  // Ignore stale snapshots arriving out of order
  if (state.room && nextRoom.version && state.room.version && nextRoom.version < state.room.version) {
    return;
  }

  const prevPhase = state.room?.phase;
  const versionChanged = nextRoom.version !== state.lastRenderedVersion;
  state.room = nextRoom;
  state.connected = true;
  state.lastRenderedVersion = nextRoom.version || null;

  // Detect fresh gameplay action for celebratory feedback
  const act = nextRoom.lastAction;
  if (act && act.id && act.id !== state.seenActionId) {
    const isInitialLoad = state.seenActionId === null && prevPhase === undefined;
    state.seenActionId = act.id;

    if (!isInitialLoad) {
      if (act.type === 'game_started') {
        sound.playFanfare();
        launchConfetti(60);
      } else if (act.type === 'unwrap') {
        sound.playUnwrap();
        launchConfetti(65);
        state.revealModal = act;
        renderModal();
      } else if (act.type === 'steal' || act.type === 'final_swap') {
        sound.playSteal();
        launchConfetti(50);
        state.revealModal = act;
        renderModal();
      } else if (act.type === 'final_keep') {
        sound.playFanfare();
        launchConfetti(85);
      }
    }
  }

  if (prevPhase && prevPhase !== 'finished' && nextRoom.phase === 'finished') {
    sound.playFanfare();
    launchConfetti(120);
  }

  if (versionChanged) {
    renderApp();
  }
}

// ============================================================================
// Actions
// ============================================================================

async function lookupRoomPreview(code) {
  const clean = code.trim().toUpperCase();
  if (clean.length < 4) {
    state.landingDraft.joinSummary = null;
    renderApp();
    return;
  }
  try {
    const res = await fetch(`/api/rooms/${encodeURIComponent(clean)}`);
    if (!res.ok) {
      state.landingDraft.joinSummary = null;
    } else {
      const data = await res.json();
      state.landingDraft.joinSummary = data.summary || null;
    }
  } catch {
    state.landingDraft.joinSummary = null;
  }
  renderApp();
}

async function handleCreateRoom(e) {
  e.preventDefault();
  if (state.busy) return;
  const name = state.landingDraft.name.trim();
  if (!name) return showToast('Please enter your display name.', true);

  state.busy = true;
  try {
    const data = await api('/api/rooms', {
      method: 'POST',
      body: {
        hostName: name,
        hostAvatar: state.landingDraft.avatar,
        partyTitle: state.landingDraft.partyTitle.trim(),
      },
    });
    saveSession({
      code: data.code,
      playerId: data.playerId,
      playerToken: data.playerToken,
    });
    state.seenActionId = data.state.lastAction?.id || null;
    state.room = data.state;
    state.lastRenderedVersion = data.state.version || null;
    connectStream();
    sound.playWrap();
    showToast(`Party room ${data.code} created! Share the link with friends.`);
    renderApp();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    state.busy = false;
  }
}

async function handleJoinRoom(e) {
  e.preventDefault();
  if (state.busy) return;
  const code = state.landingDraft.code.trim().toUpperCase();
  const name = state.landingDraft.name.trim();
  if (!code) return showToast('Please enter a room code.', true);
  if (!name) return showToast('Please enter your display name.', true);

  state.busy = true;
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      body: {
        name,
        avatar: state.landingDraft.avatar,
      },
    });
    saveSession({
      code: data.code,
      playerId: data.playerId,
      playerToken: data.playerToken,
    });
    state.seenActionId = data.state.lastAction?.id || null;
    state.room = data.state;
    state.lastRenderedVersion = data.state.version || null;
    connectStream();
    sound.playWrap();
    showToast(`Welcome to ${data.state.title}!`);
    renderApp();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    state.busy = false;
  }
}

function openGiftWorkbench() {
  const existing = state.room?.gifts.find((g) => g.isMine);
  if (existing) {
    state.workbenchDraft = {
      title: existing.title || '',
      description: existing.description || '',
      link: existing.link || '',
      emoji: existing.emoji || '🎁',
      size: existing.size || 'medium',
      paper: existing.paper || 'tartan',
      ribbon: existing.ribbon || 'gold',
    };
  } else {
    state.workbenchDraft = {
      title: '',
      description: '',
      link: '',
      emoji: '🎁',
      size: 'medium',
      paper: 'tartan',
      ribbon: 'gold',
    };
  }
  state.workbenchOpen = true;
  renderModal();
}

function closeGiftWorkbench() {
  state.workbenchOpen = false;
  renderModal();
}

async function submitGiftWorkbench(e) {
  e.preventDefault();
  if (state.busy) return;
  const { title, description, link, emoji, size, paper, ribbon } = state.workbenchDraft;
  if (!title.trim()) return showToast('Give your present a name!', true);

  state.busy = true;
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/gift`, {
      method: 'POST',
      body: { title, description, link, emoji, size, paper, ribbon },
    });
    state.workbenchOpen = false;
    sound.playWrap();
    showToast('Your wrapped present is now under the tree! 🎄');
    renderModal();
    applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  } finally {
    state.busy = false;
  }
}

async function updateRoomSetting(patch) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/settings`, {
      method: 'POST',
      body: patch,
    });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function addBotFriend() {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/bot`, { method: 'POST' });
    sound.playPop();
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function kickPlayer(playerId) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/players/${encodeURIComponent(playerId)}`, {
      method: 'DELETE',
    });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function startExchange() {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/start`, { method: 'POST' });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function unwrapPresent(giftId) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/unwrap`, {
      method: 'POST',
      body: { giftId },
    });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function stealPresent(giftId) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/steal`, {
      method: 'POST',
      body: { giftId },
    });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function decideFinalSwap({ keep = false, giftId = null }) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/final-swap`, {
      method: 'POST',
      body: { keep, giftId },
    });
    if (data.state) applyIncomingRoomState(data.state);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function playAgain() {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/reset`, { method: 'POST' });
    if (data.state) applyIncomingRoomState(data.state);
    showToast('Tree cleared for a fresh round! Wrap new presents.');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function sendReaction(emoji) {
  try {
    const data = await api(`/api/rooms/${encodeURIComponent(state.room.code)}/react`, {
      method: 'POST',
      body: { emoji },
    });
    if (data.reaction) spawnFloatingReaction(data.reaction);
  } catch {
    // ignore transient error
  }
}

function copyInviteLink() {
  if (!state.room) return;
  const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(state.room.code)}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteUrl).then(
      () => showToast(`Invite link copied! Code: ${state.room.code}`),
      () => showToast(`Share code ${state.room.code} or URL: ${inviteUrl}`)
    );
  } else {
    showToast(`Share code ${state.room.code} or URL: ${inviteUrl}`);
  }
}

function leaveRoom() {
  disconnectStream();
  saveSession(null);
  state.room = null;
  state.seenActionId = null;
  state.lastRenderedVersion = null;
  state.workbenchOpen = false;
  state.revealModal = null;
  renderModal();
  renderApp();
}

// ============================================================================
// Rendering: Landing View
// ============================================================================

function renderLanding() {
  const avatars = state.catalog?.avatars || ['🦌', '⛄', '🎅', '🤶', '🧝', '🐧'];
  const isJoin = state.landingTab === 'join';
  const summary = state.landingDraft.joinSummary;

  const lanBlock = state.lanIp
    ? `<div class="lan-tip">
         🌐 Playing with friends on the same Wi-Fi? Share <code>http://${escapeHtml(state.lanIp)}:${window.location.port || '80'}</code> — or expose this port via a tunnel for remote friends!
       </div>`
    : '';

  appEl.innerHTML = `
    <main class="landing-shell">
      <section class="landing-hero">
        <div class="hero-badge">🎄 Real-Time Multiplayer Gift Exchange</div>
        <h1>Virtual <span>White Elephant</span> Parlor</h1>
        <p>
          Gather friends from anywhere, wrap your mystery gift with custom box sizes &amp; festive paper,
          tuck it under the virtual tree, and battle through classic White Elephant steals!
        </p>

        <div class="hero-gifts-showcase" aria-hidden="true">
          ${renderGiftSVG({ size: 'small', paper: 'snowflakes', ribbon: 'silver', scale: 0.88 })}
          ${renderGiftSVG({ size: 'jumbo', paper: 'tartan', ribbon: 'gold', scale: 0.85 })}
          ${renderGiftSVG({ size: 'tube', paper: 'candycane', ribbon: 'forest', scale: 0.86 })}
          ${renderGiftSVG({ size: 'tiny', paper: 'goldstars', ribbon: 'crimson', scale: 0.95 })}
        </div>

        <div class="hero-rules-strip">
          <div class="rule-chip">
            <strong>1. Wrap &amp; Place</strong>
            <span>Choose package size, paper &amp; bow under the tree.</span>
          </div>
          <div class="rule-chip">
            <strong>2. Unwrap or Steal</strong>
            <span>Live turn order, steal chains &amp; freeze limits.</span>
          </div>
          <div class="rule-chip">
            <strong>3. Final Swap Bonus</strong>
            <span>Player #1 gets the dramatic final decision!</span>
          </div>
        </div>
      </section>

      <section class="card landing-card">
        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab ${!isJoin ? 'active' : ''}" data-tab="create">
            ✨ Host a Party
          </button>
          <button type="button" class="auth-tab ${isJoin ? 'active' : ''}" data-tab="join">
            🎟️ Join with Code
          </button>
        </div>

        ${
          isJoin && summary
            ? `<div class="join-preview-banner">
                 🎄 Joining <strong>${escapeHtml(summary.title)}</strong>
                 &middot; ${summary.playerCount} player${summary.playerCount === 1 ? '' : 's'} in room
               </div>`
            : ''
        }

        <form id="landing-form">
          ${
            isJoin
              ? `
                <div class="field">
                  <label for="room-code-input">Party Room Code</label>
                  <input
                    id="room-code-input"
                    class="input code-input"
                    type="text"
                    maxlength="12"
                    placeholder="e.g. PINE42"
                    value="${escapeHtml(state.landingDraft.code)}"
                    required
                  />
                </div>
              `
              : `
                <div class="field">
                  <label for="party-title-input">Party Name (optional)</label>
                  <input
                    id="party-title-input"
                    class="input"
                    type="text"
                    maxlength="48"
                    placeholder="e.g. Cozy Cabin Gift Swap 2026"
                    value="${escapeHtml(state.landingDraft.partyTitle)}"
                  />
                </div>
              `
          }

          <div class="field">
            <label for="player-name-input">Your Display Name</label>
            <input
              id="player-name-input"
              class="input"
              type="text"
              maxlength="24"
              placeholder="e.g. Alex"
              value="${escapeHtml(state.landingDraft.name)}"
              required
            />
          </div>

          <div class="field">
            <label>Choose Your Holiday Avatar</label>
            <div class="avatar-picker">
              ${avatars
                .map(
                  (av) => `
                    <button
                      type="button"
                      class="avatar-btn ${state.landingDraft.avatar === av ? 'selected' : ''}"
                      data-avatar="${av}"
                      aria-label="Avatar ${av}"
                    >${av}</button>
                  `
                )
                .join('')}
            </div>
          </div>

          <button type="submit" class="btn btn-gold btn-lg btn-block">
            ${isJoin ? '🎄 Join White Elephant Party' : '🎁 Create Holiday Room'}
          </button>
        </form>
        ${lanBlock}
      </section>
    </main>
  `;

  // Wire events
  appEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.landingTab = btn.dataset.tab;
      renderApp();
    });
  });

  const nameInput = document.getElementById('player-name-input');
  nameInput?.addEventListener('input', (e) => {
    state.landingDraft.name = e.target.value;
  });

  const titleInput = document.getElementById('party-title-input');
  titleInput?.addEventListener('input', (e) => {
    state.landingDraft.partyTitle = e.target.value;
  });

  const codeInput = document.getElementById('room-code-input');
  codeInput?.addEventListener('input', (e) => {
    state.landingDraft.code = e.target.value.toUpperCase();
  });
  codeInput?.addEventListener('blur', () => {
    if (state.landingDraft.code.length >= 4) {
      lookupRoomPreview(state.landingDraft.code);
    }
  });

  appEl.querySelectorAll('[data-avatar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.landingDraft.avatar = btn.dataset.avatar;
      renderApp();
    });
  });

  document.getElementById('landing-form')?.addEventListener('submit', isJoin ? handleJoinRoom : handleCreateRoom);
}

// ============================================================================
// Rendering: Active Room View
// ============================================================================

function renderTurnBanner(room, me) {
  const activePlayer = room.players.find((p) => p.id === room.activePlayerId);
  const isMyTurn = Boolean(me && room.activePlayerId === me.id);
  const readyCount = room.players.filter((p) => p.hasGift).length;

  if (room.phase === 'lobby') {
    const needGift = me && !me.hasGift;
    return `
      <div class="turn-banner ${needGift ? 'is-your-turn' : ''}">
        <div class="turn-banner-main">
          <span class="turn-banner-emoji">${needGift ? '🎀' : '🎄'}</span>
          <div class="turn-banner-text">
            <strong>${
              needGift
                ? 'Wrap your mystery present and place it under the tree!'
                : `Waiting for everyone to place their gifts (${readyCount}/${room.players.length} ready)`
            }</strong>
            <span>Invite friends with room code <strong>${escapeHtml(room.code)}</strong> — everyone joins live!</span>
          </div>
        </div>
        <button type="button" class="btn ${needGift ? 'btn-gold' : 'btn-ghost'}" id="banner-wrap-btn">
          ${me?.hasGift ? '✏️ Edit My Gift' : '🎁 Wrap & Place Gift'}
        </button>
      </div>
    `;
  }

  if (room.phase === 'playing') {
    const hasStealable = room.gifts.some((g) => g.canSteal);
    const inChain = room.stolenGiftIdsThisTurn.length > 0;
    const headline = isMyTurn
      ? inChain
        ? '😱 Your gift was stolen — YOUR TURN to strike back or unwrap!'
        : hasStealable
          ? '✨ IT’S YOUR TURN! Unwrap a present under the tree or steal one below!'
          : '✨ IT’S YOUR TURN! Click any present under the tree to unwrap it!'
      : `⏳ ${activePlayer?.avatar || '🎁'} ${activePlayer?.name || 'Someone'}’s turn${
          inChain ? ' (steal chain!)' : ` (#${room.currentTurnIndex + 1} of ${room.turnOrder.length})`
        }`;

    const subtitle = isMyTurn
      ? hasStealable
        ? 'Click a glowing present under the tree to unwrap, or hit “Steal” on any eligible open gift.'
        : 'Pick any glowing wrapped present under the tree to kick off the exchange!'
      : 'Watch live as presents are unwrapped and stolen — send an emoji reaction anytime!';

    return `
      <div class="turn-banner ${isMyTurn ? 'is-your-turn' : ''}">
        <div class="turn-banner-main">
          <span class="turn-banner-emoji">${isMyTurn ? '🌟' : activePlayer?.avatar || '🎄'}</span>
          <div class="turn-banner-text">
            <strong>${escapeHtml(headline)}</strong>
            <span>${escapeHtml(subtitle)}</span>
          </div>
        </div>
        <span class="count-pill">Turn ${room.currentTurnIndex + 1} / ${room.turnOrder.length}</span>
      </div>
    `;
  }

  if (room.phase === 'final_swap') {
    const headline = isMyTurn
      ? '👑 FINAL BONUS TURN! Keep your current gift or swap with any unlocked gift!'
      : `👑 Final Bonus Turn: ${activePlayer?.name} (#1) is deciding whether to keep or swap!`;
    return `
      <div class="turn-banner ${isMyTurn ? 'is-your-turn' : ''}">
        <div class="turn-banner-main">
          <span class="turn-banner-emoji">👑</span>
          <div class="turn-banner-text">
            <strong>${escapeHtml(headline)}</strong>
            <span>Classic White Elephant rule: Player #1 gets one final chance to trade!</span>
          </div>
        </div>
        ${
          isMyTurn
            ? `<button type="button" class="btn btn-gold" id="keep-gift-btn">✅ Keep My Gift &amp; Finish</button>`
            : ''
        }
      </div>
    `;
  }

  // Finished
  return `
    <div class="turn-banner is-finished">
      <div class="turn-banner-main">
        <span class="turn-banner-emoji">🎉</span>
        <div class="turn-banner-text">
          <strong>White Elephant Complete! All gift givers have been revealed!</strong>
          <span>Check out the superlatives and everyone’s final holiday haul below.</span>
        </div>
      </div>
      ${
        me?.isHost
          ? `<button type="button" class="btn btn-gold" id="play-again-btn">🔁 Play Another Round</button>`
          : ''
      }
    </div>
  `;
}

function renderPlayerCards(room, me) {
  const isMyTurn = Boolean(me && room.activePlayerId === me.id);
  const giftById = new Map(room.gifts.map((g) => [g.id, g]));

  // Sort by turn order once started; otherwise join order
  const orderedPlayers =
    room.turnOrder.length > 0
      ? room.turnOrder.map((id) => room.players.find((p) => p.id === id)).filter(Boolean)
      : room.players;

  return orderedPlayers
    .map((p) => {
      const heldGift = p.heldGiftId ? giftById.get(p.heldGiftId) : null;
      const isMe = me && p.id === me.id;

      let giftHtml = '';
      if (heldGift) {
        const pips = Array.from({ length: room.settings.maxStealsPerGift }, (_, idx) => {
          const filled = idx < heldGift.stealCount;
          const cls = heldGift.isFrozen ? 'frozen' : filled ? 'filled' : '';
          return `<span class="steal-pip ${cls}"></span>`;
        }).join('');

        const canStealNow = isMyTurn && heldGift.canSteal;
        const statusBadge = heldGift.isFrozen
          ? `<span class="status-pill frozen">🔒 LOCKED</span>`
          : heldGift.protectedThisTurn
            ? `<span class="status-pill shield">🛡️ Safe this turn</span>`
            : '';

        const actionBtn = canStealNow
          ? room.phase === 'final_swap'
            ? `<button type="button" class="btn btn-gold btn-sm btn-block" data-final-swap-id="${heldGift.id}">
                 👑 Swap For This Gift!
               </button>`
            : `<button type="button" class="btn btn-crimson btn-sm btn-block" data-steal-id="${heldGift.id}">
                 🦝 Steal This Gift!
               </button>`
          : '';

        const giverNote = heldGift.giverName
          ? `<div class="giver-credit">Brought by ${escapeHtml(heldGift.giverAvatar || '')} <strong>${escapeHtml(heldGift.giverName)}</strong></div>`
          : '';

        giftHtml = `
          <div class="held-gift-box ${heldGift.isFrozen ? 'is-frozen' : ''} ${canStealNow ? 'is-stealable' : ''}">
            <div class="held-gift-top">
              <div class="held-gift-emoji">${escapeHtml(heldGift.emoji || '🎁')}</div>
              <div>
                <div class="held-gift-title">${escapeHtml(heldGift.title)}</div>
                ${heldGift.description ? `<div class="held-gift-desc">${escapeHtml(heldGift.description)}</div>` : ''}
                ${
                  heldGift.link
                    ? `<a class="held-gift-link" href="${escapeHtml(heldGift.link)}" target="_blank" rel="noopener noreferrer">🔗 View Gift Link</a>`
                    : ''
                }
              </div>
            </div>
            <div class="steal-meter">
              <div class="steal-pips" title="Steals: ${heldGift.stealCount} of ${room.settings.maxStealsPerGift}">${pips}</div>
              <div>${statusBadge || `<span>${heldGift.stealCount}/${room.settings.maxStealsPerGift} steals</span>`}</div>
            </div>
            ${actionBtn}
            ${giverNote}
          </div>
        `;
      } else if (room.phase === 'lobby') {
        giftHtml = `
          <div class="no-gift-placeholder">
            ${p.hasGift ? '🎁 Wrapped present placed under the tree!' : '⏳ Wrapping their mystery gift…'}
          </div>
        `;
      } else {
        giftHtml = `
          <div class="no-gift-placeholder">
            ${p.isActive ? '✨ Choosing a present now…' : 'Waiting for their turn…'}
          </div>
        `;
      }

      const kickBtn =
        room.phase === 'lobby' && me?.isHost && !p.isHost
          ? `<button type="button" class="btn btn-ghost btn-sm" data-kick-id="${p.id}" title="Remove player">✕</button>`
          : '';

      return `
        <article class="player-card ${p.isActive ? 'is-active' : ''} ${isMe ? 'is-me' : ''}">
          <div class="player-card-head">
            <div class="player-identity">
              <div class="player-avatar">
                ${escapeHtml(p.avatar)}
                <span class="presence-dot ${p.connected ? '' : 'away'}" title="${p.connected ? 'Online' : 'Reconnecting'}"></span>
              </div>
              <div class="player-name-block">
                <div class="player-name">${escapeHtml(p.name)}${isMe ? ' (You)' : ''}</div>
                <div class="player-badges">
                  ${p.turnNumber ? `<span class="mini-badge turn">#${p.turnNumber}</span>` : ''}
                  ${p.isHost ? `<span class="mini-badge host">Host</span>` : ''}
                  ${p.isBot ? `<span class="mini-badge">Bot</span>` : ''}
                  ${
                    room.phase === 'lobby'
                      ? p.hasGift
                        ? `<span class="mini-badge ready">Gift Ready</span>`
                        : `<span class="mini-badge waiting">No Gift Yet</span>`
                      : ''
                  }
                </div>
              </div>
            </div>
            ${kickBtn}
          </div>
          ${giftHtml}
        </article>
      `;
    })
    .join('');
}

function renderSidebar(room, me) {
  const myGift = room.gifts.find((g) => g.isMine);
  const allReady = room.players.length >= 2 && room.players.every((p) => p.hasGift);

  if (room.phase === 'lobby') {
    const paperObj = room.catalog.papers.find((p) => p.id === myGift?.paper);
    const sizeObj = SIZE_SPECS[myGift?.size];

    const myGiftCard = `
      <section class="card sidebar-card">
        <h3>🎁 Your Mystery Present</h3>
        ${
          myGift
            ? `
              <div class="my-gift-summary">
                ${renderGiftSVG({ size: myGift.size, paper: myGift.paper, ribbon: myGift.ribbon, scale: 0.56, showTag: false })}
                <div class="my-gift-summary-meta">
                  <strong>${escapeHtml(myGift.emoji)} ${escapeHtml(myGift.title)}</strong>
                  <span>${escapeHtml(sizeObj?.label || myGift.size)} &middot; ${escapeHtml(paperObj?.label || myGift.paper)}</span>
                  <div class="small muted">Hidden from other players until unwrapped!</div>
                </div>
              </div>
              <button type="button" class="btn btn-ghost btn-block" id="sidebar-wrap-btn">
                ✏️ Change Gift or Re-Wrap
              </button>
            `
            : `
              <p class="small muted" style="margin-top:0">
                Choose your package size, wrapping paper, and ribbon, then slip it under the tree!
              </p>
              <button type="button" class="btn btn-gold btn-block" id="sidebar-wrap-btn">
                🎀 Wrap &amp; Place My Present
              </button>
            `
        }
      </section>
    `;

    const isHost = Boolean(me?.isHost);
    const rulesCard = `
      <section class="card sidebar-card">
        <h3>📜 House Rules</h3>
        <div class="rule-row">
          <div class="rule-row-label">
            Max Steals per Gift
            <small>Locks gift after this many steals</small>
          </div>
          <div class="steal-limit-pills">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) => `
                  <button
                    type="button"
                    class="steal-limit-btn ${room.settings.maxStealsPerGift === n ? 'active' : ''}"
                    data-max-steals="${n}"
                    ${isHost ? '' : 'disabled'}
                  >${n}</button>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="rule-row">
          <div class="rule-row-label">
            No Immediate Steal-Back
            <small>Can’t re-steal a gift taken this turn</small>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="rule-steal-back" ${room.settings.noImmediateStealBack ? 'checked' : ''} ${isHost ? '' : 'disabled'} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div class="rule-row">
          <div class="rule-row-label">
            Player #1 Final Swap
            <small>First player gets a bonus final trade</small>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="rule-final-swap" ${room.settings.playerOneFinalSwap ? 'checked' : ''} ${isHost ? '' : 'disabled'} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div class="rule-row">
          <div class="rule-row-label">
            Secret Givers Until End
            <small>Reveal who brought each gift at finale</small>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="rule-hide-giver" ${room.settings.hideGiverUntilEnd ? 'checked' : ''} ${isHost ? '' : 'disabled'} />
            <span class="toggle-slider"></span>
          </label>
        </div>

        ${
          isHost
            ? `
              <div style="display:flex; flex-direction:column; gap:10px; margin-top:16px;">
                <button type="button" class="btn btn-gold btn-lg btn-block" id="start-game-btn" ${allReady ? '' : 'disabled'}>
                  🎄 Draw Numbers &amp; Start!
                </button>
                ${
                  !allReady
                    ? `<div class="small muted" style="text-align:center">Need at least 2 players and everyone’s gift under the tree.</div>`
                    : ''
                }
                <button type="button" class="btn btn-ghost btn-sm btn-block" id="add-bot-btn">
                  🤖 + Add Bot Friend (for solo/small groups)
                </button>
              </div>
            `
            : `<p class="small muted" style="margin:14px 0 0; text-align:center;">Waiting for the host to draw numbers &amp; start…</p>`
        }
      </section>
    `;

    return myGiftCard + rulesCard + renderFeedCard(room);
  }

  // Playing / Final Swap / Finished sidebar
  const reactionsCard = `
    <section class="card sidebar-card">
      <h3>🎉 Live Reactions</h3>
      <div class="reactions-bar">
        ${REACTION_EMOJIS.map(
          (em) => `<button type="button" class="react-btn" data-react="${em}" title="Send ${em}">${em}</button>`
        ).join('')}
      </div>
    </section>
  `;

  const rulesSummary = `
    <section class="card sidebar-card">
      <h3>📜 Active Rules</h3>
      <div class="small muted" style="display:flex; flex-direction:column; gap:5px;">
        <div>🔒 Gift locks after <strong>${room.settings.maxStealsPerGift} steal${room.settings.maxStealsPerGift === 1 ? '' : 's'}</strong></div>
        <div>🛡️ Immediate steal-back: <strong>${room.settings.noImmediateStealBack ? 'Blocked' : 'Allowed'}</strong></div>
        <div>👑 Player #1 final swap: <strong>${room.settings.playerOneFinalSwap ? 'Enabled' : 'Off'}</strong></div>
      </div>
    </section>
  `;

  return reactionsCard + renderFeedCard(room) + rulesSummary;
}

function renderFeedCard(room) {
  return `
    <section class="card sidebar-card">
      <h3>📰 Exchange Log</h3>
      <div class="event-feed">
        ${room.eventLog
          .map(
            (ev) => `
              <div class="feed-item type-${escapeHtml(ev.type || 'info')}">
                ${escapeHtml(ev.text)}
              </div>
            `
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderFinaleSection(room) {
  if (room.phase !== 'finished') return '';
  return `
    <section class="card finale-card">
      <h3>🏆 Holiday Superlatives</h3>
      <p class="small muted" style="margin:4px 0 0;">Highlights from tonight’s gift exchange:</p>
      <div class="superlatives-grid">
        ${
          room.superlatives.length > 0
            ? room.superlatives
                .map(
                  (a) => `
                    <div class="award-card">
                      <div class="award-badge">${escapeHtml(a.badge)}</div>
                      <div class="award-title">${escapeHtml(a.title)}</div>
                      <div class="award-detail">${escapeHtml(a.detail)}</div>
                    </div>
                  `
                )
                .join('')
            : `<div class="award-card"><div class="award-badge">🎄</div><div class="award-title">Peaceful Exchange</div><div class="award-detail">Everyone was wonderfully polite tonight!</div></div>`
        }
      </div>
    </section>
  `;
}

function renderRoom() {
  const room = state.room;
  const me = room.players.find((p) => p.id === room.viewerId);
  const isMyTurn = Boolean(me && room.activePlayerId === me.id);
  const wrappedCount = room.gifts.filter((g) => !g.isUnwrapped).length;

  appEl.innerHTML = `
    <header class="card room-topbar">
      <div class="room-brand">
        <span class="room-brand-icon">🎄</span>
        <div class="room-title-wrap">
          <h2>${escapeHtml(room.title)}</h2>
          <div class="room-meta-row">
            <span class="live-dot ${state.connected ? '' : 'offline'}"></span>
            <span>${state.connected ? 'Live Multiplayer Sync' : 'Reconnecting…'}</span>
            <span>&middot;</span>
            <span>${room.players.length} player${room.players.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>

      <div class="room-actions">
        <button type="button" class="room-code-pill" id="copy-invite-btn" title="Click to copy invite link">
          <span>CODE: ${escapeHtml(room.code)}</span>
          <span>📋 Copy Link</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" id="toggle-sound-btn" title="Toggle Sound Effects">
          ${sound.muted ? '🔇 Muted' : '🔔 Sound On'}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" id="leave-room-btn">
          Leave
        </button>
      </div>
    </header>

    ${renderTurnBanner(room, me)}

    <div class="room-grid">
      <div class="stage-column">
        ${renderFinaleSection(room)}

        <section class="card tree-stage">
          <div class="tree-stage-header">
            <h3>🌲 Under the Virtual Tree</h3>
            <span class="count-pill">${wrappedCount} wrapped present${wrappedCount === 1 ? '' : 's'}</span>
          </div>
          <div class="tree-visual-wrap">
            ${renderTreeSVG()}
          </div>
          <div class="present-pile" id="present-pile">
            ${renderUnderTreeGifts({
              gifts: room.gifts,
              phase: room.phase,
              isMyTurn,
            })}
          </div>
        </section>

        <section class="card gallery-section">
          <div class="section-heading">
            <h3>${room.phase === 'lobby' ? '🧑‍🎄 Friends in the Parlor' : '🎁 Turn Order & Opened Gifts'}</h3>
            <span class="count-pill">${room.gifts.filter((g) => g.isUnwrapped).length} / ${room.gifts.length} opened</span>
          </div>
          <div class="players-grid">
            ${renderPlayerCards(room, me)}
          </div>
        </section>
      </div>

      <aside class="sidebar-column">
        ${renderSidebar(room, me)}
      </aside>
    </div>
  `;

  // Bind room events
  document.getElementById('copy-invite-btn')?.addEventListener('click', copyInviteLink);
  document.getElementById('leave-room-btn')?.addEventListener('click', leaveRoom);
  document.getElementById('toggle-sound-btn')?.addEventListener('click', () => {
    sound.toggleMute();
    renderApp();
  });

  document.getElementById('banner-wrap-btn')?.addEventListener('click', openGiftWorkbench);
  document.getElementById('sidebar-wrap-btn')?.addEventListener('click', openGiftWorkbench);
  document.getElementById('start-game-btn')?.addEventListener('click', startExchange);
  document.getElementById('add-bot-btn')?.addEventListener('click', addBotFriend);
  document.getElementById('play-again-btn')?.addEventListener('click', playAgain);
  document.getElementById('keep-gift-btn')?.addEventListener('click', () => decideFinalSwap({ keep: true }));

  // Tree wrapped gift clicks
  appEl.querySelectorAll('#present-pile .tree-gift-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.disabled === 'true') {
        if (room.phase === 'playing' && isMyTurn && btn.classList.contains('is-own-blocked')) {
          showToast("That's your own gift! Pick another wrapped present.", true);
        }
        return;
      }
      unwrapPresent(btn.dataset.giftId);
    });
  });

  // Steal buttons
  appEl.querySelectorAll('[data-steal-id]').forEach((btn) => {
    btn.addEventListener('click', () => stealPresent(btn.dataset.stealId));
  });

  // Final swap buttons
  appEl.querySelectorAll('[data-final-swap-id]').forEach((btn) => {
    btn.addEventListener('click', () => decideFinalSwap({ keep: false, giftId: btn.dataset.finalSwapId }));
  });

  // Kick player buttons
  appEl.querySelectorAll('[data-kick-id]').forEach((btn) => {
    btn.addEventListener('click', () => kickPlayer(btn.dataset.kickId));
  });

  // Host rule controls
  appEl.querySelectorAll('[data-max-steals]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateRoomSetting({ maxStealsPerGift: Number(btn.dataset.maxSteals) });
    });
  });
  document.getElementById('rule-steal-back')?.addEventListener('change', (e) => {
    updateRoomSetting({ noImmediateStealBack: e.target.checked });
  });
  document.getElementById('rule-final-swap')?.addEventListener('change', (e) => {
    updateRoomSetting({ playerOneFinalSwap: e.target.checked });
  });
  document.getElementById('rule-hide-giver')?.addEventListener('change', (e) => {
    updateRoomSetting({ hideGiverUntilEnd: e.target.checked });
  });

  // Reactions
  appEl.querySelectorAll('[data-react]').forEach((btn) => {
    btn.addEventListener('click', () => sendReaction(btn.dataset.react));
  });
}

// ============================================================================
// Rendering: Modals (Gift Workbench & Action Reveal)
// ============================================================================

function updateWorkbenchPreview() {
  const previewSlot = document.getElementById('workbench-live-preview');
  const captionSlot = document.getElementById('workbench-live-caption');
  if (!previewSlot || !state.room) return;
  const d = state.workbenchDraft;
  const sizeObj = state.room.catalog.sizes.find((s) => s.id === d.size);
  const paperObj = state.room.catalog.papers.find((p) => p.id === d.paper);
  const ribbonObj = state.room.catalog.ribbons.find((r) => r.id === d.ribbon);

  previewSlot.innerHTML = renderGiftSVG({
    size: d.size,
    paper: d.paper,
    ribbon: d.ribbon,
    scale: 1.25,
    showTag: true,
  });

  if (captionSlot) {
    captionSlot.innerHTML = `
      <strong>${escapeHtml(sizeObj?.label || d.size)}</strong>
      <span>${escapeHtml(paperObj?.label || d.paper)} &middot; ${escapeHtml(ribbonObj?.label || d.ribbon)} Bow</span>
    `;
  }
}

function renderModal() {
  if (state.workbenchOpen && state.room) {
    const d = state.workbenchDraft;
    const { sizes, papers, ribbons } = state.room.catalog;

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="workbench-backdrop">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="workbench-title">
          <div class="modal-header">
            <h2 id="workbench-title">🎀 Gift Wrapping Station</h2>
            <button type="button" class="modal-close" id="close-workbench-btn" aria-label="Close">✕</button>
          </div>

          <form id="workbench-form" class="workbench-grid">
            <div class="preview-pedestal">
              <div id="workbench-live-preview"></div>
              <div class="preview-caption" id="workbench-live-caption"></div>
            </div>

            <div>
              <div class="field">
                <label for="gift-title-input">What’s inside the box? (Kept secret until unwrapped!)</label>
                <input
                  id="gift-title-input"
                  class="input"
                  type="text"
                  maxlength="64"
                  placeholder="e.g. Mini Espresso Maker, Giant Burrito Blanket…"
                  value="${escapeHtml(d.title)}"
                  required
                />
              </div>

              <div class="field">
                <label>Gift Icon</label>
                <div class="emoji-picker-row">
                  ${GIFT_EMOJIS.map(
                    (em) => `
                      <button type="button" class="emoji-choice ${d.emoji === em ? 'selected' : ''}" data-gift-emoji="${em}">${em}</button>
                    `
                  ).join('')}
                </div>
              </div>

              <div class="field">
                <label for="gift-desc-input">Fun Note or Description (optional)</label>
                <textarea
                  id="gift-desc-input"
                  class="textarea"
                  maxlength="220"
                  placeholder="Add a hilarious tagline or gift note…"
                >${escapeHtml(d.description)}</textarea>
              </div>

              <div class="field">
                <label for="gift-link-input">Product / E-Gift Link (optional)</label>
                <input
                  id="gift-link-input"
                  class="input"
                  type="url"
                  placeholder="https://…"
                  value="${escapeHtml(d.link)}"
                />
              </div>

              <div class="field">
                <label>Package Size</label>
                <div class="size-grid">
                  ${sizes
                    .map(
                      (s) => `
                        <button type="button" class="choice-tile ${d.size === s.id ? 'selected' : ''}" data-size="${s.id}">
                          <strong>${escapeHtml(s.label)}</strong>
                          <small>${escapeHtml(s.hint)}</small>
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>

              <div class="field">
                <label>Wrapping Paper</label>
                <div class="paper-grid">
                  ${papers
                    .map(
                      (p) => `
                        <button type="button" class="paper-tile ${d.paper === p.id ? 'selected' : ''}" data-paper="${p.id}">
                          ${renderPaperSwatchSVG(p.id)}
                          <span>${escapeHtml(p.label)}</span>
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>

              <div class="field">
                <label>Ribbon &amp; Bow</label>
                <div class="ribbon-row">
                  ${ribbons
                    .map(
                      (r) => `
                        <button type="button" class="ribbon-dot ${d.ribbon === r.id ? 'selected' : ''}" data-ribbon="${r.id}">
                          <span class="ribbon-swatch" style="background:${r.hex}"></span>
                          <span>${escapeHtml(r.label)}</span>
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>

              <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:18px;">
                <button type="button" class="btn btn-ghost" id="cancel-workbench-btn">Cancel</button>
                <button type="submit" class="btn btn-gold btn-lg">🎄 Place Under Tree</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;

    updateWorkbenchPreview();

    document.getElementById('close-workbench-btn')?.addEventListener('click', closeGiftWorkbench);
    document.getElementById('cancel-workbench-btn')?.addEventListener('click', closeGiftWorkbench);
    document.getElementById('workbench-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'workbench-backdrop') closeGiftWorkbench();
    });

    document.getElementById('gift-title-input')?.addEventListener('input', (e) => {
      state.workbenchDraft.title = e.target.value;
    });
    document.getElementById('gift-desc-input')?.addEventListener('input', (e) => {
      state.workbenchDraft.description = e.target.value;
    });
    document.getElementById('gift-link-input')?.addEventListener('input', (e) => {
      state.workbenchDraft.link = e.target.value;
    });

    modalRoot.querySelectorAll('[data-gift-emoji]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.workbenchDraft.emoji = btn.dataset.giftEmoji;
        modalRoot.querySelectorAll('[data-gift-emoji]').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });

    modalRoot.querySelectorAll('[data-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.workbenchDraft.size = btn.dataset.size;
        modalRoot.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('selected', b === btn));
        updateWorkbenchPreview();
      });
    });

    modalRoot.querySelectorAll('[data-paper]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.workbenchDraft.paper = btn.dataset.paper;
        modalRoot.querySelectorAll('[data-paper]').forEach((b) => b.classList.toggle('selected', b === btn));
        updateWorkbenchPreview();
      });
    });

    modalRoot.querySelectorAll('[data-ribbon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.workbenchDraft.ribbon = btn.dataset.ribbon;
        modalRoot.querySelectorAll('[data-ribbon]').forEach((b) => b.classList.toggle('selected', b === btn));
        updateWorkbenchPreview();
      });
    });

    document.getElementById('workbench-form')?.addEventListener('submit', submitGiftWorkbench);
    return;
  }

  if (state.revealModal) {
    const act = state.revealModal;
    let kicker = '';
    let heading = '';
    let body = '';
    let emoji = act.giftEmoji || '🎁';

    if (act.type === 'unwrap') {
      kicker = `${act.actorAvatar || ''} ${act.actorName} unwrapped a gift!`;
      heading = act.giftTitle;
      body = act.giftDescription || 'Ooh! Will they get to keep it, or will someone steal it next?';
    } else if (act.type === 'steal') {
      kicker = act.isFrozen ? '🔒 STOLEN & LOCKED FOREVER!' : `🦝 GIFT STOLEN! (${act.stealCount}/${act.maxSteals})`;
      heading = `${act.actorName} stole ${act.giftTitle}!`;
      body = `Taken right out of ${act.victimName}’s hands! ${act.victimName} now gets to steal another gift or unwrap a fresh one.`;
    } else if (act.type === 'final_swap') {
      kicker = '👑 DRAMATIC FINAL SWAP!';
      heading = `${act.actorName} traded for ${act.giftTitle}!`;
      body = `${act.victimName} receives ${act.tradedEmoji || '🎁'} ${act.tradedTitle} in exchange.`;
    }

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="reveal-backdrop">
        <div class="modal-dialog reveal-dialog" role="dialog" aria-modal="true">
          <div class="reveal-emoji">${escapeHtml(emoji)}</div>
          <div class="reveal-kicker">${escapeHtml(kicker)}</div>
          <h2>${escapeHtml(heading)}</h2>
          <p>${escapeHtml(body)}</p>
          <button type="button" class="btn btn-gold" id="dismiss-reveal-btn">Continue</button>
        </div>
      </div>
    `;

    const dismiss = () => {
      state.revealModal = null;
      renderModal();
    };
    document.getElementById('dismiss-reveal-btn')?.addEventListener('click', dismiss);
    document.getElementById('reveal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'reveal-backdrop') dismiss();
    });
    return;
  }

  modalRoot.innerHTML = '';
}

function renderApp() {
  if (state.room) {
    renderRoom();
  } else {
    renderLanding();
  }
}

// ============================================================================
// Boot Sequence
// ============================================================================

async function boot() {
  initSnowfall();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.session) {
      syncNow();
    }
  });
  window.addEventListener('focus', () => {
    if (state.session) syncNow();
  });

  try {
    const catalog = await api('/api/catalog');
    state.catalog = catalog;
    state.lanIp = catalog.lanIp || null;
  } catch {
    state.catalog = { avatars: ['🦌', '⛄', '🎅', '🤶', '🧝', '🐧'] };
  }

  const urlParams = new URLSearchParams(window.location.search);
  const urlRoom = (urlParams.get('room') || '').trim().toUpperCase();
  const saved = loadSession();

  // Attempt auto-reconnect if saved session exists (and matches URL room if provided)
  if (saved && saved.code && saved.playerToken && (!urlRoom || urlRoom === saved.code)) {
    state.session = saved;
    try {
      const check = await api(`/api/rooms/${encodeURIComponent(saved.code)}`);
      if (check.authenticated && check.state) {
        state.room = check.state;
        state.lastRenderedVersion = check.state.version || null;
        state.seenActionId = check.state.lastAction?.id || null;
        connectStream();
        renderApp();
        return;
      }
    } catch {
      saveSession(null);
    }
  }

  if (urlRoom) {
    state.landingTab = 'join';
    state.landingDraft.code = urlRoom;
    await lookupRoomPreview(urlRoom);
  }

  renderApp();
}

boot();
