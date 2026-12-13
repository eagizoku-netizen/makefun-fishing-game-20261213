// render-fish.js — draws each species from its own colours, pattern and body depth,
// so a koi, an eel and a moonfish never look like recolours of one another.

// Draw a fish centred at (x, y), `len` px nose-to-tail, rotated by `angle`.
// flip=true mirrors it (head pointing left). wiggle animates the tail beat.
export function drawFish(ctx, sp, x, y, len, angle = 0, flip = false, wiggle = 0, alpha = 1) {
  const c = sp.colors;
  const h = len * sp.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const beat = Math.sin(wiggle) * len * 0.045;

  // tail fin (forked), beating side to side
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.47, -h * 0.42 + beat, -len * 0.52, -h * 0.50 + beat);
  ctx.quadraticCurveTo(-len * 0.43, beat * 0.6, -len * 0.52, h * 0.50 + beat);
  ctx.quadraticCurveTo(-len * 0.47, h * 0.42 + beat, -len * 0.34, 0);
  ctx.closePath();
  ctx.fill();

  // dorsal fin, low and swept back
  ctx.globalAlpha = alpha * 0.92;
  ctx.beginPath();
  ctx.moveTo(-len * 0.20, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.66, len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.32, -len * 0.20, -h * 0.40);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;

  // body: a tapered almond, nose at +len/2
  const bodyPath = new Path2D();
  bodyPath.moveTo(len * 0.5, 0);
  bodyPath.bezierCurveTo(len * 0.28, -h * 0.52, -len * 0.10, -h * 0.50, -len * 0.38, -h * 0.10);
  bodyPath.quadraticCurveTo(-len * 0.42, 0, -len * 0.38, h * 0.10);
  bodyPath.bezierCurveTo(-len * 0.10, h * 0.50, len * 0.28, h * 0.52, len * 0.5, 0);
  bodyPath.closePath();

  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, c.body);
  grad.addColorStop(0.62, c.body);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.fill(bodyPath);

  // pattern, clipped to the body
  ctx.save();
  ctx.clip(bodyPath);
  drawPattern(ctx, sp, len, h, wiggle);
  // soft top light
  const sheen = ctx.createLinearGradient(0, -h / 2, 0, h * 0.1);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len / 2, -h / 2, len, h * 0.6);
  ctx.restore();

  // pectoral fin
  ctx.fillStyle = c.fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.14);
  ctx.quadraticCurveTo(len * 0.02, h * 0.52 + beat * 0.4, -len * 0.08, h * 0.40);
  ctx.quadraticCurveTo(len * 0.04, h * 0.16, len * 0.16, h * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;

  // gill curve
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();

  // eye and mouth
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.12, Math.max(2.4, len * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.375, -h * 0.16, Math.max(1, len * 0.012), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.06, len * 0.045, 0.4, 2.2);
  ctx.stroke();

  ctx.restore();
}

function drawPattern(ctx, sp, len, h, wiggle) {
  const c = sp.colors;
  ctx.fillStyle = c.accent;
  ctx.strokeStyle = c.accent;
  if (sp.pattern === 'stripes') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.22 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55);
      ctx.quadraticCurveTo(x - len * 0.05, 0, x, h * 0.55);
      ctx.lineTo(x - len * 0.055, h * 0.55);
      ctx.quadraticCurveTo(x - len * 0.10, 0, x - len * 0.055, -h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.pattern === 'bands') {
    ctx.globalAlpha *= 0.8;
    for (let i = 0; i < 3; i++) {
      const x = len * (0.18 - i * 0.22);
      ctx.beginPath();
      ctx.ellipse(x, (i % 2 ? -1 : 1) * h * 0.10, len * 0.085, h * 0.42, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha *= 0.75;
    const spots = [[0.18, -0.18], [0.02, 0.08], [-0.12, -0.22], [-0.24, 0.05], [0.10, 0.24], [-0.05, -0.05], [0.28, 0.10], [-0.30, -0.15]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(len * sx, h * sy, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = Math.max(1.2, len * 0.01);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = len * (0.30 - col * 0.10) + (row % 2) * len * 0.05;
        const y = h * (-0.30 + row * 0.20);
        ctx.beginPath();
        ctx.arc(x, y, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'glow') {
    const pulse = 0.65 + 0.35 * Math.sin(wiggle * 0.7);
    for (let i = 0; i < 7; i++) {
      const x = len * (0.34 - i * 0.11);
      const r = len * 0.030 * pulse;
      const g = ctx.createRadialGradient(x, 0, 0, x, 0, r * 3.2);
      g.addColorStop(0, c.accent);
      g.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, 0, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
