import crypto from 'node:crypto';

export const PACKAGE_SIZES = [
  { id: 'tiny', label: 'Tiny Box', hint: 'Jewelry or surprise card' },
  { id: 'small', label: 'Small Cube', hint: 'Classic compact box' },
  { id: 'medium', label: 'Medium Box', hint: 'Standard gift box' },
  { id: 'large', label: 'Large Box', hint: 'Generous & intriguing' },
  { id: 'jumbo', label: 'Jumbo Box', hint: 'Massive centerpiece' },
  { id: 'tube', label: 'Mystery Tube', hint: 'Rolled poster or bottle' },
];

export const WRAPPING_PAPERS = [
  { id: 'tartan', label: 'Tartan Plaid', primary: '#b22234', secondary: '#1b4d3e', accent: '#e6b85c' },
  { id: 'snowflakes', label: 'Midnight Snow', primary: '#1a365d', secondary: '#2c5282', accent: '#e2f1ff' },
  { id: 'candycane', label: 'Candy Cane', primary: '#fff5f5', secondary: '#d62828', accent: '#f7b2b7' },
  { id: 'goldstars', label: 'Emerald & Gold', primary: '#124e3b', secondary: '#0c3528', accent: '#f0c75e' },
  { id: 'polkadots', label: 'Berry Dots', primary: '#9b2c5c', secondary: '#742044', accent: '#ffe8f0' },
  { id: 'kraft', label: 'Rustic Kraft', primary: '#b5885a', secondary: '#9a6f44', accent: '#2f5d44' },
  { id: 'gingerbread', label: 'Cocoa & Holly', primary: '#6f422b', secondary: '#522f1d', accent: '#d9483b' },
  { id: 'frost', label: 'Holographic Frost', primary: '#2d7d8a', secondary: '#55b3c2', accent: '#e6fcff' },
];

export const RIBBON_COLORS = [
  { id: 'gold', label: 'Champagne Gold', hex: '#e8b954', dark: '#b38324' },
  { id: 'crimson', label: 'Holly Crimson', hex: '#d13438', dark: '#8f1d21' },
  { id: 'cream', label: 'Ivory Satin', hex: '#f7eedd', dark: '#cbbca0' },
  { id: 'forest', label: 'Pine Velvet', hex: '#1f6e4a', dark: '#11422c' },
  { id: 'silver', label: 'Frost Silver', hex: '#d8e3ec', dark: '#92a5b5' },
  { id: 'navy', label: 'Midnight Navy', hex: '#233b6e', dark: '#132242' },
];

export const AVATARS = ['🦌', '⛄', '🎅', '🤶', '🧝', '🐧', '🦊', '🐻‍❄️', '🦉', '🍪', '🎄', '⭐'];

const BOT_NAMES = [
  'Barnaby', 'Clover', 'Figgy', 'Juniper', 'Mistletoe', 'Nutmeg', 'Pippin', 'Tinsel', 'Waffles', 'Yeti',
];

const BOT_GIFTS = [
  { title: 'Mini Desktop Waffle Maker', description: 'Makes adorable 4-inch waffles at your desk.', emoji: '🧇' },
  { title: 'Singing Mounted Bass Fish', description: 'Battery-powered wall decor that serenades guests.', emoji: '🐟' },
  { title: 'Giant Tortilla Throw Blanket', description: 'Wrap yourself up like an ultra-cozy burrito.', emoji: '🌯' },
  { title: 'Artisanal Hot Sauce Flight', description: 'Five small-batch sauces from mild to volcanic.', emoji: '🌶️' },
  { title: 'Self-Stirring Coffee Mug', description: 'Press a button and watch a tiny tornado brew.', emoji: '☕' },
  { title: '5-Pound Bag of Gummy Bears', description: 'An irresponsible yet glorious amount of candy.', emoji: '🧸' },
  { title: 'LED Sunset Projection Lamp', description: 'Instant golden hour vibes for any room.', emoji: '🌅' },
  { title: 'Suspiciously Fancy Cheese Knife Set', description: 'Elevate any snack board immediately.', emoji: '🧀' },
  { title: 'Retro Handheld Arcade Console', description: 'Loaded with 200 classic 8-bit mini games.', emoji: '🕹️' },
  { title: 'Heated Sherpa Foot Warmer', description: 'Cloud-level warmth for chilly winter evenings.', emoji: '🧦' },
  { title: 'Desktop Zen Sand Garden', description: 'Tiny rake included for emergency stress relief.', emoji: '🪴' },
  { title: 'Deluxe Matcha Whisk Kit', description: 'Bamboo whisk, ceramic bowl, and ceremonial matcha.', emoji: '🍵' },
];

