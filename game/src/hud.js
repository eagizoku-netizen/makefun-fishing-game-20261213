// hud.js — everything that is not water: the ledger panel (day, coins, goal,
// catch count, today's log, gear), the cast/tension gauges, and the title,
// shop, catch-card, pause and end screens. Buttons register themselves here
// each frame so input.js can hit-test clicks against what was drawn.
import { W, H, PANEL_X, clamp } from './state.js';
import { SPOTS, TIMES, GEAR, GOAL_COINS, DAYS, CASTS_PER_DAY } from './spots.js';
import { SPECIES } from './species.js';
import { drawFish } from './render-fish.js';

export const uiButtons = [];
export function clearButtons() { uiButtons.length = 0; }

const CREAM = '#f6efdd';
const GOLD = '#e8b23a';
const INK = '#0e2f42';

function text(ctx, str, x, y, size, color = CREAM, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(10,38,54,0.92)', stroke = 'rgba(232,178,58,0.55)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawButton(ctx, id, x, y, w, h, label, opts = {}) {
  const { fill = '#1f6f6b', color = '#ffffff', size = 19, disabled = false } = opts;
  ctx.fillStyle = disabled ? 'rgba(90,110,120,0.7)' : fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, color, 'center', true);
  if (!disabled) uiButtons.push({ id, x, y, w, h });
}

function timeName(G) {
  return TIMES[Math.min(3, Math.floor((CASTS_PER_DAY - G.castsLeft) / 2))].name;
}

