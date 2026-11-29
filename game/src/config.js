// Lullock configuration: constants shared across the game.

export const CONFIG = {
  // How many concentric rings frame the pearl.
  ringCount: 3,

  // One notch, in degrees. Each ring rotates by this amount per step.
  notchStep: 15,

  // The top channel angle, where a ring gap lets light pass through to the pearl.
  topAngle: -90,

  // Per-notch ease time in milliseconds (slow, never snappy).
  notchMs: 700,

  // Dusk drifts up slowly over time (per second).
  duskDrift: 0.006,

  // Dusk rises a little for each ring that settles.
  duskPerSettled: 0.16,

  // The night-sky base colour (deep indigo), for brightness by dusk.
  base: { r: 10, g: 16, b: 48 },

  // Breathing cue: how many slow breaths before the end card.
  breathCount: 4,

  // One in-breath, in milliseconds.
  breathInMs: 3000,

  // One out-breath, in milliseconds.
  breathOutMs: 4000,

  // Ring radii (pixel distances from the pearl to each ring's centre line).
  radii: [150, 220, 290],

  // The gap (notch) arc, in degrees, cut out of each ring band.
  gapDeg: 42,

  // How wide (in pixels) each ring band is drawn.
  bandWidth: 34,
};