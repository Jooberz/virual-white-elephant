import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  createRoom,
  joinRoom,
  submitGift,
  startGame,
  unwrapGift,
  stealGift,
  resolveFinalSwap,
  resetForNewGame,
  getClientState,
  updateSettings,
} from '../server/gameEngine.js';
import { createAppServer } from '../server/index.js';

test('Gift privacy redacts wrapped gift contents from other players', () => {
  const { room, playerId: hostId, playerToken: hostToken } = createRoom({
    hostName: 'Alice',
    hostAvatar: '🦌',
    partyTitle: 'Holiday Bash',
  });
  const { playerId: bobId, playerToken: bobToken } = joinRoom(room, {
    name: 'Bob',
    avatar: '⛄',
  });

  submitGift(room, hostToken, {
    title: 'Secret Espresso Machine',
    description: 'Shhh!',
    size: 'jumbo',
    paper: 'tartan',
    ribbon: 'gold',
  });
  submitGift(room, bobToken, {
    title: 'Mystery Socks',
    size: 'tiny',
    paper: 'snowflakes',
    ribbon: 'silver',
  });

  const aliceView = getClientState(room, hostId);
  const bobView = getClientState(room, bobId);

  const aliceGiftInAliceView = aliceView.gifts.find((g) => g.isMine);
  const bobGiftInAliceView = aliceView.gifts.find((g) => !g.isMine);

  assert.equal(aliceGiftInAliceView.title, 'Secret Espresso Machine');
  assert.equal(bobGiftInAliceView.title, null);
  assert.equal(bobGiftInAliceView.giverId, null);
  assert.equal(bobGiftInAliceView.size, 'tiny');
  assert.equal(bobGiftInAliceView.paper, 'snowflakes');

  const aliceGiftInBobView = bobView.gifts.find((g) => !g.isMine);
  assert.equal(aliceGiftInBobView.title, null);
  assert.equal(aliceGiftInBobView.description, null);
});