export function drawLedgerPanel(ctx, G) {
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#0d2c40');
  grad.addColorStop(1, '#123a52');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = GOLD;
  ctx.fillRect(x, 0, 3, H);
  const px = x + 24;
  const pw = W - x - 48;

  text(ctx, 'TIDELEDGER', px, 44, 27, GOLD, 'left', true);
  text(ctx, `Day ${G.day} of ${DAYS}  ·  ${timeName(G)}`, px, 74, 21, CREAM, 'left', true);
  text(ctx, SPOTS[G.spotIdx].name, px, 100, 19, '#a8c8d8');
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const bw = (pw - 18) / 4;
    drawButton(ctx, `spot:${i}`, px + i * (bw + 6), 112, bw, 34, `${i + 1}`, {
      fill: i === G.spotIdx ? '#c9503f' : '#1d4e63', size: 18,
    });
  });
  text(ctx, 'Keys 1–4 change spot between casts', px, 166, 14.5, '#8fb2c2');

  // coins, goal progress, catches
  const coinPulse = 1 + G.coinAnim * 0.25;
  ctx.save();
  ctx.translate(px, 206);
  ctx.scale(coinPulse, coinPulse);
  text(ctx, `◉ ${G.coins} coins`, 0, 0, 30, '#ffd76a', 'left', true);
  ctx.restore();
  text(ctx, `Catches: ${G.catches}`, px + pw, 206, 22, CREAM, 'right', true);
  text(ctx, `Sales ${G.earned} / ${GOAL_COINS} goal`, px, 234, 17, '#cfe2ec');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(px, 244, pw, 15, 7); ctx.fill();
  ctx.fillStyle = G.earned >= GOAL_COINS ? '#7ed491' : GOLD;
  ctx.beginPath();
  ctx.roundRect(px, 244, Math.max(12, pw * clamp(G.earned / GOAL_COINS, 0, 1)), 15, 7);
  ctx.fill();
  // casts left as little hooks
  text(ctx, 'Casts left today', px, 288, 16, '#cfe2ec');
  for (let i = 0; i < CASTS_PER_DAY; i++) {
    ctx.fillStyle = i < G.castsLeft ? '#ffd76a' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(px + 148 + i * 23, 282, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // today's ledger: what the day was worth
  ctx.strokeStyle = 'rgba(232,178,58,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(px, 308); ctx.lineTo(px + pw, 308); ctx.stroke();
  text(ctx, "TODAY'S LEDGER", px, 336, 19, GOLD, 'left', true);
  const rows = G.todayLog.slice(-5);
  if (rows.length === 0) {
    text(ctx, 'No fish yet today. The page waits.', px, 366, 16.5, '#8fb2c2');
  }
  rows.forEach((entry, i) => {
    const y = 366 + i * 30;
    text(ctx, entry.name, px, y, 18.5, CREAM);
    text(ctx, `${entry.kg.toFixed(1)} kg`, px + pw - 86, y, 17, '#a8c8d8', 'right');
    text(ctx, `+${entry.value}`, px + pw, y, 18.5, '#ffd76a', 'right', true);
  });
  const todayTotal = G.todayLog.reduce((sum, e) => sum + e.value, 0);
  const totalY = 366 + Math.max(1, rows.length) * 30 + 6;
  text(ctx, `Today's worth: ${todayTotal} coins`, px, totalY, 19, '#ffe9a3', 'left', true);
  if (G.best) {
    text(ctx, `Best: ${G.best.name} ${G.best.kg.toFixed(1)} kg`, px, totalY + 27, 15.5, '#8fb2c2');
  }

  // gear summary
  const gy = 566;
  ctx.beginPath(); ctx.moveTo(px, gy - 24); ctx.lineTo(px + pw, gy - 24); ctx.stroke();
  text(ctx, `Rod: ${GEAR.rod[G.gear.rod].name}`, px, gy, 16.5, '#cfe2ec');
  text(ctx, `Line: ${GEAR.line[G.gear.line].name}`, px, gy + 24, 16.5, '#cfe2ec');
  text(ctx, `Bait: ${GEAR.bait[G.gear.bait].name}`, px, gy + 48, 16.5, '#cfe2ec');

  drawButton(ctx, 'shop', px, 648, 150, 44, 'Shop (B)', { fill: '#c9503f', size: 19 });
  drawButton(ctx, 'pause', px + 162, 648, 92, 44, G.paused ? 'Resume' : 'Pause', { size: 17 });
  drawButton(ctx, 'mute', px + 266, 648, 82, 44, G.muted ? 'Muted' : 'Sound', { size: 17 });
}

// Big headline over the sky: the current drama, readable at thumbnail size.
export function drawHeadline(ctx, G) {
  let title = '';
  let sub = '';
  let color = '#ffffff';
  if (G.phase === 'reeling' && G.hooked) {
    title = `HOOKED! ${G.hooked.sp.name}`;
    sub = `${G.hooked.kg.toFixed(1)} kg · worth ${G.hooked.value} coins${G.hooked.perfect ? ' · perfect hook!' : ''}`;
    color = '#ffd76a';
  } else if (G.phase === 'bite') {
    title = 'A BITE!';
    sub = 'Strike now — Space or click!';
    color = '#ff9a7a';
  } else if (G.messageT > 0 && G.message) {
    title = G.message;
    color = G.messageKind === 'bad' ? '#ff9a7a' : G.messageKind === 'good' ? '#a8e8b0' : '#ffffff';
  }
  if (!title) return;
  ctx.font = 'bold 40px Georgia, serif';
  const titleW = ctx.measureText(title).width;
  ctx.font = '21px Georgia, serif';
  const subW = sub ? ctx.measureText(sub).width : 0;
  const w = Math.max(titleW, subW) + 44;
  panelBox(ctx, 22, 20, Math.min(w, PANEL_X - 44), sub ? 96 : 68, 'rgba(10,38,54,0.78)', 'rgba(255,255,255,0.25)');
  text(ctx, title, 44, 66, 40, color, 'left', true);
  if (sub) text(ctx, sub, 44, 98, 21, CREAM);
}

// Bottom strip: the prompt for this exact moment plus its gauge.
export function drawBottomBar(ctx, G) {
  const x = 22, y = 606, w = PANEL_X - 44, h = 92;
  panelBox(ctx, x, y, w, h, 'rgba(10,38,54,0.88)');
  const gx = x + 26, gw = w - 52;

  if (G.phase === 'ready') {
    text(ctx, 'SPACE / CLICK to cast — stop the needle far for rarer fish', gx, y + 32, 21, CREAM, 'left', true);
    const zones = [['NEAR', '#5d9153', 0.45], ['MID', '#e8b23a', 0.78], ['FAR', '#c9503f', 1]];
    let zx = gx;
    for (const [label, color, end] of zones) {
      const zw = gw * end - (zx - gx);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(zx, y + 46, zw, 26);
      ctx.globalAlpha = 1;
      text(ctx, label, zx + zw / 2, y + 65, 16, '#ffffff', 'center', true);
      zx = gx + gw * end;
    }
    const nx = gx + gw * G.power;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, y + 40); ctx.lineTo(nx - 9, y + 26); ctx.lineTo(nx + 9, y + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2, y + 40, 4, 38);
  } else if (G.phase === 'waiting') {
    text(ctx, 'Watch the bobber… small dips are nibbles — they lie.', gx, y + 38, 22, CREAM, 'left', true);
    text(ctx, 'Strike only when the red ! bursts up.  (Space / click)', gx, y + 70, 19, '#a8c8d8');
  } else if (G.phase === 'bite') {
    const flash = Math.sin(G.time * 14) > 0;
    text(ctx, 'STRIKE!  SPACE / CLICK — NOW!', gx, y + 56, 34, flash ? '#ffd76a' : '#ff9a7a', 'left', true);
  } else if (G.phase === 'reeling' && G.hooked) {
    const hk = G.hooked;
    const safe = GEAR.rod[G.gear.rod].safeWidth;
    const safeLo = 0.52 - safe / 2, safeHi = 0.52 + safe / 2;
    const label = hk.surge > 0
      ? 'IT RUNS! Ease off — let go until it tires!'
      : 'HOLD Space / mouse to reel · keep tension in the green';
    text(ctx, label, gx, y + 30, 21, hk.surge > 0 ? '#ff9a7a' : CREAM, 'left', true);
    // tension gauge
    const gy = y + 42;
    ctx.fillStyle = '#7a3a34';
    ctx.fillRect(gx, gy, gw, 24);
    ctx.fillStyle = '#c98a3a';
    ctx.fillRect(gx + gw * 0.18, gy, gw * (safeLo - 0.18), 24);
    ctx.fillRect(gx + gw * safeHi, gy, gw * (0.86 - safeHi), 24);
    ctx.fillStyle = '#4caf6d';
    ctx.fillRect(gx + gw * safeLo, gy, gw * safe, 24);
    text(ctx, 'SLACK', gx + gw * 0.09, gy + 17, 13.5, '#ffffff', 'center', true);
    text(ctx, 'SAFE', gx + gw * 0.52, gy + 17, 13.5, '#ffffff', 'center', true);
    text(ctx, 'SNAP!', gx + gw * 0.94, gy + 17, 13.5, '#ffffff', 'center', true);
    const nx = gx + gw * clamp(hk.tension, 0, 1);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, gy - 4); ctx.lineTo(nx - 9, gy - 17); ctx.lineTo(nx + 9, gy - 17);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2.5, gy - 4, 5, 32);
    // distance-to-pier progress
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(gx, y + 74, gw, 10, 5); ctx.fill();
    ctx.fillStyle = '#7ed4e8';
    ctx.beginPath(); ctx.roundRect(gx, y + 74, Math.max(10, gw * hk.progress), 10, 5); ctx.fill();
  } else if (G.phase === 'casting') {
    text(ctx, 'Away she goes…', gx, y + 56, 24, CREAM, 'left', true);
  } else {
    text(ctx, G.message || '…', gx, y + 56, 23, CREAM, 'left', true);
  }
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(8,30,44,0.45)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 56, 54, 640, 612, 'rgba(10,38,54,0.93)');
  text(ctx, 'TIDELEDGER', 92, 140, 72, GOLD, 'left', true);
  text(ctx, 'Seven Days at Lantern Pier', 94, 182, 30, CREAM, 'left', true);
  text(ctx, `The harbour ledger is short ${GOAL_COINS} coins and the rent`, 94, 228, 21, '#cfe2ec');
  text(ctx, `boat comes in ${DAYS} days. Fish it back — ${SPECIES.length} species,`, 94, 256, 21, '#cfe2ec');
  text(ctx, `${SPOTS.length} spots, dawn to night, 8 casts a day.`, 94, 284, 21, '#cfe2ec');

  const steps = [
    ['1  CAST', 'Stop the power needle — far water hides rarer fish.'],
    ['2  READ', 'Nibbles lie. Strike only on the red ! — fast for a bonus.'],
    ['3  REEL', 'Hold to wind, ease off when it runs. Keep tension green.'],
    ['4  TRADE', 'Sell into the ledger, buy better rod, line and bait.'],
  ];
  steps.forEach(([head, body], i) => {
    const y = 338 + i * 52;
    text(ctx, head, 94, y, 21, '#ffd76a', 'left', true);
    text(ctx, body, 94, y + 26, 18.5, CREAM);
  });
  drawButton(ctx, 'start', 94, 556, 300, 62, 'Start fishing  (Space)', { fill: '#c9503f', size: 23 });
  text(ctx, 'Space / mouse · 1–4 spots · B shop · P pause · M mute', 94, 650, 16.5, '#8fb2c2');

  // a hero fish leaping beside the panel
  const hero = SPECIES.find((s) => s.id === 'koi');
  const jump = Math.sin(G.time * 1.4) * 26;
  drawFish(ctx, hero, 1008, 300 + jump, 330, -0.42 + Math.sin(G.time * 1.4 + 0.6) * 0.14, true, G.time * 8);
  text(ctx, 'Amber Koi — dusk at the pier', 1008, 452, 19, 'rgba(255,255,255,0.92)', 'center', true);
}