const ROOM_WORDS = ['PINE', 'SNOW', 'STAR', 'GIFT', 'BELL', 'MINT', 'COZY', 'YULE', 'NOEL', 'SLED'];

function randomId(prefix = '') {
  return prefix + crypto.randomBytes(6).toString('hex');
}

function randomToken() {
  return crypto.randomBytes(16).toString('hex');
}

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRoomCode(existingCodes = new Set()) {
  for (let i = 0; i < 100; i++) {
    const word = randomPick(ROOM_WORDS);
    const num = Math.floor(10 + Math.random() * 90);
    const code = `${word}${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function sanitizeText(str, maxLen = 120) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

export function sanitizeUrl(str) {
  if (typeof str !== 'string') return '';
  const trimmed = str.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.toString().slice(0, 500);
    }
  } catch {
    return '';
  }
  return '';
}

export function createRoom({ hostName, hostAvatar, partyTitle, settings = {} }, existingCodes = new Set()) {
  const cleanName = sanitizeText(hostName, 24);
  if (!cleanName) throw new Error('Please enter your name.');

  const code = generateRoomCode(existingCodes);
  const hostId = randomId('p_');
  const hostToken = randomToken();

  const room = {
    code,
    title: sanitizeText(partyTitle, 48) || `${cleanName}'s White Elephant`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1,
    phase: 'lobby', // 'lobby' | 'playing' | 'final_swap' | 'finished'
    settings: {
      maxStealsPerGift: clampInt(settings.maxStealsPerGift ?? 3, 1, 10),
      noImmediateStealBack: settings.noImmediateStealBack !== false,
      playerOneFinalSwap: settings.playerOneFinalSwap !== false,
      hideGiverUntilEnd: settings.hideGiverUntilEnd !== false,
    },
    players: [
      {
        id: hostId,
        token: hostToken,
        name: cleanName,
        avatar: AVATARS.includes(hostAvatar) ? hostAvatar : AVATARS[0],
        isHost: true,
        isBot: false,
        connected: false,
        joinedAt: Date.now(),
        stealsMade: 0,
        timesStolenFrom: 0,
      },
    ],
    gifts: [],
    turnOrder: [], // array of playerIds
    currentTurnIndex: 0, // which player in turnOrder initiated the current turn
    activePlayerId: null, // who must currently act (may differ during steal chain!)
    stolenGiftIdsThisTurn: [], // gifts stolen in current turn chain (blocked from re-steal this turn)
    lastAction: null, // structured recent event for animations/modals
    eventLog: [],
    nextTreeSlot: 0,
  };

  addLog(room, `${cleanName} opened the holiday parlor! Room code: ${code}`, 'system');

  return { room, playerId: hostId, playerToken: hostToken };
}

function clampInt(val, min, max) {
  const n = Number.parseInt(val, 10);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function touchRoom(room) {
  room.updatedAt = Date.now();
  room.version = (room.version || 0) + 1;
}

function addLog(room, text, type = 'info', meta = {}) {
  room.eventLog.unshift({
    id: randomId('e_'),
    timestamp: Date.now(),
    type,
    text,
    ...meta,
  });
  if (room.eventLog.length > 80) {
    room.eventLog.length = 80;
  }
}

export function findPlayerByToken(room, token) {
  if (!token) return null;
  return room.players.find((p) => p.token === token) || null;
}

export function findPlayerById(room, playerId) {
  return room.players.find((p) => p.id === playerId) || null;
}

export function joinRoom(room, { name, avatar }) {
  if (room.phase !== 'lobby') {
    throw new Error('This White Elephant game has already started!');
  }
  if (room.players.length >= 24) {
    throw new Error('This party room is full (max 24 players).');
  }
  const cleanName = sanitizeText(name, 24);
  if (!cleanName) throw new Error('Please enter your name.');

  const duplicate = room.players.some(
    (p) => p.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`"${cleanName}" is already taken in this room. Pick another name!`);
  }

  const playerId = randomId('p_');
  const playerToken = randomToken();
  const chosenAvatar = AVATARS.includes(avatar)
    ? avatar
    : AVATARS[room.players.length % AVATARS.length];

  const player = {
    id: playerId,
    token: playerToken,
    name: cleanName,
    avatar: chosenAvatar,
    isHost: false,
    isBot: false,
    connected: false,
    joinedAt: Date.now(),
    stealsMade: 0,
    timesStolenFrom: 0,
  };

  room.players.push(player);
  touchRoom(room);
  addLog(room, `${cleanName} joined the party!`, 'join');

  return { playerId, playerToken, player };
}

