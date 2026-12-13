// render-water.js — the living scene: sky and water by time of day, each spot's
// scenery, the angler and rod, the line, bobber, hooked fish, splashes and ripples.
import { W, H, PANEL_X, WATER_Y, DECK_Y, clamp, lerp, makeRand } from './state.js';
import { SPOTS, TIMES } from './spots.js';
import { drawFish } from './render-fish.js';
import { speciesById } from './species.js';

const decor = makeRand(20261213);
const STARS = Array.from({ length: 90 }, () => ({ x: decor(), y: decor() * 0.42, r: 0.7 + decor() * 1.6, tw: decor() * 6.28 }));
const CLOUDS = Array.from({ length: 6 }, () => ({ x: decor(), y: 0.05 + decor() * 0.20, s: 0.7 + decor() * 0.9, v: 0.002 + decor() * 0.004 }));
const SHADOW_FISH = Array.from({ length: 5 }, (_, i) => ({ seed: decor() * 100, y: 470 + i * 42 + decor() * 18, len: 52 + decor() * 60, sp: ['perch', 'mackerel', 'minnow', 'snapper', 'carp'][i] }));
const BUBBLES = Array.from({ length: 26 }, () => ({ x: decor(), y: decor(), r: 1 + decor() * 3, v: 0.01 + decor() * 0.03 }));

export function rodTip(G) {
  const bend = G.phase === 'reeling' && G.hooked ? G.hooked.tension * 46 : G.phase === 'ready' ? G.power * 16 : 8;
  return { x: 352 - bend * 0.35, y: 272 + bend };
}
const HANDS = { x: 248, y: 388 };

// Where the hooked fish is right now: deep and far at first, leaping at the
// surface as the reel progress passes halfway.
export function hookedFishPos(G) {
  const hk = G.hooked;
  const p = hk.progress;
  const x = lerp(G.bobberX, 448, Math.pow(p, 0.8));
  const cycle = (G.time * 0.55 + hk.jumpSeed) % 1;
  const jumping = p > 0.42 && cycle < 0.38;
  let y, angle;
  if (jumping) {
    const jt = cycle / 0.38;
    y = WATER_Y - Math.sin(jt * Math.PI) * 118 - 6;
    angle = lerp(-0.85, 0.75, jt);
  } else {
    const depth = lerp(215, 26, p);
    y = WATER_Y + depth + Math.sin(G.time * 2.6 + hk.jumpSeed * 9) * 9;
    angle = Math.sin(G.time * 3.1 + hk.jumpSeed * 7) * 0.16 - 0.08;
  }
  return { x, y, angle, jumping };
}

export function drawScene(ctx, G, full = false) {
  const width = full ? W : PANEL_X;
  const t = G.time;
  const time = TIMES[currentTimeIdx(G)];
  const spot = SPOTS[G.spotIdx];

  drawSky(ctx, width, time, t);
  drawHills(ctx, width, time, spot);
  drawWater(ctx, G, width, time, t, spot);
  drawUnderwaterLife(ctx, G, width, t, spot, time);
  drawPier(ctx, G, time, t, spot);
  drawAnglerAndRod(ctx, G, t);
  drawLineAndTackle(ctx, G, t);
  drawParticles(ctx, G);
}

function currentTimeIdx(G) {
  return Math.min(3, Math.floor((8 - G.castsLeft) / 2));
}