export function drawShop(ctx, G) {
  ctx.fillStyle = 'rgba(6,24,36,0.62)';
  ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 40, 44, PANEL_X - 80, 632, 'rgba(12,42,58,0.97)');
  text(ctx, 'HARBOUR SHOP', 72, 104, 38, GOLD, 'left', true);
  text(ctx, `◉ ${G.coins} coins`, PANEL_X - 72, 104, 27, '#ffd76a', 'right', true);
  text(ctx, 'Better gear casts farther, holds harder runs, and draws rarer fish.', 72, 136, 18.5, '#cfe2ec');

  const columns = [['rod', 'ROD — cast & control'], ['line', 'LINE — how hard you can pull'], ['bait', 'BAIT — speed & rarity']];
  columns.forEach(([kind, head], col) => {
    const cx = 72 + col * 262;
    text(ctx, head, cx, 182, 16.5, '#a8c8d8', 'left', true);
    GEAR[kind].forEach((item, tier) => {
      const y = 198 + tier * 128;
      const owned = tier <= G.gear[kind];
      const equipped = tier === G.gear[kind];
      const next = tier === G.gear[kind] + 1;
      const afford = G.coins >= item.price;
      panelBox(ctx, cx, y, 244, 114,
        equipped ? 'rgba(31,111,107,0.95)' : 'rgba(20,58,78,0.95)',
        equipped ? GOLD : 'rgba(255,255,255,0.22)');
      text(ctx, item.name, cx + 16, y + 34, 20, CREAM, 'left', true);
      wrapText(ctx, item.blurb, cx + 16, y + 60, 212, 16, '#b9d2de');
      const label = equipped ? 'EQUIPPED' : owned ? 'OWNED' : next ? (afford ? `Buy — ${item.price} coins` : `${item.price} coins`) : `Needs tier ${tier} first`;
      text(ctx, label, cx + 16, y + 100, 17.5, equipped ? '#ffd76a' : next && afford ? '#7ed491' : '#8fb2c2', 'left', true);
      if (next && afford) uiButtons.push({ id: `buy:${kind}`, x: cx, y, w: 244, h: 114 });
    });
  });
  drawButton(ctx, 'close-shop', PANEL_X / 2 - 130, 600, 260, 52, 'Back to the water (B)', { fill: '#c9503f', size: 19 });
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, ly, size, color);
      line = word;
      ly += size + 5;
    } else line = trial;
  }
  if (line) text(ctx, line, x, ly, size, color);
}