export function addBotPlayer(room, hostToken) {
  const host = findPlayerByToken(room, hostToken);
  if (!host || !host.isHost) throw new Error('Only the host can add a bot friend.');
  if (room.phase !== 'lobby') throw new Error('Bots can only be added in the lobby.');
  if (room.players.length >= 24) throw new Error('Room is full.');

  const usedNames = new Set(room.players.map((p) => p.name.toLowerCase()));
  let botName = BOT_NAMES.find((n) => !usedNames.has(n.toLowerCase()));
  if (!botName) {
    let idx = 1;
    while (usedNames.has(`elf ${idx}`)) idx++;
    botName = `Elf ${idx}`;
  }

  const botId = randomId('bot_');
  const botToken = randomToken();
  const bot = {
    id: botId,
    token: botToken,
    name: botName,
    avatar: AVATARS[room.players.length % AVATARS.length],
    isHost: false,
    isBot: true,
    connected: true,
    joinedAt: Date.now(),
    stealsMade: 0,
    timesStolenFrom: 0,
  };
  room.players.push(bot);

  // Immediately wrap a gift for the bot
  const usedGiftTitles = new Set(room.gifts.map((g) => g.title));
  const giftTemplate =
    BOT_GIFTS.find((g) => !usedGiftTitles.has(g.title)) || randomPick(BOT_GIFTS);

  submitGift(room, botToken, {
    title: giftTemplate.title,
    description: giftTemplate.description,
    emoji: giftTemplate.emoji,
    size: randomPick(PACKAGE_SIZES).id,
    paper: randomPick(WRAPPING_PAPERS).id,
    ribbon: randomPick(RIBBON_COLORS).id,
  });

  touchRoom(room);
  addLog(room, `${botName} (Bot) joined and slipped a wrapped gift under the tree!`, 'join');
  return bot;
}

export function removePlayer(room, hostToken, targetPlayerId) {
  const host = findPlayerByToken(room, hostToken);
  if (!host || !host.isHost) throw new Error('Only the host can remove players.');
  if (room.phase !== 'lobby') throw new Error('Cannot remove players once the game has started.');
  if (targetPlayerId === host.id) throw new Error('The host cannot remove themselves.');

  const idx = room.players.findIndex((p) => p.id === targetPlayerId);
  if (idx === -1) throw new Error('Player not found.');
  const [removed] = room.players.splice(idx, 1);
  room.gifts = room.gifts.filter((g) => g.giverId !== removed.id);
  touchRoom(room);
  addLog(room, `${removed.name} left the party.`, 'system');
}

export function updateSettings(room, hostToken, newSettings = {}) {
  const host = findPlayerByToken(room, hostToken);
  if (!host || !host.isHost) throw new Error('Only the host can change game rules.');
  if (room.phase !== 'lobby') throw new Error('Rules can only be changed before the game starts.');

  if (newSettings.maxStealsPerGift !== undefined) {
    room.settings.maxStealsPerGift = clampInt(newSettings.maxStealsPerGift, 1, 10);
  }
  if (newSettings.noImmediateStealBack !== undefined) {
    room.settings.noImmediateStealBack = Boolean(newSettings.noImmediateStealBack);
  }
  if (newSettings.playerOneFinalSwap !== undefined) {
    room.settings.playerOneFinalSwap = Boolean(newSettings.playerOneFinalSwap);
  }
  if (newSettings.hideGiverUntilEnd !== undefined) {
    room.settings.hideGiverUntilEnd = Boolean(newSettings.hideGiverUntilEnd);
  }
  if (typeof newSettings.title === 'string' && newSettings.title.trim()) {
    room.title = sanitizeText(newSettings.title, 48);
  }
  touchRoom(room);
}