function drawSky(ctx, width, time, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, time.skyTop);
  g.addColorStop(1, time.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, WATER_Y);

  if (time.id === 'night' || time.id === 'dusk') {
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) {
      ctx.globalAlpha = (time.id === 'night' ? 0.9 : 0.35) * (0.55 + 0.45 * Math.sin(t * 1.7 + s.tw));
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // sun or moon with a soft halo
  const sx = time.sunX * width, sy = time.sunY * H;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  halo.addColorStop(0, time.id === 'night' ? 'rgba(220,232,255,0.5)' : 'rgba(255,214,140,0.65)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = time.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, time.id === 'night' ? 30 : 38, 0, Math.PI * 2);
  ctx.fill();
  if (time.id === 'night') {
    ctx.fillStyle = 'rgba(160,175,200,0.5)';
    for (const [dx, dy, r] of [[-9, -6, 6], [10, 8, 4.5], [4, -13, 3.5]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // drifting clouds: clusters of soft puffs, tinted by the hour
  const cloudFill = time.id === 'night' ? 'rgba(38,58,86,0.8)'
    : time.id === 'dusk' ? 'rgba(252,196,168,0.72)' : 'rgba(255,255,255,0.8)';
  ctx.fillStyle = cloudFill;
  for (const c of CLOUDS) {
    const cx = (((c.x + t * c.v) % 1.25) - 0.12) * width;
    const cy = c.y * H;
    const puffs = [[0, 0, 30], [-30, 6, 21], [30, 7, 23], [-12, -11, 22], [16, -9, 19], [52, 11, 15], [-54, 11, 15]];
    ctx.beginPath();
    for (const [dx, dy, r] of puffs) {
      ctx.moveTo(cx + (dx + r) * c.s, cy + dy * c.s);
      ctx.arc(cx + dx * c.s, cy + dy * c.s, r * c.s, 0, Math.PI * 2);
    }
    ctx.fill();
    // flat-ish shaded base so the cloud sits in the sky
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 13 * c.s, 58 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // gulls by day
  if (time.id === 'dawn' || time.id === 'midday') {
    ctx.strokeStyle = 'rgba(30,55,70,0.65)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const gx = ((t * 14 + i * 260) % (width + 160)) - 80;
      const gy = 78 + i * 34 + Math.sin(t * 1.3 + i * 2) * 7;
      const flap = Math.sin(t * 6 + i * 2.1) * 6;
      ctx.beginPath();
      ctx.moveTo(gx - 13, gy + flap);
      ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, width, time, spot) {
  ctx.fillStyle = time.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.006 + 1.7) * 30 - Math.sin(x * 0.017) * 10);
  }
  ctx.lineTo(width, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, WATER_Y - 16 - Math.sin(x * 0.009 + 4.2) * 17);
  }
  ctx.lineTo(width, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // a small lighthouse on the far point, lamp lit when the lanterns are
  if (spot.scenery === 'pier' || spot.scenery === 'deep') {
    const lx = width - 92, ly = WATER_Y - 58;
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(lx - 9, ly, 18, 58);
    ctx.fillStyle = '#c9503f';
    ctx.fillRect(lx - 9, ly + 14, 18, 10);
    ctx.fillRect(lx - 9, ly + 36, 18, 10);
    ctx.fillStyle = '#33424f';
    ctx.fillRect(lx - 7, ly - 12, 14, 12);
    if (time.glow > 0.2) {
      const beam = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 66);
      beam.addColorStop(0, 'rgba(255,226,150,0.9)');
      beam.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(lx - 70, ly - 76, 140, 140);
    }
    ctx.fillStyle = time.glow > 0.2 ? '#ffe29a' : '#9fb4c0';
    ctx.beginPath(); ctx.arc(lx, ly - 6, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, G, width, time, t, spot) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, time.waterTop);
  g.addColorStop(1, time.waterBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, width, H - WATER_Y);

  // sun / moon glitter path
  const sx = time.sunX * width;
  ctx.fillStyle = time.id === 'night' ? 'rgba(220,234,255,0.20)' : 'rgba(255,220,150,0.28)';
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 14.5;
    const wob = Math.sin(t * 2.2 + i * 1.7) * (10 + i * 1.6);
    const w = 26 + i * 4.4 + Math.sin(t * 3 + i) * 12;
    ctx.globalAlpha = 0.5 - i * 0.014;
    ctx.beginPath();
    ctx.ellipse(sx + wob, y, Math.max(8, w / 2), 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // layered wave strokes
  for (let layer = 0; layer < 4; layer++) {
    const baseY = WATER_Y + 16 + layer * 62;
    ctx.strokeStyle = `rgba(255,255,255,${0.20 - layer * 0.035})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 14) {
      const y = baseY + Math.sin(x * 0.022 + t * (1.1 + layer * 0.35) + layer * 2) * 3.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // bright waterline
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, WATER_Y - 1.5, width, 3);

  if (spot.scenery === 'marsh') drawReeds(ctx, width, t);
  if (spot.scenery === 'coral') drawCoral(ctx, width, t);
  if (spot.scenery === 'deep') drawKelp(ctx, width, t);
}

function drawReeds(ctx, width, t) {
  for (const baseX of [width - 150, width - 96, width - 44]) {
    for (let i = 0; i < 7; i++) {
      const x = baseX + (i - 3) * 9;
      const sway = Math.sin(t * 1.2 + i * 1.3 + baseX) * 7;
      const topY = WATER_Y - 66 - (i % 3) * 22;
      ctx.strokeStyle = i % 2 ? '#4a7a4a' : '#5d9153';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, (WATER_Y + topY) / 2, x + sway, topY);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(x + sway, topY - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // lily pads
  for (const [x, y, r] of [[width - 240, WATER_Y + 34, 26], [width - 180, WATER_Y + 66, 19], [width - 300, WATER_Y + 74, 15]]) {
    ctx.fillStyle = '#3f7d4e';
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(t * 1.4 + x) * 2, r, r * 0.34, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath(); ctx.arc(width - 238, WATER_Y + 26 + Math.sin(t * 1.4) * 2, 6, 0, Math.PI * 2); ctx.fill();
}

function drawCoral(ctx, width, t) {
  const corals = [[width - 120, '#e87a8a'], [width - 210, '#f2a65a'], [width - 60, '#c95f9e'], [470, '#e87a8a']];
  for (const [baseX, color] of corals) {
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let b = 0; b < 5; b++) {
      const lean = (b - 2) * 16 + Math.sin(t + b) * 2;
      ctx.lineWidth = 9 - Math.abs(b - 2) * 1.6;
      ctx.beginPath();
      ctx.moveTo(baseX, H - 6);
      ctx.quadraticCurveTo(baseX + lean * 0.4, H - 62, baseX + lean, H - 104 - (2 - Math.abs(b - 2)) * 20);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
  // sandy floor
  ctx.fillStyle = 'rgba(240,220,170,0.35)';
  ctx.beginPath();
  ctx.ellipse(width / 2, H + 26, width * 0.62, 52, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawKelp(ctx, width, t) {
  for (const baseX of [width - 70, width - 140, 430]) {
    for (let i = 0; i < 4; i++) {
      const x = baseX + (i - 1.5) * 15;
      ctx.strokeStyle = 'rgba(46,110,84,0.8)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, H);
      for (let y = H; y > WATER_Y + 90; y -= 34) {
        ctx.lineTo(x + Math.sin(t * 0.9 + y * 0.02 + i * 2) * 13, y - 34);
      }
      ctx.stroke();
    }
  }
}

function drawUnderwaterLife(ctx, G, width, t, spot, time) {
  // ambient fish drifting under the surface, tinted by the water
  for (const f of SHADOW_FISH) {
    const span = width + 220;
    const x = ((f.seed * 37 + t * (11 + (f.seed % 7))) % span) - 110;
    const flip = Math.floor((f.seed * 37 + t * (11 + (f.seed % 7))) / span) % 2 === 1;
    const y = f.y + Math.sin(t * 1.1 + f.seed) * 8;
    drawFish(ctx, speciesById(f.sp), flip ? width - x : x, y, f.len, 0, flip, t * 5 + f.seed, 0.30);
  }
  // rising bubbles
  ctx.strokeStyle = 'rgba(230,248,255,0.5)';
  ctx.lineWidth = 1.4;
  for (const b of BUBBLES) {
    const y = H - (((b.y + t * b.v) % 1) * (H - WATER_Y - 24)) - 8;
    ctx.beginPath();
    ctx.arc(b.x * width, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // god rays at midday in the shallows
  if (time.id === 'midday' && spot.scenery === 'coral') {
    ctx.fillStyle = 'rgba(255,255,220,0.10)';
    for (let i = 0; i < 4; i++) {
      const x = 380 + i * 130 + Math.sin(t * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 44, WATER_Y);
      ctx.lineTo(x + 130, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPier(ctx, G, time, t, spot) {
  // posts down into the water
  ctx.fillStyle = '#5a4230';
  for (const x of [36, 150, 264, 356]) ctx.fillRect(x, DECK_Y - 6, 17, H - DECK_Y - 30);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const x of [36, 150, 264, 356]) ctx.fillRect(x - 4, WATER_Y + 66, 25, 4);
  // deck planks
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(0, DECK_Y, 392, 17);
  ctx.fillStyle = '#75543a';
  ctx.fillRect(0, DECK_Y + 17, 392, 8);
  ctx.strokeStyle = 'rgba(60,40,24,0.55)';
  ctx.lineWidth = 2;
  for (let x = 26; x < 392; x += 33) {
    ctx.beginPath(); ctx.moveTo(x, DECK_Y); ctx.lineTo(x, DECK_Y + 17); ctx.stroke();
  }
  // crate and bucket of the day's catch
  ctx.fillStyle = '#a67c52';
  ctx.fillRect(52, DECK_Y - 40, 52, 40);
  ctx.strokeStyle = '#7c5a38';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, DECK_Y - 40, 52, 40);
  ctx.beginPath();
  ctx.moveTo(52, DECK_Y - 40); ctx.lineTo(104, DECK_Y);
  ctx.moveTo(104, DECK_Y - 40); ctx.lineTo(52, DECK_Y);
  ctx.stroke();
  ctx.fillStyle = '#3f6d7e';
  ctx.beginPath();
  ctx.moveTo(126, DECK_Y - 34); ctx.lineTo(168, DECK_Y - 34);
  ctx.lineTo(162, DECK_Y); ctx.lineTo(132, DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dff2f7';
  ctx.beginPath(); ctx.ellipse(147, DECK_Y - 34, 21, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (G.catches > 0) {
    drawFish(ctx, speciesById('perch'), 147, DECK_Y - 40, 44, -0.5, false, t * 7);
  }
  // lantern posts with warm glow after midday
  for (const x of [92, 330]) {
    ctx.fillStyle = '#4a3828';
    ctx.fillRect(x - 3, DECK_Y - 118, 6, 118);
    ctx.fillRect(x - 3, DECK_Y - 124, 30, 6);
    const lx = x + 24, ly = DECK_Y - 104;
    if (time.glow > 0.05) {
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 74);
      glow.addColorStop(0, `rgba(255,196,96,${0.75 * time.glow})`);
      glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 78, ly - 78, 156, 156);
    }
    ctx.fillStyle = '#33424f';
    ctx.fillRect(lx - 8, ly - 13, 16, 4);
    ctx.fillStyle = time.glow > 0.05 ? '#ffd98a' : '#cfdde4';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#33424f';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the lantern's light shimmering down the water below the pier
    if (time.glow > 0.05) {
      ctx.fillStyle = `rgba(255,196,96,${0.20 * time.glow})`;
      for (let i = 0; i < 9; i++) {
        const ry = WATER_Y + 26 + i * 30;
        const wob = Math.sin(t * 2.6 + i * 1.9 + x) * (5 + i * 1.7);
        ctx.beginPath();
        ctx.ellipse(lx + wob, ry, 13 + i * 2.6, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // fireflies drifting over the water at dusk and night
  if (time.glow > 0.3) {
    for (let i = 0; i < 14; i++) {
      const fx = 420 + ((i * 173 + Math.sin(t * 0.35 + i * 2.4) * 60) % 430);
      const fy = WATER_Y - 26 - ((i * 47) % 90) + Math.sin(t * 1.3 + i * 1.7) * 9;
      const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.8 + i * 2.9));
      ctx.globalAlpha = blink * time.glow;
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (spot.scenery === 'marsh') {
    ctx.fillStyle = 'rgba(90,130,80,0.9)';
    for (let i = 0; i < 9; i++) {
      const x = 392 + i * 7;
      ctx.beginPath();
      ctx.ellipse(x, DECK_Y + 26 + (i % 3) * 8, 16, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawAnglerAndRod(ctx, G, t) {
  const bob = Math.sin(t * 1.6) * 1.6;
  const x = 208, deck = DECK_Y;
  const lean = G.phase === 'reeling' && G.hooked ? -G.hooked.tension * 7 : G.phase === 'casting' ? Math.sin(G.castT * Math.PI) * 9 : 0;
  ctx.save();
  ctx.translate(lean, bob * 0.4);
  // boots and legs
  ctx.fillStyle = '#37424e';
  ctx.fillRect(x - 17, deck - 52, 13, 52);
  ctx.fillRect(x + 6, deck - 52, 13, 52);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x - 20, deck - 10, 20, 10);
  ctx.fillRect(x + 4, deck - 10, 21, 10);
  // teal coat
  ctx.fillStyle = '#1f6f6b';
  ctx.beginPath();
  ctx.moveTo(x - 24, deck - 46);
  ctx.quadraticCurveTo(x - 27, deck - 104, x - 13, deck - 122);
  ctx.lineTo(x + 17, deck - 122);
  ctx.quadraticCurveTo(x + 27, deck - 100, x + 23, deck - 46);
  ctx.quadraticCurveTo(x, deck - 38, x - 24, deck - 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#185652';
  ctx.fillRect(x - 2, deck - 120, 4, 72);
  // orange scarf
  ctx.fillStyle = '#e8763a';
  ctx.beginPath();
  ctx.ellipse(x + 2, deck - 124, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 12, deck - 120);
  ctx.quadraticCurveTo(x - 26 + Math.sin(t * 2.4) * 4, deck - 92, x - 18, deck - 74);
  ctx.lineTo(x - 6, deck - 80);
  ctx.quadraticCurveTo(x - 10, deck - 100, x - 4, deck - 118);
  ctx.closePath();
  ctx.fill();
  // head and sou'wester hat
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(x + 3, deck - 142, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b23a';
  ctx.beginPath(); ctx.ellipse(x + 2, deck - 152, 27, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2, deck - 152, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath(); ctx.arc(x + 11, deck - 142, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x + 10, deck - 134, 5, 0.3, 2.0); ctx.stroke();
  // arms reaching to the rod handle
  ctx.strokeStyle = '#1f6f6b';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 14, deck - 108); ctx.lineTo(HANDS.x - lean, HANDS.y - bob * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, deck - 92); ctx.lineTo(HANDS.x - 16 - lean, HANDS.y + 14 - bob * 0.4); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(HANDS.x - lean, HANDS.y - bob * 0.4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'butt';
  ctx.restore();

  // rod: handle at the hands, tip flexing with load
  const tip = rodTip(G);
  ctx.strokeStyle = '#6b4a2e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(HANDS.x - 34, HANDS.y + 22);
  ctx.quadraticCurveTo((HANDS.x + tip.x) / 2, (HANDS.y + tip.y) / 2 - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6544';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(HANDS.x - 34, HANDS.y + 22);
  ctx.quadraticCurveTo((HANDS.x + tip.x) / 2, (HANDS.y + tip.y) / 2 - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // reel
  ctx.fillStyle = '#c9503f';
  ctx.beginPath(); ctx.arc(HANDS.x - 8, HANDS.y + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(HANDS.x - 8, HANDS.y + 16, 3.6, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndTackle(ctx, G, t) {
  const tip = rodTip(G);
  ctx.strokeStyle = 'rgba(240,248,252,0.92)';
  ctx.lineWidth = 1.8;

  if (G.phase === 'casting') {
    const p = G.castT;
    const bx = lerp(tip.x, G.bobberX, p);
    const by = lerp(tip.y, WATER_Y, p) - Math.sin(p * Math.PI) * 120;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 30, bx, by);
    ctx.stroke();
    drawBobber(ctx, bx, by, 0);
    return;
  }

  if (G.phase === 'waiting' || G.phase === 'bite') {
    const dip = G.phase === 'bite' ? 13 : G.nibbleT > 0 ? 6 * Math.sin(G.nibbleT * 22) : Math.sin(t * 2.2) * 2.4;
    const by = WATER_Y + dip;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobberX) / 2, Math.max(tip.y, by) + 46, G.bobberX, by);
    ctx.stroke();
    // ripples around the bobber, stronger on a nibble, violent on the bite
    const ripple = G.phase === 'bite' ? 1 : G.nibbleT > 0 ? 0.7 : 0.35;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * ripple})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 12 + ((t * 26 + i * 15) % 44);
      ctx.globalAlpha = ripple * (1 - r / 58);
      ctx.beginPath();
      ctx.ellipse(G.bobberX, WATER_Y + 4, r, r * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawBobber(ctx, G.bobberX, by, dip);
    if (G.phase === 'bite') {
      // the unmistakable bite mark
      const pop = 1 + Math.sin(t * 16) * 0.08;
      ctx.save();
      ctx.translate(G.bobberX, WATER_Y - 62);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#e8452c';
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
    return;
  }

  if (G.phase === 'reeling' && G.hooked) {
    const pos = hookedFishPos(G);
    const len = clamp(96 + G.hooked.kg * 26, 110, 235);
    const mouthX = pos.x - Math.cos(pos.angle) * len * 0.5;
    const mouthY = pos.y - Math.sin(pos.angle) * len * 0.5;
    // taut line, humming under tension
    const hum = Math.sin(t * 40) * G.hooked.tension * 1.6;
    ctx.strokeStyle = G.hooked.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,252,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + 12 + hum, mouthX, mouthY);
    ctx.stroke();
    if (pos.jumping) {
      // splash crown where it left the water
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(pos.x + Math.cos(a) * 16, WATER_Y + 2);
        ctx.lineTo(pos.x + Math.cos(a) * (34 + (i % 3) * 9), WATER_Y + 2 + Math.sin(a) * 30);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(pos.x, WATER_Y + 4, 52, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, G.hooked.sp, pos.x, pos.y, len, pos.angle, true, t * 11);
    return;
  }

  // ready / caught / message: line hangs slack to the water beside the pier
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(tip.x + 26, tip.y + 90, tip.x + 44, WATER_Y + 8 + Math.sin(t * 2) * 2);
  ctx.stroke();
  drawBobber(ctx, tip.x + 44, WATER_Y + 8 + Math.sin(t * 2) * 2, 0);
}

function drawBobber(ctx, x, y, dip) {
  ctx.fillStyle = '#e8452c';
  ctx.beginPath(); ctx.arc(x, y - 3, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath(); ctx.arc(x, y - 3, 8.5, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#33424f';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y - 3, 8.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#33424f';
  ctx.fillRect(x - 1.4, y - 20 - Math.max(0, dip) * 0.2, 2.8, 9);
}

function drawParticles(ctx, G) {
  for (const r of G.rings) {
    ctx.strokeStyle = `rgba(255,255,255,${0.6 * (r.life / r.maxLife)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.font = `bold ${f.size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,35,48,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