export function drawCatchCard(ctx, G) {
  const c = G.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(6,24,36,0.45)';
  ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 122, 108, 640, 452, 'rgba(12,42,58,0.97)');
  text(ctx, c.perfect ? 'PERFECT HOOK! +25%' : 'CAUGHT!', 442, 176, 42, GOLD, 'center', true);
  drawFish(ctx, c.sp, 442, 292, 356, -0.10, false, G.time * 9);
  text(ctx, `${c.sp.name} — ${c.kg.toFixed(1)} kg`, 442, 414, 33, CREAM, 'center', true);
  text(ctx, c.sp.note, 442, 448, 19, '#a8c8d8', 'center');
  text(ctx, `Sold to the harbour buyer:  +${c.value} coins`, 442, 492, 24, '#ffd76a', 'center', true);
  drawButton(ctx, 'continue', 312, 512, 260, 54, G.castsLeft > 0 ? 'Keep fishing (Space)' : 'End the day (Space)', { fill: '#c9503f', size: 19 });
}

export function drawEnd(ctx, G) {
  ctx.fillStyle = 'rgba(8,30,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 290, 96, 700, 528, 'rgba(10,38,54,0.96)');
  text(ctx, G.won ? 'THE LEDGER BALANCES!' : 'THE RENT BOAT CAME…', 640, 190, 46, G.won ? GOLD : '#ff9a7a', 'center', true);
  text(ctx, G.won
    ? 'Seven days, one rod, and the pier is yours to keep.'
    : `Short of the ${GOAL_COINS}-coin goal — the pier keeps its secrets.`, 640, 234, 21, CREAM, 'center');
  const lines = [
    ['Total sales', `${G.earned} coins`],
    ['Fish caught', `${G.catches}`],
    ['Coins in pocket', `${G.coins}`],
    ['Best fish', G.best ? `${G.best.name}, ${G.best.kg.toFixed(1)} kg (+${G.best.value})` : '—'],
    ['Score', `${G.earned + G.catches * 10 + (G.won ? 500 : 0)}`],
  ];
  lines.forEach(([label, value], i) => {
    const y = 306 + i * 46;
    text(ctx, label, 420, y, 22, '#a8c8d8');
    text(ctx, value, 860, y, 22, CREAM, 'right', true);
  });
  drawButton(ctx, 'restart', 490, 546, 300, 58, 'Fish another week (Space)', { fill: '#c9503f', size: 20 });
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,24,36,0.55)';
  ctx.fillRect(0, 0, PANEL_X, H);
  panelBox(ctx, 262, 268, 360, 170, 'rgba(12,42,58,0.97)');
  text(ctx, 'PAUSED', 442, 344, 42, GOLD, 'center', true);
  text(ctx, 'The fish wait. Press P to resume.', 442, 388, 19, CREAM, 'center');
}
