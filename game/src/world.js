// The evening itself: cast, wait, bite, fight, land, sell. All rules live
// here; render.js only draws what this state says, input.js only feeds it.

import { makeRng } from './random.js';
import { pickSpecies, rollCatch } from './species.js';
import { GEAR, tackleStats } from './gear.js';
import { sfx } from './audio.js';

export const W = 1280;
export const H = 720;
export const GOAL_COINS = 700;
export const PIER_EDGE = 452;
export const DECK_Y = 452;

export const ZONES = [
  { id: 'reeds', name: 'The Reeds', x0: 545, x1: 765, ringX: 655, hint: 'perch & pike' },
  { id: 'channel', name: 'The Channel', x0: 785, x1: 1005, ringX: 895, hint: 'carp & catfish' },
  { id: 'lantern', name: 'Lantern Deep', x0: 1025, x1: 1225, ringX: 1125, hint: 'rare, after dark' },
];

// Water surface in side view: farther water sits higher on screen.
export function surfaceY(x) {
  return 486 - Math.max(0, x - 500) * 0.155;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed, rng,
    mode: 'title', overlay: null,
    elapsed: 0, nightfall: false, bellRung: false,
    coins: 40, earned: 0, casts: 0, escaped: 0, snapped: 0,
    catches: [], gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
    spot: 1, aimAngle: 42, power: 0, powerDir: 1,
    bobber: null, waitT: 0, waitTotal: 0, nibbleAt: [], nibblesDone: 0, dip: 0,
    biteT: 0, biteWindow: 0.95, hooked: null,
    fight: null, caughtCard: null, cardT: 0,
    message: null, messageT: 0,
    particles: [], ripples: [], splashes: [],
    ambient: Array.from({ length: 7 }, () => ({
      x: rng.range(560, 1210), y: rng.range(90, 210), dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 26), size: rng.range(16, 34), phase: rng.range(0, 6.28),
    })),
    time: 0, reelClickT: 0, shake: 0,
  };
  return state;
}

export function dayFrac(state) {
  return Math.min(1, state.elapsed / tackleStats(state).dayLength);
}
export function phaseOf(state) {
  const f = dayFrac(state);
  return f < 0.45 ? 0 : f < 0.8 ? 1 : 2;
}
export function clockLabel(state) {
  const minutes = 17 * 60 + dayFrac(state) * 4 * 60; // 17:00 -> 21:00
  const hh = Math.floor(minutes / 60);
  const mm = Math.floor(minutes % 60);
  return `${hh}:${String(mm).padStart(2, '0')}`;
}
export function basketValue(state) {
  return state.catches.filter((c) => !c.sold).reduce((sum, c) => sum + c.value, 0);
}
export function dayValue(state) {
  return state.coins + basketValue(state);
}

export function rodTip(state) {
  const hand = { x: 356, y: 356 };
  let bend = 0;
  if (state.mode === 'charge') bend = state.power * 0.35;
  if (state.mode === 'fight' && state.fight) bend = 14 + state.fight.tension * 0.55;
  if (state.mode === 'bite') bend = 26;
  const a = (state.aimAngle * Math.PI) / 180;
  return {
    x: hand.x + Math.cos(a) * 168 + bend * 0.4,
    y: hand.y - Math.sin(a) * 168 + bend,
    hand, bend,
  };
}

function say(state, text, seconds = 2.6) {
  state.message = text;
  state.messageT = seconds;
}

export function splash(state, x, y, count = 16, colour = '#dff4ff') {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-70, 70), vy: state.rng.range(-190, -40),
      life: state.rng.range(0.35, 0.8), t: 0, colour, r: state.rng.range(1.6, 3.6),
    });
  }
  state.ripples.push({ x, y, r: 6, t: 0 });
}

export function startEvening(state) {
  if (state.mode === 'title') { state.mode = 'aim'; say(state, 'Hold SPACE or mouse to charge your cast.'); }
}

