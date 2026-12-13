// state.js — one game state object, a seeded random source, and small math helpers.
export const W = 1280;
export const H = 720;
export const PANEL_X = 884;      // the ledger panel owns the right 396 px
export const WATER_Y = 318;      // the waterline across the play area
export const DECK_Y = 452;       // top of the pier deck the angler stands on

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Deterministic RNG (mulberry32) so ?seed= and the screenshot scenes reproduce.
export function makeRand(seed) {
  let s = (seed >>> 0) || 1;
  return function rand() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed) {
  return {
    rand: makeRand(seed),
    screen: 'title',          // title | play | end
    phase: 'ready',           // ready | casting | waiting | bite | reeling | caught | message
    paused: false,
    shopOpen: false,
    muted: false,
    day: 1,
    castsLeft: 8,
    spotIdx: 0,
    gear: { rod: 0, line: 0, bait: 0 },
    coins: 40,
    earned: 0,                // lifetime sales; the goal is measured on this
    catches: 0,
    todayLog: [],             // {name, kg, value} for the ledger panel
    best: null,               // {name, kg, value}
    won: false,
    // cast / bite
    power: 0, powerDir: 1,
    castT: 0, bobberX: 620, bobberY: WATER_Y, castZone: 1,
    waitT: 0, biteIn: 3, nibbleIn: 1, nibbleT: 0, biteWindow: 0,
    pendingFish: null,
    // reel fight
    hooked: null,             // {sp, kg, value, progress, tension, surge, surgeIn, slackT, overT, perfect, jumpSeed}
    lastCatch: null,
    message: '', messageT: 0, messageKind: 'info',
    particles: [], rings: [], floaters: [],
    coinAnim: 0, shake: 0,
    time: 0,
    shot: null,
  };
}

export function timeIdxOf(G) {
  const used = 8 - G.castsLeft;
  return Math.min(3, Math.floor(used / 2)); // two casts per time of day
}

export function say(G, text, kind = 'info', seconds = 2.4) {
  G.message = text;
  G.messageKind = kind;
  G.messageT = seconds;
}

export function splash(G, x, y, count, color = '#dff4fb') {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (G.rand() - 0.5) * 1.7;
    const sp = 60 + G.rand() * 190;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.45 + G.rand() * 0.5, maxLife: 0.9, r: 1.6 + G.rand() * 3.2, color,
    });
  }
  G.rings.push({ x, y: y + 3, r: 6, life: 0.9, maxLife: 0.9 });
}

export function floater(G, x, y, text, color = '#ffe9a3', size = 30) {
  G.floaters.push({ x, y, text, color, size, life: 1.6, maxLife: 1.6 });
}