export function submitGift(room, playerToken, giftInput) {
  if (room.phase !== 'lobby') {
    throw new Error('Gifts are locked once the exchange begins!');
  }
  const player = findPlayerByToken(room, playerToken);
  if (!player) throw new Error('Invalid player session.');

  const title = sanitizeText(giftInput.title, 64);
  if (!title) throw new Error('Please give your present a title!');

  const description = sanitizeText(giftInput.description || '', 220);
  const link = sanitizeUrl(giftInput.link || '');
  const emoji = sanitizeText(giftInput.emoji || '🎁', 8) || '🎁';
  const size = PACKAGE_SIZES.some((s) => s.id === giftInput.size) ? giftInput.size : 'medium';
  const paper = WRAPPING_PAPERS.some((p) => p.id === giftInput.paper) ? giftInput.paper : 'tartan';
  const ribbon = RIBBON_COLORS.some((r) => r.id === giftInput.ribbon) ? giftInput.ribbon : 'gold';

  const existing = room.gifts.find((g) => g.giverId === player.id);
  const sizeObj = PACKAGE_SIZES.find((s) => s.id === size);
  const paperObj = WRAPPING_PAPERS.find((p) => p.id === paper);

  if (existing) {
    existing.title = title;
    existing.description = description;
    existing.link = link;
    existing.emoji = emoji;
    existing.size = size;
    existing.paper = paper;
    existing.ribbon = ribbon;
    existing.updatedAt = Date.now();
    if (!player.isBot) {
      addLog(
        room,
        `${player.name} re-wrapped their present as a ${sizeObj.label} in ${paperObj.label}.`,
        'wrap'
      );
    }
    touchRoom(room);
    return existing;
  }

  const gift = {
    id: randomId('g_'),
    giverId: player.id,
    title,
    description,
    link,
    emoji,
    size,
    paper,
    ribbon,
    treeSlot: room.nextTreeSlot++,
    tilt: Number(((Math.random() - 0.5) * 7).toFixed(1)),
    isUnwrapped: false,
    ownerId: null,
    stealCount: 0,
    isFrozen: false,
    unwrappedOrder: null,
    stealHistory: [], // { fromId, toId, timestamp }
    createdAt: Date.now(),
  };

  room.gifts.push(gift);
  touchRoom(room);
  if (!player.isBot) {
    addLog(
      room,
      `${player.name} placed a ${sizeObj.label} (${paperObj.label}) under the tree!`,
      'wrap'
    );
  }
  return gift;
}

export function startGame(room, hostToken) {
  const host = findPlayerByToken(room, hostToken);
  if (!host || !host.isHost) throw new Error('Only the host can start the game.');
  if (room.phase !== 'lobby') throw new Error('The game has already started.');
  if (room.players.length < 2) {
    throw new Error('Need at least 2 players to start White Elephant!');
  }

  const playersWithoutGifts = room.players.filter(
    (p) => !room.gifts.some((g) => g.giverId === p.id)
  );
  if (playersWithoutGifts.length > 0) {
    const names = playersWithoutGifts.map((p) => p.name).join(', ');
    throw new Error(`Everyone needs a gift under the tree first! Waiting on: ${names}`);
  }

  // Shuffle gift positions slightly so turn order & tree position don't leak who brought what
  const shuffledSlots = shuffle(room.gifts.map((_, i) => i));
  room.gifts.forEach((g, idx) => {
    g.treeSlot = shuffledSlots[idx];
    g.isUnwrapped = false;
    g.ownerId = null;
    g.stealCount = 0;
    g.isFrozen = false;
    g.unwrappedOrder = null;
    g.stealHistory = [];
  });

  room.players.forEach((p) => {
    p.stealsMade = 0;
    p.timesStolenFrom = 0;
  });

  room.turnOrder = shuffle(room.players.map((p) => p.id));
  room.currentTurnIndex = 0;
  room.activePlayerId = room.turnOrder[0];
  room.stolenGiftIdsThisTurn = [];
  room.phase = 'playing';
  touchRoom(room);

  const firstPlayer = findPlayerById(room, room.activePlayerId);
  const orderText = room.turnOrder
    .map((id, i) => `#${i + 1} ${findPlayerById(room, id)?.name}`)
    .join(', ');

  addLog(room, `Numbers drawn! Turn order: ${orderText}`, 'start');
  addLog(room, `It's ${firstPlayer.name}'s turn (#1) — pick a present from under the tree!`, 'turn');

  room.lastAction = {
    id: randomId('act_'),
    type: 'game_started',
    actorId: host.id,
    actorName: host.name,
    activePlayerId: firstPlayer.id,
    activePlayerName: firstPlayer.name,
    timestamp: Date.now(),
  };
}

export function getStealableGifts(room, playerId) {
  if (room.phase !== 'playing' && room.phase !== 'final_swap') return [];
  return room.gifts.filter((g) => {
    if (!g.isUnwrapped) return false;
    if (g.isFrozen) return false;
    if (g.ownerId === playerId) return false;
    if (room.phase === 'playing') {
      if (room.settings.noImmediateStealBack && room.stolenGiftIdsThisTurn.includes(g.id)) {
        return false;
      }
      // Even when noImmediateStealBack is disabled, prevent repeating a gift already stolen twice in same chain
      if (room.stolenGiftIdsThisTurn.length > 0 && room.stolenGiftIdsThisTurn[room.stolenGiftIdsThisTurn.length - 1] === g.id) {
        return false;
      }
    }
    return true;
  });
}