export function chooseSpot(state, index) {
  if (state.mode !== 'aim' && state.mode !== 'title') return;
  state.spot = Math.max(0, Math.min(ZONES.length - 1, index));
  say(state, `${ZONES[state.spot].name} — ${ZONES[state.spot].hint}. Land in the ring!`, 2);
}

// One tap of Space / click, meaning depends on the moment: hook the bite,
// or (too early) scare the fish off.
export function tapAction(state) {
  if (state.overlay) return;
  if (state.mode === 'title') { startEvening(state); return; }
  if (state.mode === 'wait') {
    state.escaped += 1;
    sfx.escape();
    splash(state, state.bobber.x, surfaceY(state.bobber.x), 10);
    state.bobber = null;
    state.mode = 'aim';
    say(state, 'Too soon! That was only a nibble — the fish bolted.');
    return;
  }
  if (state.mode === 'bite') hookFish(state);
}

export function beginCharge(state) {
  if (state.overlay || state.mode !== 'aim') return;
  state.mode = 'charge';
  state.power = 0;
  state.powerDir = 1;
}

export function releaseCast(state) {
  if (state.mode !== 'charge') return;
  const stats = tackleStats(state);
  const angleFactor = 0.8 + 0.2 * Math.sin((2 * state.aimAngle * Math.PI) / 180);
  const reach = (state.power / 100) * angleFactor;
  const landX = Math.min(1235, 535 + reach * (640 + stats.castBonus));
  const zone = ZONES.find((z) => landX >= z.x0 && landX <= z.x1) ?? (landX < ZONES[0].x0 ? ZONES[0] : ZONES[2]);
  const tip = rodTip(state);
  state.bobber = {
    x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y, landX, zone: zone.id,
    perfect: Math.abs(landX - zone.ringX) < 42 && zone === ZONES[state.spot],
    t: 0, dur: 0.55 + reach * 0.75, arc: 90 + state.aimAngle * 2.2,
  };
  state.casts += 1;
  state.mode = 'fly';
  sfx.cast();
}

function landBobber(state) {
  const b = state.bobber;
  b.x = b.landX;
  b.y = surfaceY(b.landX);
  splash(state, b.x, b.y, 14);
  sfx.plip();
  const stats = tackleStats(state);
  state.waitTotal = state.rng.range(2.4, 5.6) / stats.biteSpeed / (b.perfect ? 1.55 : 1);
  state.waitT = state.waitTotal;
  state.nibbleAt = [];
  const nibbles = state.rng.int(0, 2);
  for (let i = 0; i < nibbles; i++) state.nibbleAt.push(state.waitTotal * state.rng.range(0.25, 0.8));
  state.nibbleAt.sort((a, c) => c - a);
  state.nibblesDone = 0;
  state.dip = 0;
  state.mode = 'wait';
  if (b.perfect) say(state, 'Perfect spot! Something is already curious…');
  else say(state, `Bobber down in ${ZONES.find((z) => z.id === b.zone).name}. Watch it…`, 2);
}

function startBite(state) {
  const stats = tackleStats(state);
  const species = pickSpecies(state.rng, state.bobber.zone, stats.baitTier, phaseOf(state), state.bobber.perfect);
  state.hooked = rollCatch(state.rng, species);
  state.biteWindow = species.rarity === 'legendary' || species.rarity === 'epic' ? 0.78 : 0.98;
  state.biteT = state.biteWindow;
  state.mode = 'bite';
  splash(state, state.bobber.x, surfaceY(state.bobber.x), 20);
  sfx.bite();
}

function hookFish(state) {
  const b = state.bobber;
  const distance = Math.max(9, (b.landX - PIER_EDGE) / 19);
  state.fight = {
    ...state.hooked,
    distance, startDist: distance, tension: 18,
    surgeState: 'calm', surgeT: state.rng.range(1.4, 2.6),
    fishX: b.landX, fishY: surfaceY(b.landX) + 60, vy: 0,
    stamina: 1, reeling: false,
  };
  state.mode = 'fight';
  sfx.hook();
  say(state, 'Hooked! HOLD to reel — ease off when it surges!', 3);
}

