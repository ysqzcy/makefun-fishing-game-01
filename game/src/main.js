// Duskline entry point: fixed 1280x720 canvas scaled to the window, a
// requestAnimationFrame loop with clamped steps, ?seed=N evenings and
// ?shot= staged scenes for screenshots. window.__duskline exposes the
// live state so the play-test harness can watch real input land.

import { W, H, createGame, updateGame, basketValue, dayValue } from './world.js';
import { seedFromQuery } from './random.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);
let state = createGame(seed);
const staged = applyShot(state, params.get('shot'));

const held = attachInput(canvas, () => state, {
  restart() {
    state = createGame(seed);
    state.mode = 'aim';
  },
});

let lastStatus = '';
function announce() {
  const text = state.mode === 'fight'
    ? `Fighting a fish, tension ${Math.round(state.fight.tension)} percent`
    : `${state.catches.length} fish caught, day value ${dayValue(state)} coins, basket ${basketValue(state)} coins`;
  if (text !== lastStatus) { lastStatus = text; status.textContent = text; }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) updateGame(state, dt, held);
  else {
    // Staged scenes still breathe: water, ripples and the clock face move.
    state.time += dt;
    for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
    state.particles = state.particles.filter((p) => p.t < p.life);
    for (const r of state.ripples) { r.t += dt; r.r += 46 * dt; }
    state.ripples = state.ripples.filter((r) => r.t < 1.4);
  }
  drawGame(ctx, state);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__duskline = {
  get state() { return state; },
  summary() {
    return {
      mode: state.mode, overlay: state.overlay,
      catches: state.catches.length, coins: state.coins,
      basket: basketValue(state), dayValue: dayValue(state),
      casts: state.casts, escaped: state.escaped, snapped: state.snapped,
      tension: state.fight ? Math.round(state.fight.tension) : null,
      distance: state.fight ? Number(state.fight.distance.toFixed(1)) : null,
    };
  },
};