export function getUnwrappableGifts(room, playerId) {
  if (room.phase !== 'playing') return [];
  const wrapped = room.gifts.filter((g) => !g.isUnwrapped);
  // If more than 1 wrapped gift remains, steer players away from accidentally opening their own
  const othersWrapped = wrapped.filter((g) => g.giverId !== playerId);
  if (othersWrapped.length > 0) {
    return othersWrapped;
  }
  return wrapped;
}

export function unwrapGift(room, playerToken, giftId) {
  if (room.phase !== 'playing') {
    throw new Error('You can only unwrap presents during active gameplay.');
  }
  const player = findPlayerByToken(room, playerToken);
  if (!player) throw new Error('Invalid player session.');
  if (room.activePlayerId !== player.id) {
    throw new Error("It's not your turn right now!");
  }

  const gift = room.gifts.find((g) => g.id === giftId);
  if (!gift) throw new Error('Gift not found.');
  if (gift.isUnwrapped) throw new Error('That present is already unwrapped!');

  const wrappedCount = room.gifts.filter((g) => !g.isUnwrapped).length;
  if (gift.giverId === player.id && wrappedCount > 1) {
    throw new Error("That's the present you brought! Pick someone else's wrapped gift.");
  }

  const unwrappedSoFar = room.gifts.filter((g) => g.isUnwrapped).length;
  gift.isUnwrapped = true;
  gift.ownerId = player.id;
  gift.unwrappedOrder = unwrappedSoFar + 1;

  const sizeObj = PACKAGE_SIZES.find((s) => s.id === gift.size);
  addLog(
    room,
    `${player.name} unwrapped a ${sizeObj?.label || 'gift'} and revealed: ${gift.emoji} ${gift.title}!`,
    'unwrap',
    { giftId: gift.id, actorId: player.id }
  );

  room.lastAction = {
    id: randomId('act_'),
    type: 'unwrap',
    actorId: player.id,
    actorName: player.name,
    actorAvatar: player.avatar,
    giftId: gift.id,
    giftTitle: gift.title,
    giftDescription: gift.description,
    giftEmoji: gift.emoji,
    giftSize: gift.size,
    giftPaper: gift.paper,
    giftRibbon: gift.ribbon,
    timestamp: Date.now(),
  };

  advanceAfterUnwrap(room);
  touchRoom(room);
  return gift;
}

export function stealGift(room, playerToken, giftId) {
  if (room.phase !== 'playing') {
    throw new Error('Stealing is only allowed during active turns.');
  }
  const thief = findPlayerByToken(room, playerToken);
  if (!thief) throw new Error('Invalid player session.');
  if (room.activePlayerId !== thief.id) {
    throw new Error("It's not your turn right now!");
  }

  const gift = room.gifts.find((g) => g.id === giftId);
  if (!gift || !gift.isUnwrapped) {
    throw new Error('You can only steal an already-unwrapped gift.');
  }
  if (gift.ownerId === thief.id) {
    throw new Error('You already hold that gift!');
  }
  if (gift.isFrozen) {
    throw new Error('That gift has reached its steal limit and is locked!');
  }
  if (room.settings.noImmediateStealBack && room.stolenGiftIdsThisTurn.includes(gift.id)) {
    throw new Error('That gift was just stolen this turn and is protected until the next turn!');
  }
  if (
    room.stolenGiftIdsThisTurn.length > 0 &&
    room.stolenGiftIdsThisTurn[room.stolenGiftIdsThisTurn.length - 1] === gift.id
  ) {
    throw new Error('Cannot immediately steal back the exact gift just taken!');
  }

  const victim = findPlayerById(room, gift.ownerId);
  if (!victim) throw new Error('Gift has no current holder.');

  gift.ownerId = thief.id;
  gift.stealCount += 1;
  if (gift.stealCount >= room.settings.maxStealsPerGift) {
    gift.isFrozen = true;
  }
  gift.stealHistory.push({
    fromId: victim.id,
    toId: thief.id,
    timestamp: Date.now(),
  });

  thief.stealsMade += 1;
  victim.timesStolenFrom += 1;
  room.stolenGiftIdsThisTurn.push(gift.id);

  // Now the victim immediately chooses to unwrap or steal another gift!
  room.activePlayerId = victim.id;

  const lockMsg = gift.isFrozen
    ? ` 🔒 LOCKED FOREVER (steal ${gift.stealCount}/${room.settings.maxStealsPerGift})!`
    : ` (Steal ${gift.stealCount}/${room.settings.maxStealsPerGift})`;

  addLog(
    room,
    `${thief.name} STOLE ${gift.emoji} ${gift.title} from ${victim.name}!${lockMsg}`,
    'steal',
    { giftId: gift.id, actorId: thief.id, victimId: victim.id, frozen: gift.isFrozen }
  );
  addLog(room, `${victim.name} is up next to steal another gift or unwrap a new one!`, 'turn');

  room.lastAction = {
    id: randomId('act_'),
    type: 'steal',
    actorId: thief.id,
    actorName: thief.name,
    actorAvatar: thief.avatar,
    victimId: victim.id,
    victimName: victim.name,
    victimAvatar: victim.avatar,
    giftId: gift.id,
    giftTitle: gift.title,
    giftEmoji: gift.emoji,
    stealCount: gift.stealCount,
    maxSteals: room.settings.maxStealsPerGift,
    isFrozen: gift.isFrozen,
    timestamp: Date.now(),
  };

  touchRoom(room);
  return gift;
}