function landFish(state) {
  const f = state.fight;
  const entry = { species: f.species, kg: f.kg, value: f.value, sold: false, at: clockLabel(state) };
  state.catches.push(entry);
  state.caughtCard = entry;
  state.cardT = 2.6;
  state.fight = null;
  state.bobber = null;
  state.mode = 'caught';
  splash(state, PIER_EDGE + 30, surfaceY(PIER_EDGE + 30), 30);
  sfx.caught(f.species.rarity !== 'common');
}

function loseFish(state, snapped) {
  const f = state.fight;
  splash(state, f.fishX, surfaceY(f.fishX), 24);
  if (snapped) { state.snapped += 1; sfx.snap(); say(state, 'SNAP! The line gave way — ease off during surges.'); }
  else { state.escaped += 1; sfx.escape(); say(state, 'It shook the hook and was gone.'); }
  state.fight = null;
  state.bobber = null;
  state.mode = 'aim';
}

export function sellAll(state) {
  const value = basketValue(state);
  if (value <= 0) { sfx.denied(); return 0; }
  for (const c of state.catches) c.sold = true;
  state.coins += value;
  state.earned += value;
  sfx.coin();
  say(state, `Sold the basket for ${value} coins.`);
  return value;
}

export function buyGear(state, gearId) {
  const line = GEAR.find((g) => g.id === gearId);
  const tier = state.gear[gearId];
  if (!line || tier >= line.tiers.length - 1) { sfx.denied(); return false; }
  const next = line.tiers[tier + 1];
  if (state.coins < next.cost) { sfx.denied(); say(state, `Not enough coins for the ${next.name} (${next.cost}).`); return false; }
  state.coins -= next.cost;
  state.gear[gearId] = tier + 1;
  sfx.buy();
  say(state, `${next.name} — ${next.blurb}`);
  return true;
}

export function updateGame(state, dt, input) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  state.shake = Math.max(0, state.shake - dt * 3);

  for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const r of state.ripples) { r.t += dt; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.t < 1.4);
  for (const a of state.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x < 540) a.dir = 1;
    if (a.x > 1220) a.dir = -1;
  }

  if (state.overlay || state.mode === 'title' || state.mode === 'end') return;

  // The evening clock runs while you fish; a fight in progress may finish.
  state.elapsed += dt;
  if (dayFrac(state) >= 1 && !state.nightfall) {
    state.nightfall = true;
    if (!state.bellRung) { state.bellRung = true; sfx.bell(); }
    say(state, 'The cove bell rings — nightfall. Land this one, then settle up.', 4);
  }
  if (state.nightfall && (state.mode === 'aim' || state.mode === 'charge')) {
    state.mode = 'end';
    state.overlay = null;
    return;
  }

  switch (state.mode) {
    case 'charge': {
      state.power += state.powerDir * dt * 95;
      if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'fly': {
      const b = state.bobber;
      b.t += dt / b.dur;
      const t = Math.min(1, b.t);
      b.x = b.fromX + (b.landX - b.fromX) * t;
      const groundY = surfaceY(b.landX);
      b.y = b.fromY + (groundY - b.fromY) * t - Math.sin(t * Math.PI) * b.arc;
      if (b.t >= 1) landBobber(state);
      break;
    }
    case 'wait': {
      state.waitT -= dt;
      state.dip = Math.max(0, state.dip - dt * 3);
      if (state.nibbleAt.length && state.waitT <= state.nibbleAt[0]) {
        state.nibbleAt.shift();
        state.nibblesDone += 1;
        state.dip = 1;
        state.ripples.push({ x: state.bobber.x, y: surfaceY(state.bobber.x), r: 5, t: 0 });
        sfx.nibble();
      }
      if (state.waitT <= 0) startBite(state);
      break;
    }
    case 'bite': {
      state.biteT -= dt;
      if (state.biteT <= 0) {
        state.escaped += 1;
        splash(state, state.bobber.x, surfaceY(state.bobber.x), 12);
        sfx.escape();
        state.bobber = null;
        state.mode = 'aim';
        say(state, 'Missed it! Strike the moment the bobber plunges.');
      }
      break;
    }
    case 'fight': updateFight(state, dt, input); break;
    case 'caught': {
      state.cardT -= dt;
      if (state.cardT <= 0) { state.caughtCard = null; state.mode = state.nightfall ? 'end' : 'aim'; }
      break;
    }
    default: break;
  }
}

