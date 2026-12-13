// Staged screenshot scenes (?shot=fight|cast|log|shop): real game states
// built through the same fields live play uses, so the screenshots are
// honest renders of the game at its most complete moments.

import { surfaceY, splash } from './world.js';
import { SPECIES } from './species.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function seedEvening(state) {
  state.mode = 'aim';
  state.elapsed = 150; // about 18:40, sky going violet
  state.coins = 186;
  state.earned = 240;
  state.casts = 11;
  state.escaped = 2;
  state.snapped = 1;
  state.gear = { rod: 1, line: 1, bait: 1, lantern: 0 };
  state.catches = [
    { species: species('perch'), kg: 0.82, value: 21, sold: true, at: '17:24' },
    { species: species('carp'), kg: 2.41, value: 72, sold: true, at: '17:51' },
    { species: species('pike'), kg: 1.74, value: 59, sold: true, at: '18:09' },
    { species: species('trout'), kg: 1.36, value: 98, sold: true, at: '18:27' },
    { species: species('catfish'), kg: 3.18, value: 121, sold: false, at: '18:38' },
    { species: species('koi'), kg: 1.92, value: 211, sold: false, at: '18:47' },
    { species: species('perch'), kg: 0.64, value: 17, sold: false, at: '18:55' },
  ];
}

export function applyShot(state, shot) {
  if (!shot) return false;
  seedEvening(state);
  if (shot === 'fight') {
    // Cover: a Moon Trout surging at the surface, line singing, tension
    // high, seven fish already counted in the HUD.
    state.mode = 'fight';
    state.spot = 1;
    state.aimAngle = 46;
    state.fight = {
      species: species('trout'), kg: 2.1, value: 135,
      distance: 16.5, startDist: 26, tension: 68,
      surgeState: 'surge', surgeT: 0.8,
      fishX: 478 + 16.5 * 19, fishY: surfaceY(478 + 16.5 * 19) + 16,
      stamina: 0.55, reeling: false,
    };
    state.message = 'Hooked! HOLD to reel — ease off when it surges!';
    state.messageT = 99;
    splash(state, state.fight.fishX, surfaceY(state.fight.fishX), 34);
    splash(state, state.fight.fishX - 60, surfaceY(state.fight.fishX - 60), 14);
    state.ripples.push(
      { x: state.fight.fishX, y: surfaceY(state.fight.fishX), r: 52, t: 0.45 },
      { x: state.fight.fishX, y: surfaceY(state.fight.fishX), r: 88, t: 0.8 },
    );
  } else if (shot === 'cast') {
    state.mode = 'charge';
    state.spot = 2;
    state.aimAngle = 48;
    state.power = 90;
    state.message = 'Lantern Deep — rare, after dark. Land in the ring!';
    state.messageT = 99;
  } else if (shot === 'log') {
    state.overlay = 'log';
    state.elapsed = 205;
  } else if (shot === 'shop') {
    state.overlay = 'shop';
    state.elapsed = 205;
    state.coins = 264;
  } else {
    return false;
  }
  return true;
}
