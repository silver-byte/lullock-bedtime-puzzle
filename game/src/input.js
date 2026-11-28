// Mouse (click select, drag rotate) and keyboard (arrows, A/D, Tab, 1-3)
// wiring to world actions.
import { CONFIG } from './config.js';
import { rotate, selectRing } from './world.js';

// Distance a ring lies from centre, given its radius and the band width.
export function ringRadius(i) {
  return CONFIG.radii[i];
}

export function setupInput(world, callbacks) {
  const canvas = callbacks.canvas;
  let dragRing = -1;
  let dragStartX = 0;
  let dragAccum = 0;
  let focused = true;

  // Pick which ring (if any) is under a point, by distance from centre.
  function ringAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    for (let i = CONFIG.radii.length - 1; i >= 0; i--) {
      const r = ringRadius(i);
      if (Math.abs(dist - r) <= CONFIG.bandWidth / 2 + 4) {
        return i;
      }
    }
    return -1;
  }

  function pointerDown(e) {
    callbacks.audio.wake();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    const idx = ringAt(x, y);
    if (idx >= 0) {
      selectRing(world, idx);
      callbacks.select(idx);
      dragRing = idx;
      dragStartX = x;
      dragAccum = 0;
    }
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  }

  function pointerMove(e) {
    if (dragRing < 0) return;
    const dx = e.clientX - dragStartX;
    // One notch per ~40px of drag, rounded to whole notches.
    const notches = Math.round(dx / 40);
    if (notches !== dragAccum) {
      const diff = notches - dragAccum;
      dragAccum = notches;
      selectRing(world, dragRing);
      for (let i = 0; i < Math.abs(diff); i++) {
        rotate(world, Math.sign(diff));
      }
      if (diff !== 0) callbacks.rotated();
    }
  }

  function pointerUp() {
    if (dragRing >= 0) callbacks.dragEnd();
    dragRing = -1;
  }

  function keydown(e) {
    const k = e.key;
    if (['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D', ' '].includes(k)) {
      e.preventDefault();
    }
    callbacks.audio.wake();
    if (k === 'Tab') {
      e.preventDefault();
      selectRing(world, (world.selectedIndex + 1) % world.rings.length);
      callbacks.select(world.selectedIndex);
      return;
    }
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      rotate(world, -1);
      callbacks.rotated();
      return;
    }
    if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      rotate(world, 1);
      callbacks.rotated();
      return;
    }
    if (k >= '1' && k <= String(world.rings.length)) {
      const idx = Number(k) - 1;
      selectRing(world, idx);
      callbacks.select(idx);
    }
  }

  function blur() {
    dragRing = -1;
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  window.addEventListener('keydown', keydown);
  window.addEventListener('blur', blur);

  return function dispose() {
    canvas.removeEventListener('pointerdown', pointerDown);
    canvas.removeEventListener('pointermove', pointerMove);
    canvas.removeEventListener('pointerup', pointerUp);
    canvas.removeEventListener('pointercancel', pointerUp);
    window.removeEventListener('keydown', keydown);
    window.removeEventListener('blur', blur);
  };
}