// The heart of it: reel to gain line, but tension is a budget. A surging
// fish (telegraphed, glowing, shaking) burns that budget three times as
// fast; letting go bleeds tension while the fish takes line back.
function updateFight(state, dt, input) {
  const f = state.fight;
  const stats = tackleStats(state);
  f.surgeT -= dt;
  if (f.surgeState === 'calm' && f.surgeT <= 0) { f.surgeState = 'warn'; f.surgeT = 0.5; }
  else if (f.surgeState === 'warn' && f.surgeT <= 0) {
    f.surgeState = 'surge'; f.surgeT = state.rng.range(0.85, 1.45) * (0.7 + f.species.strength * 0.35);
    sfx.surge();
    splash(state, f.fishX, surfaceY(f.fishX), 12);
  } else if (f.surgeState === 'surge' && f.surgeT <= 0) {
    f.surgeState = 'calm'; f.surgeT = state.rng.range(1.5, 2.9) / (0.7 + f.species.strength * 0.3);
  }
  const surging = f.surgeState === 'surge';
  f.reeling = !!input.reel;
  if (f.reeling) {
    const tired = 1.15 - f.stamina * 0.35;
    f.distance -= stats.reelSpeed * tired * dt;
    f.tension += (surging ? 40 : 14) * f.species.strength * stats.tensionRate * dt;
    f.stamina = Math.max(0.15, f.stamina - dt * (surging ? 0.02 : 0.09));
    state.reelClickT -= dt;
    if (state.reelClickT <= 0) { state.reelClickT = 0.09; sfx.click(f.tension); }
    if (state.rng.chance(dt * 6)) splash(state, f.fishX, surfaceY(f.fishX), 5);
  } else {
    f.tension -= 30 * dt;
    f.distance += (surging ? 2.6 : 0.55) * f.species.strength * dt;
  }
  f.tension = Math.max(0, f.tension);
  f.distance = Math.min(f.startDist + 7, f.distance);
  f.fishX = PIER_EDGE + 26 + f.distance * 19;
  const targetY = surfaceY(f.fishX) + (f.distance < 7 ? 16 : 58) + Math.sin(state.time * (surging ? 11 : 5)) * (surging ? 9 : 5);
  f.fishY += (targetY - f.fishY) * Math.min(1, dt * 7);
  if (f.tension >= 100) { state.shake = 1; loseFish(state, true); return; }
  if (f.distance <= 0.4) landFish(state);
}

export function gradeFor(state) {
  const value = dayValue(state);
  if (value >= 1100) return { title: 'Legend of Lantern Cove', note: 'They will name a buoy after you.' };
  if (value >= GOAL_COINS) return { title: 'The cove pays its rent', note: 'Goal reached — a fine evening on the pier.' };
  if (value >= 450) return { title: 'A respectable basket', note: 'Close. Better bait, later water, bolder surges.' };
  if (value >= 200) return { title: 'Supper, at least', note: 'The fish mostly won tonight.' };
  return { title: 'The fish send their regards', note: 'Cast again tomorrow — the lantern will be lit.' };
}
