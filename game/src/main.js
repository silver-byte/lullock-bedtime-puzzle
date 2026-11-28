// Boot: build world (or posed world in shot mode), wire input, run the
// requestAnimationFrame loop that eases rotations, advances dusk, updates
// audio and renders.
import { CONFIG } from './config.js';
import { createWorld, PHASE, advancePhase, stepBreath, easeInOut } from './world.js';
import { scramble } from './random.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { setupInput } from './input.js';
import { parseQuery, poseShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

// Deterministic star field from the seed so shots look stable.
const audio = createAudio();
const query = parseQuery();

// Build the world: posed for screenshots, or a fresh scramble.
let world;
let frozenT = null;
let shot = null;
if (query.shot) {
  const posed = poseShot(query.shot, query.seed);
  world = posed.world;
  frozenT = posed.frozenT;
  shot = query.shot;
} else {
  const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  world = createWorld(scramble(seed, CONFIG.ringCount));
}

// A star field baked onto the world for stable twinkling.
makeWorldStars(world, world.seed || 1);

function makeWorldStars(w, seed) {
  let a = (seed >>> 0) || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  w.stars = [];
  for (let i = 0; i < 190; i++) {
    w.stars.push({
      x: rand() * 1.4 - 0.2,
      y: rand() * 1.2 - 0.1,
      r: 0.4 + rand() * 1.4,
      tw: rand() * 6.28,
    });
  }
}

function announce(msg) {
  if (status) status.textContent = msg;
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function reset() {
  const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  const fresh = createWorld(scramble(seed, CONFIG.ringCount));
  // Reuse the existing world object so input handlers keep working on it.
  for (const k of Object.keys(world)) delete world[k];
  Object.assign(world, fresh);
  makeWorldStars(world, seed);
  frozenT = null;
  shot = null;
  announce('Lullock: settle the ring gaps at the top channel.');
}

// Input callbacks.
const disposeInput = setupInput(world, {
  canvas,
  audio,
  select(idx) {
    announce(`ring ${idx + 1} selected`);
  },
  rotated() {
    advancePhase(world);
    audio.setDusk(world.dusk);
  },
  dragEnd() {
    advancePhase(world);
    audio.setDusk(world.dusk);
  },
});

// When a ring settles, we chime and raise dusk. Hooked in the loop below.
let last = performance.now();

// The end card's "drift again" button restarts a fresh session.
canvas.addEventListener('click', (e) => {
  if (world.phase !== PHASE.ENDED) return;
  const rect = canvas.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = e.clientX - cx;
  const dy = e.clientY - (cy + 32);
  if (Math.hypot(dx, dy) < 90) {
    audio.wake();
    reset();
  }
});

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;

  // Ease each ring's shown value toward its offset.
  for (const ring of world.rings) {
    if (Math.abs(ring.shown - ring.offset) > 0.001) {
      ring.shown += (ring.offset - ring.shown) * Math.min(1, dt / CONFIG.notchMs);
    } else {
      ring.shown = ring.offset;
    }
    // A ring that has just reached the top and is not settled yet: settle it.
    if (!ring.settled && ((ring.offset % world.notches) + world.notches) % world.notches === 0) {
      ring.settled = true;
      world.settledCount += 1;
      world.dusk = Math.min(1, world.dusk + CONFIG.duskPerSettled);
      audio.chime();
      audio.setDusk(world.dusk);
      announce(`ring settled — gap is open`);
    }
  }

  // Advance phase into breathing once all rings settle.
  advancePhase(world);

  if (world.phase === PHASE.BREATHING) {
    if (!frozenT) {
      // Advance the breath clock by dt in live play.
      world.breathClock = (world.breathClock || 0) + dt;
      // Step the breath counter when a full in+out is done; finish at end.
      const total = CONFIG.breathCount * 2;
      const step = Math.floor(world.breathClock / CONFIG.breathMs);
      if (step > world.breathStep && step < total) {
        world.breathStep = step;
      }
      if (step >= total) {
        world.phase = PHASE.ENDED;
        announce('Good night.');
      }
    }
    audio.toBreath();
  } else if (world.phase === PHASE.DIMMING) {
    // A quiet dimming pause: ease dusk up to ~0.95 over roughly 3 seconds,
    // then begin the breathing cue.
    world.dimClock = (world.dimClock || 0) + dt;
    const target = 0.95;
    const dur = 3000;
    const t = Math.min(1, world.dimClock / dur);
    const from = world.dusk;
    const eased = easeInOut(t);
    // Interpolate from the current dusk toward the target.
    world.dusk = from + (target - from) * eased;
    audio.setDusk(world.dusk);
    if (t >= 1) {
      world.phase = PHASE.BREATHING;
      world.breathStep = 0;
    }
  } else if (world.phase === PHASE.PLAYING) {
    // Dusk drifts up very slowly over time.
    world.dusk = Math.min(1, world.dusk + (CONFIG.duskDrift * dt) / 1000);
    audio.setDusk(world.dusk);
  }

  resize();
  render(ctx, canvas.clientWidth, canvas.clientHeight, world, dt, shot && { frozenT });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);