function advanceAfterUnwrap(room) {
  room.stolenGiftIdsThisTurn = [];
  room.currentTurnIndex += 1;

  if (room.currentTurnIndex < room.turnOrder.length) {
    room.activePlayerId = room.turnOrder[room.currentTurnIndex];
    const nextPlayer = findPlayerById(room, room.activePlayerId);
    addLog(
      room,
      `Turn #${room.currentTurnIndex + 1}: ${nextPlayer.name}'s turn! Unwrap a gift or steal one.`,
      'turn'
    );
    return;
  }

  // All presents have been unwrapped! Check for Player #1 Final Swap Bonus
  const playerOneId = room.turnOrder[0];
  const playerOne = findPlayerById(room, playerOneId);
  const swappable = room.gifts.filter(
    (g) => g.isUnwrapped && !g.isFrozen && g.ownerId !== playerOneId
  );

  if (room.settings.playerOneFinalSwap && swappable.length > 0 && playerOne) {
    room.phase = 'final_swap';
    room.activePlayerId = playerOneId;
    addLog(
      room,
      `All gifts are open! Bonus Final Turn: ${playerOne.name} (#1) may KEEP their gift or SWAP with any unlocked gift!`,
      'bonus'
    );
  } else {
    finishGame(room);
  }
}

export function resolveFinalSwap(room, playerToken, { keep = false, giftId = null }) {
  if (room.phase !== 'final_swap') {
    throw new Error('Not currently in the final swap bonus phase.');
  }
  const playerOne = findPlayerByToken(room, playerToken);
  if (!playerOne || playerOne.id !== room.activePlayerId) {
    throw new Error('Only Player #1 can decide the final bonus swap!');
  }

  const p1Gift = room.gifts.find((g) => g.ownerId === playerOne.id);

  if (keep) {
    addLog(
      room,
      `${playerOne.name} decided to KEEP ${p1Gift?.emoji || '🎁'} ${p1Gift?.title || 'their gift'}!`,
      'keep'
    );
    room.lastAction = {
      id: randomId('act_'),
      type: 'final_keep',
      actorId: playerOne.id,
      actorName: playerOne.name,
      actorAvatar: playerOne.avatar,
      giftId: p1Gift?.id,
      giftTitle: p1Gift?.title,
      giftEmoji: p1Gift?.emoji,
      timestamp: Date.now(),
    };
    finishGame(room);
    return;
  }

  const targetGift = room.gifts.find((g) => g.id === giftId);
  if (!targetGift || !targetGift.isUnwrapped || targetGift.ownerId === playerOne.id) {
    throw new Error('Pick another player’s unwrapped gift to swap with.');
  }
  if (targetGift.isFrozen) {
    throw new Error('That gift is locked and cannot be swapped!');
  }

  const otherPlayer = findPlayerById(room, targetGift.ownerId);
  if (!otherPlayer || !p1Gift) {
    throw new Error('Could not complete swap.');
  }

  // Perform the final swap
  targetGift.ownerId = playerOne.id;
  targetGift.stealCount += 1;
  if (targetGift.stealCount >= room.settings.maxStealsPerGift) {
    targetGift.isFrozen = true;
  }
  targetGift.stealHistory.push({
    fromId: otherPlayer.id,
    toId: playerOne.id,
    timestamp: Date.now(),
  });

  p1Gift.ownerId = otherPlayer.id;
  playerOne.stealsMade += 1;
  otherPlayer.timesStolenFrom += 1;

  addLog(
    room,
    `FINAL SWAP! ${playerOne.name} traded ${p1Gift.emoji} ${p1Gift.title} for ${otherPlayer.name}'s ${targetGift.emoji} ${targetGift.title}!`,
    'steal'
  );

  room.lastAction = {
    id: randomId('act_'),
    type: 'final_swap',
    actorId: playerOne.id,
    actorName: playerOne.name,
    actorAvatar: playerOne.avatar,
    victimId: otherPlayer.id,
    victimName: otherPlayer.name,
    victimAvatar: otherPlayer.avatar,
    giftId: targetGift.id,
    giftTitle: targetGift.title,
    giftEmoji: targetGift.emoji,
    tradedTitle: p1Gift.title,
    tradedEmoji: p1Gift.emoji,
    timestamp: Date.now(),
  };

  finishGame(room);
}

