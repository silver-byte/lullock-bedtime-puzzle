// A small seeded RNG (mulberry32) plus a scramble that never starts solved.

// mulberry32: a tiny, fast, seeded 32-bit PRNG returning floats in [0, 1).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hash a string seed into a 32-bit integer.
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Return an array of ring offsets (notch counts) for `count` rings, scrambled
// so the gaps never all line up at the top channel.
export function scramble(seed, count) {
  const rand = mulberry32(seed);
  const offsets = [];
  for (let i = 0; i < count; i++) {
    // A ring at offset 0 already sits in the top channel, which looks broken;
    // re-roll any 0 so every ring begins somewhere in 1..23.
    let off = Math.floor(rand() * 24); // 360 / 15 = 24 notches
    while (off === 0) off = Math.floor(rand() * 24);
    offsets.push(off);
  }
  // The game is solved when every offset aligns with the top channel
  // (offset becomes 0 with respect to it). With all offsets in 1..23, the
  // rings can never all be aligned at once, so no all-aligned guard is needed.
  return offsets;
}