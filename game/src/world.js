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
  }));

  return {
    rings,
    selectedIndex: 0,
    dusk: 0,
    phase: PHASE.PLAYING,
    // Index into the breathing loop (0..breathCount*2).
    breathStep: 0,
    settledCount: 0,
    notches: 24, // notches in a full revolution
    topNotch: 0, // the notch that aligns with the top channel (0-based)
  };
}

// Rotate the selected ring by one notch, positive for clockwise. A settled
// ring cannot move, and movement is clamped so it may settle once at the top.
export function rotate(world, dir) {
  if (world.phase !== PHASE.PLAYING) return false;
  const ring = world.rings[world.selectedIndex];
  if (ring.settled) return false;
  let target = ring.offset + dir;
  target = ((target % world.notches) + world.notches) % world.notches;
  ring.offset = target;
  settleCheck(world);
  return true;
}

// True when the selected ring's gap is lined up at the top channel.
export function isAtTop(ring, world) {
  return ((ring.offset - world.topNotch) % world.notches + world.notches) % world.notches === 0;
}

// After a rotation, see whether the selected ring has settled at the top.
export function settleCheck(world) {
  const ring = world.rings[world.selectedIndex];
  if (!ring.settled && isAtTop(ring, world)) {
    ring.settled = true;
    world.settledCount += 1;
    world.dusk = Math.min(1, world.dusk + CONFIG.duskPerSettled);
    return true;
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
    world.dimClock = 0;
  }
}

// Advance the breathing cue by one step. Returns true when it is finished.
export function stepBreath(world) {
  const total = CONFIG.breathCount * 2;
  if (world.breathStep >= total) {
    world.phase = PHASE.ENDED;
    return true;
  }
  world.breathStep += 1;
  return false;
}

// Pure logic for selecting a ring by index.
export function selectRing(world, index) {
  if (index < 0 || index >= world.rings.length) return;
  world.rings.forEach((r, i) => (r.selected = i === index));
  world.selectedIndex = index;
}