// Puzzle state: ring angles, selection, settled flags, dusk, and phase logic.
import { CONFIG } from './config.js';

// Phases of a session.
export const PHASE = {
  PLAYING: 'playing',
  DIMMING: 'dimming',
  BREATHING: 'breathing',
  ENDED: 'ended',
};

// A small shared ease-in-out curve, used for notch animations and breathing.
export function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// Build a fresh world from an array of starting ring offsets (notch counts).
export function createWorld(offsets) {
  const rings = offsets.map((off) => ({
    offset: off,
    // The animated value, in notches, easing toward `offset` (may be fractional).
    shown: off,
    selected: false,
    settled: false,
    // Animation segment state: a timed sweep from animFrom toward animTo.
    animFrom: off,
    animTo: off,
    animStart: 0,
    animDur: 0,
  }));

  return {
    rings,
    selectedIndex: 0,
    dusk: 0,
    duskTarget: 0,
    phase: PHASE.PLAYING,
    // Index into the breathing loop (0..breathCount*2).
    breathStep: 0,
    breathClock: 0,
    settledCount: 0,
    notches: 24, // notches in a full revolution
    topNotch: 0, // the notch that aligns with the top channel (0-based)
  };
}

// Rotate the selected ring by one notch, positive for clockwise. The offset is
// a continuous notch count (no modulo wrap). A settled ring cannot move, and a
// ring still animating toward its target ignores extra inputs.
export function rotate(world, dir) {
  if (world.phase !== PHASE.PLAYING) return false;
  const ring = world.rings[world.selectedIndex];
  if (ring.settled) return false;
  if (Math.abs(ring.offset - ring.shown) > 1) return false;
  ring.offset = ring.offset + dir;
  return true;
}

// True when the selected ring's gap is lined up at the top channel.
export function isAtTop(ring, world) {
  return ((ring.offset - world.topNotch) % world.notches + world.notches) % world.notches === 0;
}

// Settle a ring: mark it settled, bump settledCount, and raise the
// dusk target (never the displayed dusk directly).
export function settleRing(world, ring) {
  if (ring.settled) return false;
  ring.settled = true;
  world.settledCount += 1;
  world.duskTarget = Math.min(1, world.duskTarget + CONFIG.duskPerSettled);
  return true;
}

// After a rotation, see whether the selected ring has settled at the top.
export function settleCheck(world) {
  const ring = world.rings[world.selectedIndex];
  if (!ring.settled && isAtTop(ring, world)) {
    return settleRing(world, ring);
  }
  return false;
}

// Advance the phase based on how many rings have settled. When the last ring
// settles we move into a quiet dimming pause (DIMMING); the main loop eases
// dusk up, then advances to BREATHING once the dim settles.
export function advancePhase(world) {
  if (world.phase !== PHASE.PLAYING) return;
  if (world.settledCount >= world.rings.length) {
    world.phase = PHASE.DIMMING;
    world.dimFrom = world.dusk;
    world.dimClock = 0;
  }
}

// The total duration of the breathing cue, in milliseconds.
export function breathTotalMs() {
  return CONFIG.breathCount * (CONFIG.breathInMs + CONFIG.breathOutMs);
}

// The breathing state at a given clock position (ms since it began). Returns
// { word, swell, done } describing the current in/out breath, or done once the
// breathCount breaths have all passed.
export function breathState(world) {
  const cycle = CONFIG.breathInMs + CONFIG.breathOutMs;
  const index = Math.floor(world.breathClock / cycle);
  const within = world.breathClock - index * cycle;
  if (index >= CONFIG.breathCount) {
    return { word: 'breathe out', swell: 0, done: true };
  }
  if (within < CONFIG.breathInMs) {
    return { word: 'breathe in', swell: easeInOut(within / CONFIG.breathInMs), done: false };
  }
  return {
    word: 'breathe out',
    swell: 1 - easeInOut((within - CONFIG.breathInMs) / CONFIG.breathOutMs),
    done: false,
  };
}

// Pure logic for selecting a ring by index.
export function selectRing(world, index) {
  if (index < 0 || index >= world.rings.length) return;
  world.rings.forEach((r, i) => (r.selected = i === index));
  world.selectedIndex = index;
}