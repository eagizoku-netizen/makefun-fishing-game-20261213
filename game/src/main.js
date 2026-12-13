// main.js — Tideledger game logic: cast, read the bite, hook, reel against
// tension, sell into the ledger, upgrade gear, and beat the 7-day goal.
// Rendering lives in render-water.js / hud.js; this file only runs the rules.
import { W, H, WATER_Y, clamp, lerp, newGame, timeIdxOf, say, splash, floater } from './state.js';
import { SPOTS, GEAR, GOAL_COINS, DAYS, CASTS_PER_DAY } from './spots.js';
import { pickSpecies, rollWeight, fishValue } from './species.js';
import { drawScene, hookedFishPos } from './render-water.js';
import {
  uiButtons, clearButtons, drawLedgerPanel, drawHeadline, drawBottomBar,
  drawTitle, drawShop, drawCatchCard, drawEnd, drawPaused,
} from './hud.js';
import { attachInput } from './input.js';
import { sfx, setMuted } from './audio.js';
import { setupShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shotName = params.get('shot');

let G = newGame(seed);
if (shotName) setupShot(G, shotName);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let holding = false;
let reelTickIn = 0;
let goalAnnounced = false;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// ---------- actions ----------

function startGame() {
  const muted = G.muted;
  G = newGame(seed + Math.floor(Math.random() * 100000));
  G.muted = muted;
  setMuted(muted);
  G.screen = 'play';
  goalAnnounced = false;
  say(G, 'Day 1 — Dawn at Lantern Pier', 'info', 3);
  announce('Day 1. Cast with Space or click.');
}

function cast() {
  const rod = GEAR.rod[G.gear.rod];
  const effective = clamp(G.power + rod.castBonus, 0, 1);
  G.castZone = effective < 0.45 ? 0 : effective < 0.78 ? 1 : 2;
  G.bobberX = lerp(492, 828, effective);
  G.phase = 'casting';
  G.castT = 0;
  sfx.cast();
}

function landCast() {
  G.phase = 'waiting';
  const bait = GEAR.bait[G.gear.bait];
  G.biteIn = (2.4 + G.rand() * 3.6) * bait.biteSpeed;
  G.nibbleIn = 0.6 + G.rand() * 1.2;
  G.nibbleT = 0;
  G.pendingFish = pickSpecies(G.rand, G.spotIdx, timeIdxOf(G), G.castZone, G.gear.bait);
  splash(G, G.bobberX, WATER_Y, 10);
  sfx.plop();
}

function hookFish() {
  const perfect = G.biteWindow > 0.58; // struck in the first blink of the bite
  const sp = G.pendingFish;
  const kg = rollWeight(G.rand, sp);
  G.hooked = {
    sp, kg,
    value: fishValue(sp, kg, perfect),
    perfect,
    progress: 0.05,
    tension: 0.46,
    surge: 0,
    surgeIn: 1.5 + G.rand() * 2.0,
    slackT: 0, overT: 0,
    jumpSeed: G.rand(),
    wasJumping: false,
  };
  G.phase = 'reeling';
  splash(G, G.bobberX, WATER_Y, 26);
  sfx.hook();
  announce(`Hooked a ${sp.name}, ${kg.toFixed(1)} kilograms. Hold to reel, ease off when it runs.`);
}

function landFish() {
  const hk = G.hooked;
  G.lastCatch = { sp: hk.sp, kg: hk.kg, value: hk.value, perfect: hk.perfect };
  G.coins += hk.value;
  G.earned += hk.value;
  G.catches += 1;
  G.todayLog.push({ name: hk.sp.name, kg: hk.kg, value: hk.value });
  if (!G.best || hk.value > G.best.value) {
    G.best = { name: hk.sp.name, kg: hk.kg, value: hk.value };
  }
  G.hooked = null;
  G.phase = 'caught';
  G.coinAnim = 1;
  splash(G, 452, WATER_Y, 40);
  floater(G, 452, WATER_Y - 70, `+${hk.value} coins`, '#ffd76a', 34);
  sfx.caught();
  sfx.coin();
  sfx.splash();
  announce(`Caught ${hk.sp.name}, sold for ${hk.value} coins.`);
  if (!goalAnnounced && G.earned >= GOAL_COINS) {
    goalAnnounced = true;
    say(G, 'Goal reached! Fish on for score.', 'good', 3.5);
  }
}

function loseFish(reason) {
  G.hooked = null;
  G.phase = 'message';
  G.messagePhaseT = 1.7;
  say(G, reason, 'bad', 1.7);
  announce(reason);
}

function afterCast() {
  G.castsLeft -= 1;
  G.hooked = null;
  G.pendingFish = null;
  if (G.castsLeft > 0) {
    G.phase = 'ready';
    return;
  }
  // the day is done
  if (G.day >= DAYS) {
    G.won = G.earned >= GOAL_COINS;
    G.screen = 'end';
    if (G.won) sfx.win(); else sfx.lose();
    announce(G.won ? 'You reached the goal. The ledger balances.' : 'The week ended short of the goal.');
    return;
  }
  const dayWorth = G.todayLog.reduce((sum, e) => sum + e.value, 0);
  G.day += 1;
  G.castsLeft = CASTS_PER_DAY;
  G.todayLog = [];
  G.phase = 'ready';
  say(G, `Day ${G.day} — yesterday was worth ${dayWorth} coins`, 'good', 3.6);
  sfx.dayEnd();
  announce(`Day ${G.day}. Yesterday was worth ${dayWorth} coins.`);
}

function primaryAction() {
  if (G.screen === 'title') { startGame(); return; }
  if (G.screen === 'end') { startGame(); return; }
  if (G.paused || G.shopOpen) return;
  if (G.phase === 'ready') cast();
  else if (G.phase === 'waiting') {
    // struck at a nibble: the fish spooks and the cast is spent
    splash(G, G.bobberX, WATER_Y, 16);
    sfx.escape();
    loseFish('Too eager — that was only a nibble. It spooked.');
  } else if (G.phase === 'bite') hookFish();
  else if (G.phase === 'caught') afterCast();
  else if (G.phase === 'message') { G.messagePhaseT = 0; }
}

function buyGear(kind) {
  const tier = G.gear[kind] + 1;
  const item = GEAR[kind][tier];
  if (!item) return;
  if (G.coins < item.price) { sfx.denied(); return; }
  G.coins -= item.price;
  G.gear[kind] = tier;
  sfx.buy();
  say(G, `${item.name} — yours.`, 'good', 2.2);
  announce(`Bought ${item.name}.`);
}

function handleButton(id) {
  if (id === 'start' || id === 'restart') startGame();
  else if (id === 'continue') afterCast();
  else if (id === 'shop') { if (G.phase === 'ready' || G.phase === 'message') G.shopOpen = true; }
  else if (id === 'close-shop') G.shopOpen = false;
  else if (id === 'pause') G.paused = !G.paused;
  else if (id === 'mute') { G.muted = !G.muted; setMuted(G.muted); }
  else if (id.startsWith('spot:')) {
    if (G.phase === 'ready' && !G.shopOpen) {
      G.spotIdx = Number(id.slice(5));
      say(G, `${SPOTS[G.spotIdx].name} — ${SPOTS[G.spotIdx].blurb}`, 'info', 2.6);
    }
  } else if (id.startsWith('buy:')) buyGear(id.slice(4));
}

// ---------- update ----------

function updateReeling(dt) {
  const hk = G.hooked;
  const line = GEAR.line[G.gear.line];
  const safe = GEAR.rod[G.gear.rod].safeWidth;
  const safeLo = 0.52 - safe / 2;
  const safeHi = 0.52 + safe / 2;

  // the fish runs in bursts; the run is the moment to ease off
  if (hk.surge > 0) {
    hk.surge -= dt;
    if (hk.surge <= 0) announce('It tires — reel!');
  } else {
    hk.surgeIn -= dt;
    if (hk.surgeIn <= 0) {
      hk.surge = 0.85 + G.rand() * 0.75;
      hk.surgeIn = (2.0 + G.rand() * 2.2) * (1.15 - hk.sp.fight * 0.5);
      sfx.surge();
      announce('It runs! Ease off until it tires!');
      splash(G, hookedFishPos(G).x, WATER_Y, 12);
    }
  }

  if (holding) {
    hk.tension += dt * (0.38 + hk.sp.fight * 0.40 + (hk.surge > 0 ? 0.50 : 0));
    const inSafe = hk.tension >= safeLo && hk.tension <= safeHi;
    hk.progress += dt * (0.175 - hk.sp.fight * 0.055) * (inSafe ? 1.3 : 0.75);
    reelTickIn -= dt;
    if (reelTickIn <= 0) { reelTickIn = 0.09; sfx.reelTick(); }
  } else {
    hk.tension -= dt * 0.62;
    hk.progress -= dt * (hk.surge > 0 ? 0.045 : 0.014);
  }
  hk.tension = clamp(hk.tension, 0, 1.2);
  hk.progress = clamp(hk.progress, 0, 1);

  // splash where the fish breaks the surface, and where it lands
  const pos = hookedFishPos(G);
  if (pos.jumping !== hk.wasJumping) {
    splash(G, pos.x, WATER_Y, pos.jumping ? 18 : 26);
    if (!pos.jumping) sfx.splash();
    hk.wasJumping = pos.jumping;
  }

  if (hk.tension > line.maxTension) {
    hk.overT += dt;
    G.shake = Math.max(G.shake, 2.5);
    if (hk.overT > 0.65) {
      sfx.snap();
      loseFish('The line snapped! Ease off when it runs.');
      return;
    }
  } else {
    hk.overT = Math.max(0, hk.overT - dt * 2);
  }

  if (hk.tension < 0.12) {
    hk.slackT += dt;
    if (hk.slackT > 1.7) {
      sfx.escape();
      loseFish('Too much slack — it shook the hook free.');
      return;
    }
  } else {
    hk.slackT = 0;
  }

  if (hk.progress >= 1) landFish();
}

function update(dt) {
  G.time += dt;
  G.coinAnim = Math.max(0, G.coinAnim - dt * 2.2);
  G.shake = Math.max(0, G.shake - dt * 9);
  if (G.messageT > 0) G.messageT -= dt;

  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.rings) { r.life -= dt; r.r += 46 * dt; }
  G.rings = G.rings.filter((r) => r.life > 0);
  for (const f of G.floaters) { f.life -= dt; f.y -= 42 * dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  if (G.screen !== 'play' || G.paused || G.shopOpen) return;

  if (G.phase === 'ready') {
    G.power += G.powerDir * dt * 0.82;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'casting') {
    G.castT += dt / 0.85;
    if (G.castT >= 1) landCast();
  } else if (G.phase === 'waiting') {
    G.biteIn -= dt;
    G.nibbleIn -= dt;
    if (G.nibbleT > 0) G.nibbleT -= dt;
    if (G.nibbleIn <= 0 && G.biteIn > 0.5) {
      G.nibbleIn = 0.8 + G.rand() * 1.6;
      G.nibbleT = 0.45;
      G.rings.push({ x: G.bobberX, y: WATER_Y + 4, r: 8, life: 0.8, maxLife: 0.8 });
      sfx.nibble();
    }
    if (G.biteIn <= 0) {
      G.phase = 'bite';
      G.biteWindow = 0.95;
      splash(G, G.bobberX, WATER_Y, 20);
      sfx.bite();
      announce('A bite! Strike now!');
    }
  } else if (G.phase === 'bite') {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) {
      sfx.escape();
      loseFish('Too slow — it spat the hook and left.');
    }
  } else if (G.phase === 'reeling') {
    updateReeling(dt);
  } else if (G.phase === 'message') {
    G.messagePhaseT -= dt;
    if (G.messagePhaseT <= 0) afterCast();
  }
}