test('Full White Elephant gameplay: steal chains, steal-back block, freeze lock, and Player #1 final swap', () => {
  const { room, playerId: p1Id, playerToken: p1Token } = createRoom({
    hostName: 'Alice',
    settings: {
      maxStealsPerGift: 2,
      noImmediateStealBack: true,
      playerOneFinalSwap: true,
      hideGiverUntilEnd: true,
    },
  });
  const p2 = joinRoom(room, { name: 'Bob' });
  const p3 = joinRoom(room, { name: 'Charlie' });

  submitGift(room, p1Token, { title: 'Gift A', size: 'small', paper: 'tartan', ribbon: 'gold' });
  submitGift(room, p2.playerToken, { title: 'Gift B', size: 'large', paper: 'snowflakes', ribbon: 'silver' });
  submitGift(room, p3.playerToken, { title: 'Gift C', size: 'tube', paper: 'candycane', ribbon: 'crimson' });

  startGame(room, p1Token);
  assert.equal(room.phase, 'playing');
  assert.equal(room.turnOrder.length, 3);

  const tokenById = new Map([
    [p1Id, p1Token],
    [p2.playerId, p2.playerToken],
    [p3.playerId, p3.playerToken],
  ]);

  const firstId = room.turnOrder[0];
  const secondId = room.turnOrder[1];
  const thirdId = room.turnOrder[2];

  // Turn #1: First player cannot pick their own gift when others exist
  const ownGiftOfFirst = room.gifts.find((g) => g.giverId === firstId);
  assert.throws(() => unwrapGift(room, tokenById.get(firstId), ownGiftOfFirst.id));

  // Turn #1: First player unwraps someone else's gift
  const otherGift1 = room.gifts.find((g) => g.giverId !== firstId);
  unwrapGift(room, tokenById.get(firstId), otherGift1.id);
  assert.equal(otherGift1.ownerId, firstId);
  assert.equal(room.activePlayerId, secondId);

  // Turn #2: Second player steals from First player!
  stealGift(room, tokenById.get(secondId), otherGift1.id);
  assert.equal(otherGift1.ownerId, secondId);
  assert.equal(otherGift1.stealCount, 1);
  assert.equal(otherGift1.isFrozen, false);
  // Active player immediately becomes the victim (firstId)!
  assert.equal(room.activePlayerId, firstId);

  // Victim CANNOT immediately steal the same gift back in the same turn!
  assert.throws(() => stealGift(room, tokenById.get(firstId), otherGift1.id));

  // Victim unwraps a new gift to end Turn #2
  const wrappedForVictim = room.gifts.find((g) => !g.isUnwrapped && g.giverId !== firstId)
    || room.gifts.find((g) => !g.isUnwrapped);
  unwrapGift(room, tokenById.get(firstId), wrappedForVictim.id);
  assert.equal(room.activePlayerId, thirdId);

  // Turn #3: Third player steals otherGift1 again -> hits maxStealsPerGift (2) and LOCKS!
  stealGift(room, tokenById.get(thirdId), otherGift1.id);
  assert.equal(otherGift1.ownerId, thirdId);
  assert.equal(otherGift1.stealCount, 2);
  assert.equal(otherGift1.isFrozen, true);
  assert.equal(room.activePlayerId, secondId);

  // Second player (victim) cannot steal the frozen gift!
  assert.throws(() => stealGift(room, tokenById.get(secondId), otherGift1.id));

  // Second player unwraps the last remaining gift -> triggers Player #1 Final Swap!
  const lastWrapped = room.gifts.find((g) => !g.isUnwrapped);
  unwrapGift(room, tokenById.get(secondId), lastWrapped.id);

  assert.equal(room.phase, 'final_swap');
  assert.equal(room.activePlayerId, firstId);

  // Player #1 cannot swap with the frozen gift!
  assert.throws(() => resolveFinalSwap(room, tokenById.get(firstId), { giftId: otherGift1.id }));

  // Player #1 CAN swap with secondId's non-frozen gift!
  const p1OldGift = room.gifts.find((g) => g.ownerId === firstId);
  resolveFinalSwap(room, tokenById.get(firstId), { giftId: lastWrapped.id });

  assert.equal(room.phase, 'finished');
  assert.equal(lastWrapped.ownerId, firstId);
  assert.equal(p1OldGift.ownerId, secondId);

  // At finish, givers are revealed to everyone!
  const finalState = getClientState(room, thirdId);
  assert.ok(finalState.gifts.every((g) => g.giverName !== null));
  assert.ok(finalState.superlatives.length >= 2);

  // Resetting returns cleanly to lobby
  resetForNewGame(room, p1Token);
  assert.equal(room.phase, 'lobby');
  assert.equal(room.gifts.length, 0);
});