function finishGame(room) {
  room.phase = 'finished';
  room.activePlayerId = null;
  room.stolenGiftIdsThisTurn = [];
  touchRoom(room);
  addLog(room, '🎉 White Elephant complete! Every gift has found its holiday home!', 'finish');
}

export function resetForNewGame(room, hostToken) {
  const host = findPlayerByToken(room, hostToken);
  if (!host || !host.isHost) throw new Error('Only the host can start a new round.');

  room.phase = 'lobby';
  room.gifts = [];
  room.turnOrder = [];
  room.currentTurnIndex = 0;
  room.activePlayerId = null;
  room.stolenGiftIdsThisTurn = [];
  room.lastAction = null;
  room.nextTreeSlot = 0;

  room.players.forEach((p) => {
    p.stealsMade = 0;
    p.timesStolenFrom = 0;
  });

  // Re-wrap gifts for bots automatically
  const usedTitles = new Set();
  for (const p of room.players) {
    if (p.isBot) {
      const tmpl = BOT_GIFTS.find((g) => !usedTitles.has(g.title)) || randomPick(BOT_GIFTS);
      usedTitles.add(tmpl.title);
      submitGift(room, p.token, {
        title: tmpl.title,
        description: tmpl.description,
        emoji: tmpl.emoji,
        size: randomPick(PACKAGE_SIZES).id,
        paper: randomPick(WRAPPING_PAPERS).id,
        ribbon: randomPick(RIBBON_COLORS).id,
      });
    }
  }

  touchRoom(room);
  addLog(room, `${host.name} reset the tree for a fresh round of White Elephant!`, 'system');
}

export function runBotTurn(room) {
  if (room.phase !== 'playing' && room.phase !== 'final_swap') return false;
  const active = findPlayerById(room, room.activePlayerId);
  if (!active || !active.isBot) return false;

  if (room.phase === 'final_swap') {
    const swappable = getStealableGifts(room, active.id);
    if (swappable.length > 0 && Math.random() < 0.55) {
      const target = randomPick(swappable);
      resolveFinalSwap(room, active.token, { keep: false, giftId: target.id });
    } else {
      resolveFinalSwap(room, active.token, { keep: true });
    }
    return true;
  }

  const stealable = getStealableGifts(room, active.id);
  const unwrappable = getUnwrappableGifts(room, active.id);

  // Bots steal about 45% of the time if stealable gifts exist (higher if few wrapped gifts remain)
  const shouldSteal =
    stealable.length > 0 &&
    (unwrappable.length === 0 || Math.random() < (room.stolenGiftIdsThisTurn.length >= 2 ? 0.2 : 0.45));

  if (shouldSteal) {
    // Prefer popular gifts slightly for fun drama
    const sorted = [...stealable].sort((a, b) => b.stealCount - a.stealCount);
    const target = Math.random() < 0.6 ? sorted[0] : randomPick(stealable);
    stealGift(room, active.token, target.id);
    return true;
  }

  if (unwrappable.length > 0) {
    const target = randomPick(unwrappable);
    unwrapGift(room, active.token, target.id);
    return true;
  }

  return false;
}

export function computeSuperlatives(room) {
  if (room.phase !== 'finished') return [];
  const awards = [];

  const mostStolen = [...room.gifts].sort((a, b) => b.stealCount - a.stealCount)[0];
  if (mostStolen && mostStolen.stealCount > 0) {
    awards.push({
      badge: '🔥',
      title: 'Most Fought-Over Gift',
      detail: `${mostStolen.emoji} ${mostStolen.title} (stolen ${mostStolen.stealCount}×)`,
    });
  }

  const masterThief = [...room.players].sort((a, b) => b.stealsMade - a.stealsMade)[0];
  if (masterThief && masterThief.stealsMade > 0) {
    awards.push({
      badge: '🦝',
      title: 'Master Gift Bandit',
      detail: `${masterThief.avatar} ${masterThief.name} (${masterThief.stealsMade} steal${masterThief.stealsMade === 1 ? '' : 's'})`,
    });
  }

  const mostTargeted = [...room.players].sort((a, b) => b.timesStolenFrom - a.timesStolenFrom)[0];
  if (mostTargeted && mostTargeted.timesStolenFrom > 0) {
    awards.push({
      badge: '💔',
      title: 'Heartbroken Hero',
      detail: `${mostTargeted.avatar} ${mostTargeted.name} (stolen from ${mostTargeted.timesStolenFrom}×)`,
    });
  }

  const untouched = room.gifts.filter((g) => g.stealCount === 0);
  if (untouched.length > 0) {
    awards.push({
      badge: '🕊️',
      title: 'Safest Gift in the Room',
      detail: `${untouched[0].emoji} ${untouched[0].title} (0 steals!)`,
    });
  }

  return awards;
}