// ---------- render ----------

function render() {
  clearButtons();
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  if (G.screen === 'title') {
    drawScene(ctx, G, true);
    drawTitle(ctx, G);
  } else if (G.screen === 'end') {
    drawScene(ctx, G, true);
    drawEnd(ctx, G);
  } else {
    drawScene(ctx, G, false);
    if (!G.shopOpen && G.phase !== 'caught') {
      drawHeadline(ctx, G);
      drawBottomBar(ctx, G);
    }
    drawLedgerPanel(ctx, G);
    if (G.shopOpen) drawShop(ctx, G);
    if (G.phase === 'caught') drawCatchCard(ctx, G);
    if (G.paused) drawPaused(ctx);
  }
  ctx.restore();
}

// ---------- input ----------

attachInput(canvas, {
  onPress(x, y) {
    holding = true;
    const button = [...uiButtons].reverse().find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    );
    if (button) {
      holding = false;
      handleButton(button.id);
      return;
    }
    primaryAction();
  },
  onRelease() { holding = false; },
  onKey(code, down) {
    if (code === 'Space' || code === 'Enter') {
      holding = down;
      if (down) primaryAction();
      return;
    }
    if (!down) return;
    if (code.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < SPOTS.length) handleButton(`spot:${idx}`);
    } else if (code === 'ArrowLeft' || code === 'ArrowRight') {
      const dir = code === 'ArrowRight' ? 1 : -1;
      handleButton(`spot:${(G.spotIdx + dir + SPOTS.length) % SPOTS.length}`);
    } else if (code === 'KeyB') {
      if (G.shopOpen) G.shopOpen = false;
      else handleButton('shop');
    } else if (code === 'KeyP' || code === 'Escape') {
      if (G.screen === 'play') G.paused = !G.paused;
    } else if (code === 'KeyM') {
      handleButton('mute');
    }
  },
});

// ---------- loop ----------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
