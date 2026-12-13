// Keyboard and mouse: hold to charge / reel, tap to strike, number keys
// for spots, L for the log, B for the shop. Pointer coordinates are mapped
// into the game's fixed 1280x720 space.

import { W, H, beginCharge, releaseCast, tapAction, chooseSpot, sellAll, buyGear } from './world.js';
import { hitboxes } from './render.js';
import { unlockAudio, setMuted, isMuted } from './audio.js';

export function attachInput(canvas, getState, hooks) {
  const held = { reel: false, charge: false };
  let pressAt = 0;

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  function press() {
    unlockAudio();
    const state = getState();
    pressAt = performance.now();
    if (state.overlay) return;
    if (state.mode === 'aim') { held.charge = true; beginCharge(state); }
    else if (state.mode === 'fight') held.reel = true;
    else tapAction(state);
  }

  function release() {
    const state = getState();
    if (held.charge && state.mode === 'charge') releaseCast(state);
    held.charge = false;
    held.reel = false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const state = getState();
    const p = toGame(event);
    const box = hitboxes(state).find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (box) {
      unlockAudio();
      if (box.id === 'log') state.overlay = state.overlay === 'log' ? null : 'log';
      else if (box.id === 'shop') state.overlay = state.overlay === 'shop' ? null : 'shop';
      else if (box.id === 'pause') state.overlay = state.overlay === 'pause' ? null : 'pause';
      else if (box.id === 'spot' && !state.overlay) chooseSpot(state, box.index);
      else if (box.id === 'sell') sellAll(state);
      else if (box.id === 'buy') buyGear(state, box.gear);
      else if (box.id === 'close') state.overlay = null;
      return;
    }
    press();
  });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('pointermove', (event) => {
    const state = getState();
    if (state.mode !== 'aim' && state.mode !== 'charge') return;
    const p = toGame(event);
    // Mouse height steers the cast angle.
    state.aimAngle = Math.max(24, Math.min(64, 68 - (p.y / H) * 52));
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    unlockAudio();
    if (key === ' ') press();
    else if (key === '1' || key === '2' || key === '3') chooseSpot(state, Number(key) - 1);
    else if (key === 'arrowup' || key === 'w') state.aimAngle = Math.min(64, state.aimAngle + 3);
    else if (key === 'arrowdown' || key === 's') state.aimAngle = Math.max(24, state.aimAngle - 3);
    else if (key === 'l') state.overlay = state.overlay === 'log' ? null : 'log';
    else if (key === 'b') state.overlay = state.overlay === 'shop' ? null : 'shop';
    else if (key === 'p' || key === 'escape') state.overlay = state.overlay ? null : 'pause';
    else if (key === 'm') setMuted(!isMuted());
    else if (key === 'r') hooks.restart();
    else if (key === 'enter' && state.mode === 'title') tapAction(state);
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') release();
  });

  return held;
}