/**
 * Produces a privacy-safe view of the room tailored to a specific viewer.
 * Unwrapped gifts are revealed; wrapped gifts hide title/description/giver from everyone except their giver!
 */
export function getClientState(room, viewerPlayerId = null) {
  const stealableIds = new Set(
    viewerPlayerId && room.activePlayerId === viewerPlayerId
      ? getStealableGifts(room, viewerPlayerId).map((g) => g.id)
      : []
  );
  const unwrappableIds = new Set(
    viewerPlayerId && room.activePlayerId === viewerPlayerId
      ? getUnwrappableGifts(room, viewerPlayerId).map((g) => g.id)
      : []
  );

  const playerMap = new Map(room.players.map((p) => [p.id, p]));

  const gifts = room.gifts.map((g) => {
    const isMine = viewerPlayerId && g.giverId === viewerPlayerId;
    const revealGiver =
      room.phase === 'finished' ||
      (g.isUnwrapped && !room.settings.hideGiverUntilEnd) ||
      isMine;
    const revealContents = g.isUnwrapped || isMine;

    const giver = playerMap.get(g.giverId);
    const owner = g.ownerId ? playerMap.get(g.ownerId) : null;

    return {
      id: g.id,
      size: g.size,
      paper: g.paper,
      ribbon: g.ribbon,
      treeSlot: g.treeSlot,
      tilt: g.tilt,
      isUnwrapped: g.isUnwrapped,
      ownerId: g.ownerId,
      ownerName: owner ? owner.name : null,
      ownerAvatar: owner ? owner.avatar : null,
      stealCount: g.stealCount,
      isFrozen: g.isFrozen,
      unwrappedOrder: g.unwrappedOrder,
      isMine: Boolean(isMine),
      canSteal: stealableIds.has(g.id),
      canUnwrap: unwrappableIds.has(g.id),
      protectedThisTurn:
        g.isUnwrapped &&
        !g.isFrozen &&
        room.phase === 'playing' &&
        room.settings.noImmediateStealBack &&
        room.stolenGiftIdsThisTurn.includes(g.id),
      // Privacy-gated fields
      title: revealContents ? g.title : null,
      description: revealContents ? g.description : null,
      link: revealContents ? g.link : null,
      emoji: revealContents ? g.emoji : null,
      giverId: revealGiver ? g.giverId : null,
      giverName: revealGiver && giver ? giver.name : null,
      giverAvatar: revealGiver && giver ? giver.avatar : null,
    };
  });

  const players = room.players.map((p) => {
    const hasGift = room.gifts.some((g) => g.giverId === p.id);
    const heldGift = room.gifts.find((g) => g.ownerId === p.id) || null;
    const turnNumber = room.turnOrder.indexOf(p.id);
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: p.isHost,
      isBot: p.isBot,
      connected: p.connected,
      hasGift,
      turnNumber: turnNumber >= 0 ? turnNumber + 1 : null,
      heldGiftId: heldGift ? heldGift.id : null,
      stealsMade: p.stealsMade,
      timesStolenFrom: p.timesStolenFrom,
      isActive: room.activePlayerId === p.id,
    };
  });

  return {
    code: room.code,
    title: room.title,
    phase: room.phase,
    settings: { ...room.settings },
    players,
    gifts,
    turnOrder: [...room.turnOrder],
    currentTurnIndex: room.currentTurnIndex,
    activePlayerId: room.activePlayerId,
    stolenGiftIdsThisTurn: [...room.stolenGiftIdsThisTurn],
    lastAction: room.lastAction,
    eventLog: room.eventLog.slice(0, 40),
    superlatives: computeSuperlatives(room),
    catalog: {
      sizes: PACKAGE_SIZES,
      papers: WRAPPING_PAPERS,
      ribbons: RIBBON_COLORS,
      avatars: AVATARS,
    },
    viewerId: viewerPlayerId,
    version: room.version || 1,
    updatedAt: room.updatedAt,
  };
}