test('Real-time HTTP + SSE multiplayer pushes state updates to connected friends', async () => {
  const { server, closeAll } = createAppServer({ persistPath: null, botDelayMs: 50 });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Host creates room
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName: 'Maya', hostAvatar: '🦊', partyTitle: 'Cozy Swap' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.code);

    // 2. Host opens SSE stream
    const receivedEvents = [];
    const sseReq = http.get(
      `${baseUrl}/api/rooms/${created.code}/stream?token=${created.playerToken}`,
      (sseRes) => {
        sseRes.setEncoding('utf8');
        sseRes.on('data', (chunk) => {
          if (chunk.includes('event: state')) {
            const match = chunk.match(/data: (.*)\n/);
            if (match) receivedEvents.push(JSON.parse(match[1]));
          }
        });
      }
    );

    // Wait briefly for initial SSE state event
    await new Promise((r) => setTimeout(r, 120));
    assert.ok(receivedEvents.length >= 1);

    // 3. Second friend joins over HTTP
    const joinRes = await fetch(`${baseUrl}/api/rooms/${created.code}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Jordan', avatar: '🐧' }),
    });
    assert.equal(joinRes.status, 200);
    const joined = await joinRes.json();

    // 4. Second friend wraps a gift
    const giftRes = await fetch(`${baseUrl}/api/rooms/${created.code}/gift`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-player-token': joined.playerToken,
      },
      body: JSON.stringify({
        title: 'Heated Mug',
        size: 'medium',
        paper: 'goldstars',
        ribbon: 'crimson',
      }),
    });
    assert.equal(giftRes.status, 200);

    // Wait briefly for SSE delivery to host
    await new Promise((r) => setTimeout(r, 120));
    const latestHostView = receivedEvents[receivedEvents.length - 1];
    assert.equal(latestHostView.players.length, 2);
    assert.equal(latestHostView.gifts.length, 1);
    // Host should see Jordan's wrapped gift styling, NOT the secret title!
    assert.equal(latestHostView.gifts[0].paper, 'goldstars');
    assert.equal(latestHostView.gifts[0].title, null);

    sseReq.destroy();
  } finally {
    closeAll();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Smart polling fallback syncs state versions, reactions, and uses HTTP/2-safe SSE headers', async () => {
  const { server, closeAll } = createAppServer({ persistPath: null, botDelayMs: 50 });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Host creates room
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostName: 'HostA', hostAvatar: '🦌' }),
    });
    const host = await createRes.json();
    const initialVersion = host.state.version;
    assert.ok(initialVersion >= 1);

    // Verify SSE headers are HTTP/2 & Cloudflare-safe (no hop-by-hop Connection header)
    const sseHeaders = await new Promise((resolve, reject) => {
      const req = http.get(
        `${baseUrl}/api/rooms/${host.code}/stream?token=${host.playerToken}`,
        (res) => {
          resolve(res.headers);
          req.destroy();
        }
      );
      req.on('error', () => {});
    });
    assert.equal(sseHeaders['content-type'], 'text/event-stream; charset=utf-8');
    assert.equal(sseHeaders['cdn-cache-control'], 'no-store');
    assert.equal(sseHeaders['x-accel-buffering'], 'no');
    assert.equal(sseHeaders['cache-control'], 'no-cache, no-store, no-transform');

    // 2. Second player joins (without opening SSE — pure polling fallback scenario!)
    const joinRes = await fetch(`${baseUrl}/api/rooms/${host.code}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'FriendB', avatar: '⛄' }),
    });
    const friend = await joinRes.json();
    let friendVersion = friend.state.version;

    // Poll once to establish presence, then confirm subsequent poll returns unchanged: true
    const sync1 = await fetch(
      `${baseUrl}/api/rooms/${host.code}?since=${friendVersion}`,
      { headers: { 'x-player-token': friend.playerToken } }
    ).then((r) => r.json());
    friendVersion = sync1.version;

    const syncUnchanged = await fetch(
      `${baseUrl}/api/rooms/${host.code}?since=${friendVersion}`,
      { headers: { 'x-player-token': friend.playerToken } }
    ).then((r) => r.json());
    assert.equal(syncUnchanged.unchanged, true);
    assert.equal(syncUnchanged.state, undefined);

    // 3. Host wraps a gift and sends an emoji reaction
    const beforeRxTs = Date.now() - 1;
    await fetch(`${baseUrl}/api/rooms/${host.code}/gift`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-player-token': host.playerToken },
      body: JSON.stringify({ title: 'Secret Cocoa', size: 'large', paper: 'tartan', ribbon: 'gold' }),
    });
    await fetch(`${baseUrl}/api/rooms/${host.code}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-player-token': host.playerToken },
      body: JSON.stringify({ emoji: '🔥' }),
    });

    // 4. Friend polls and receives both the updated state AND the live reaction
    const syncUpdated = await fetch(
      `${baseUrl}/api/rooms/${host.code}?since=${friendVersion}&sinceRx=${beforeRxTs}`,
      { headers: { 'x-player-token': friend.playerToken } }
    ).then((r) => r.json());
    assert.equal(syncUpdated.unchanged, false);
    assert.ok(syncUpdated.version > friendVersion);
    assert.equal(syncUpdated.state.gifts.length, 1);
    assert.equal(syncUpdated.state.gifts[0].title, null); // still redacted!
    assert.equal(syncUpdated.reactions.length, 1);
    assert.equal(syncUpdated.reactions[0].emoji, '🔥');
  } finally {
    closeAll();
    await new Promise((resolve) => server.close(resolve));
  }
});
