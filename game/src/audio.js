// WebAudio pad, chime, and volume-by-dusk control. Safe no-op until the
// first user gesture creates the AudioContext.
import { CONFIG } from './config.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let padOsc = [];
  let filter = null;
  let ready = false;
  let padOn = false;

  function ensure() {
    if (ready) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    // Warm low pad: two detuned sine oscillators through a lowpass filter.
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.8;
    filter.connect(master);

    padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    padGain.connect(filter);

    const freqs = [98, 130.8]; // G2 and C3, softly detuned.
    padOsc = freqs.map((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = i === 0 ? f : f * 1.005;
      o.connect(padGain);
      o.start();
      return o;
    });

    // Begin the pad quietly, growing as a first gesture happens.
    padOn = true;
    setDusk(0);
    ready = true;
  }

  // Call on the first user gesture.
  function wake() {
    ensure();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  // Fade the pad to a volume following dusk (1 = fully dark, near silent).
  function setDusk(dusk) {
    if (!ready || !padGain) return;
    const now = ctx.currentTime;
    const t = ctx.currentTime + 0.5;
    // Full bright pad around dusk 0, fading toward a faint hum near dusk 1.
    const target = 0.16 * (1 - dusk) + 0.015;
    padGain.gain.setTargetAtTime(target, now, 0.4);
    if (filter) {
      const freq = 420 - 220 * dusk;
      filter.frequency.setTargetAtTime(freq, t, 0.4);
    }
  }

  // A tiny, soft sine chime when a ring settles.
  function chime() {
    if (!ready) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, now);
    o.frequency.exponentialRampToValueAtTime(660, now + 0.02);
    g.gain.setValueAtTime(0.0, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    o.connect(g);
    g.connect(master);
    o.start(now);
    o.stop(now + 1.2);
  }

  // Near-silence during the breathing cue.
  function toBreath() {
    if (!ready || !padGain) return;
    const now = ctx.currentTime;
    padGain.gain.setTargetAtTime(0.004, now, 0.8);
  }

  return { wake, setDusk, chime, toBreath };
}