// All canvas drawing: sky, stars, moon, rings with gaps, the light channel
// when aligned, the pearl, dusk darkening, the breathing circle and end card.
import { CONFIG } from './config.js';
import { PHASE, easeInOut } from './world.js';

// Build a seeded star field once per scene.
function makeStars(rand) {
  const stars = [];
  for (let i = 0; i < 180; i++) {
    stars.push({
      x: rand() * 1.4 - 0.2,
      y: rand() * 1.2 - 0.1,
      r: 0.4 + rand() * 1.3,
      tw: rand() * 6.28,
    });
  }
  return stars;
}

function rad(deg) {
  return (deg * Math.PI) / 180;
}

// Draw a single ring band with its notch gap at the ring's current angle.
function drawRing(ctx, cx, cy, radius, width, gapDeg, angleDeg, color, alpha) {
  const gap = rad(gapDeg);
  const start = rad(angleDeg);
  const ringStart = start + gap / 2;
  const ringSweep = Math.PI * 2 - gap;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, ringStart, ringStart + ringSweep);
  ctx.stroke();
  ctx.restore();
}

// The light channel: a faint vertical beam when all settled rings line up.
function drawChannel(ctx, cx, topY, bottomY, lit) {
  ctx.save();
  if (lit) {
    const grad = ctx.createLinearGradient(0, topY, 0, bottomY);
    grad.addColorStop(0, 'rgba(220, 230, 255, 0.28)');
    grad.addColorStop(1, 'rgba(240, 245, 255, 0.10)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 6, topY, 12, bottomY - topY);
  } else {
    ctx.strokeStyle = 'rgba(200, 215, 255, 0.05)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, bottomY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// The main render: given the world, its dt-based breathing progress, and the
// posed shot state, draw one frame. `shot` is null for live play.
export function render(ctx, w, h, world, dt, shot) {
  const cx = w / 2;
  const cy = h / 2;
  const dusk = world.dusk;

  // Brightness scales the whole scene down as dusk rises toward 1.
  const bright = 1 - 0.82 * dusk;

  // Deep-indigo night sky.
  const skyR = Math.round(CONFIG.base.r * bright);
  const skyG = Math.round(CONFIG.base.g * bright);
  const skyB = Math.round(CONFIG.base.b * bright);
  ctx.fillStyle = `rgb(${skyR}, ${skyG}, ${skyB})`;
  ctx.fillRect(0, 0, w, h);

  // Faint stars with a very gentle twinkle: each star's alpha eases up and
  // down on a slow sine (period of several seconds, small amplitude).
  const stars = world.stars || [];
  const now = shot && shot.frozenT != null ? shot.frozenT : performance.now() / 1000;
  for (const s of stars) {
    const a = (0.16 + 0.06 * Math.sin(now / 2.5 + s.tw)) * bright;
    ctx.fillStyle = `rgba(235, 240, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx + s.x * w, cy + s.y * h, s.r, 0, 6.283);
    ctx.fill();
  }

  // The soft moon, upper right.
  const mx = cx + w * 0.3;
  const my = cy - h * 0.32;
  const moonR = Math.min(w, h) * 0.09;
  ctx.save();
  ctx.globalAlpha = 0.9 * bright;
  const mg = ctx.createRadialGradient(mx, my, moonR * 0.2, mx, my, moonR * 3);
  mg.addColorStop(0, 'rgba(245, 248, 255, 0.95)');
  mg.addColorStop(0.4, 'rgba(220, 230, 250, 0.25)');
  mg.addColorStop(1, 'rgba(200, 215, 245, 0.0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, moonR * 3, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = `rgba(250, 252, 255, ${(0.9 * bright).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(mx, my, moonR, 0, 6.283);
  ctx.fill();
  ctx.restore();

  // Rings, outer to inner. Settled rings glow softly.
  const topY = cy - CONFIG.radii[CONFIG.radii.length - 1] - CONFIG.bandWidth;
  const bottomY = cy + CONFIG.radii[0] + CONFIG.bandWidth;
  for (let i = 0; i < world.rings.length; i++) {
    const ring = world.rings[i];
    const r = CONFIG.radii[i];
    const angle = CONFIG.topAngle + ring.shown * CONFIG.notchStep;
    const settled = ring.settled;
    const col = settled
      ? `rgba(225, 232, 255, ${(0.9 * bright).toFixed(3)})`
      : `rgba(170, 185, 225, ${(0.55 * bright).toFixed(3)})`;
    if (settled) {
      ctx.save();
      ctx.globalAlpha = 0.5 * bright;
      ctx.lineWidth = CONFIG.bandWidth + 8;
      ctx.strokeStyle = `rgba(210, 220, 255, ${(0.5 * bright).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 6.283);
      ctx.stroke();
      ctx.restore();
    }
    drawRing(ctx, cx, cy, r, CONFIG.bandWidth, CONFIG.gapDeg, angle, col, 1);
    // Highlight the selected ring's notch end.
    if (ring.selected && !settled) {
      const ga = rad(angle);
      ctx.save();
      ctx.fillStyle = `rgba(235, 240, 255, ${(0.85 * bright).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ga) * r, cy + Math.sin(ga) * r, 3.2, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
  }

  // The light channel: fully lit once every ring is settled.
  const allSettled = world.settledCount >= world.rings.length;
  drawChannel(ctx, cx, topY, bottomY, allSettled);

  // The small glowing pearl at the centre.
  ctx.save();
  const pg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14);
  pg.addColorStop(0, `rgba(255, 250, 240, ${(0.95 * bright).toFixed(3)})`);
  pg.addColorStop(1, `rgba(255, 240, 215, ${(0.25 * bright).toFixed(3)})`);
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, 6.283);
  ctx.fill();
  ctx.restore();

  // During play, one soft hint line near the bottom. Its alpha fades away as
  // dusk rises, so it is gone by the dim end of the session.
  if (world.phase === PHASE.PLAYING) {
    const hintAlpha = Math.max(0, 0.8 * (1 - world.dusk / 0.8));
    if (hintAlpha > 0.01) {
      const hintY = h - Math.max(34, h * 0.09);
      const fs = Math.max(13, Math.min(18, h * 0.022));
      ctx.save();
      ctx.globalAlpha = hintAlpha;
      ctx.fillStyle = 'rgba(205, 218, 245, 0.9)';
      ctx.font = `300 ${fs}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('click a ring, then turn it slowly — arrow keys or drag', cx, hintY);
      ctx.restore();
    }
  }

  // Breathing cue / end card, when the session has closed.
  if (world.phase === PHASE.BREATHING) {
    drawBreathing(ctx, cx, cy, h, world, dt, shot);
  } else if (world.phase === PHASE.ENDED) {
    drawEndCard(ctx, cx, cy, h, world, bright);
  }
}

// A soft breathing circle that slowly swells and recedes, with the words
// "breathe in" and "breathe out". The circle breathes over the session's
// slow breath duration, held in a world-local clock.
function drawBreathing(ctx, cx, cy, h, world, dt, shot) {
  const total = CONFIG.breathCount * 2; // in + out segments
  if (world.breathClock == null) world.breathClock = 0;
  if (dt && !shot) world.breathClock += dt;
  const t = world.breathClock;
  const segMs = CONFIG.breathMs; // ms per in-or-out half breath
  const seg = Math.floor(t / segMs);
  const local = (t - seg * segMs) / segMs;
  const inhale = seg % 2 === 0; // even segments breathe in, odd breathe out
  const e = easeInOut(local);

  // Swell from a small circle to a large one over each half breath.
  const rMax = Math.min(cx, cy) * 0.62;
  const r = rMax * (inhale ? 0.3 + 0.7 * e : 0.3 + 0.7 * (1 - e));

  ctx.save();
  ctx.globalAlpha = 0.9;
  const cg = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  cg.addColorStop(0, 'rgba(220, 230, 255, 0.35)');
  cg.addColorStop(1, 'rgba(200, 215, 245, 0.05)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 6.283);
  ctx.fill();
  ctx.restore();

  // The words.
  const word = inhale ? 'breathe in' : 'breathe out';
  const fs = Math.max(18, Math.min(26, h * 0.03));
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = 'rgba(235, 240, 255, 0.9)';
  ctx.font = `300 ${fs}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, cx, cy);
  ctx.restore();
}

// The quiet end card: "Good night." and a "drift again" restart button.
function drawEndCard(ctx, cx, cy, h, world, bright) {
  const fs = Math.max(26, Math.min(46, h * 0.05));
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = `rgba(240, 244, 255, ${(0.95 * bright).toFixed(3)})`;
  ctx.font = `300 ${fs}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Good night.', cx, cy - 20);
  ctx.font = `300 ${Math.round(fs * 0.45)}px Georgia, serif`;
  ctx.fillStyle = `rgba(200, 212, 240, ${(0.8 * bright).toFixed(3)})`;
  ctx.fillText('drift again', cx, cy + 32);
  ctx.restore();
}