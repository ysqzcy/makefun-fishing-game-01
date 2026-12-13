// Drawing the frame: sky, water, pier, line, fish — then the interface
// that must read at thumbnail size: catch count, coins, basket value,
// tension bar, catch log and tackle shop.

import {
  W, H, ZONES, GOAL_COINS, surfaceY, clockLabel, dayFrac, basketValue, dayValue, gradeFor,
} from './world.js';
import {
  palette, drawSky, drawWater, drawZoneMarkers, drawPier, drawAnglerAndRod,
  drawLine, drawBobber, drawFish, roundRect,
} from './art.js';
import { GEAR } from './gear.js';
import { RARITY_COLOUR } from './species.js';
import { isMuted } from './audio.js';

const INK = '#f2f7fb';
const DIM = '#b9cede';
const GOLD = '#ffd34e';
const PANEL = 'rgba(13,24,42,0.92)';

function chip(ctx, x, y, label, value, colour = INK) {
  ctx.font = '700 17px system-ui, sans-serif';
  const lw = ctx.measureText(label).width;
  ctx.font = '800 27px system-ui, sans-serif';
  const vw = ctx.measureText(value).width;
  const w = lw + vw + 42;
  ctx.fillStyle = 'rgba(13,24,42,0.78)';
  roundRect(ctx, x, y, w, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x + 15, y + 30);
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillStyle = colour;
  ctx.fillText(value, x + 24 + lw, y + 33);
  return w;
}

export function hitboxes(state) {
  const boxes = [
    { id: 'log', x: 1012, y: 14, w: 78, h: 46 },
    { id: 'shop', x: 1100, y: 14, w: 86, h: 46 },
    { id: 'pause', x: 1196, y: 14, w: 70, h: 46 },
  ];
  ZONES.forEach((z, i) => boxes.push({ id: 'spot', index: i, x: z.ringX - 86, y: surfaceY(z.ringX) - 58, w: 172, h: 76 }));
  if (state.overlay === 'shop') {
    boxes.push({ id: 'sell', x: 742, y: 128, w: 330, h: 58 });
    GEAR.forEach((g, i) => boxes.push({ id: 'buy', gear: g.id, x: 892, y: 222 + i * 92, w: 180, h: 54 }));
    boxes.push({ id: 'close', x: 1032, y: 636, w: 150, h: 46 });
  }
  if (state.overlay === 'log') boxes.push({ id: 'close', x: 1032, y: 636, w: 150, h: 46 });
  return boxes;
}

function drawHud(ctx, state) {
  let x = 16;
  x += chip(ctx, x, 14, 'COINS', String(state.coins), GOLD) + 10;
  x += chip(ctx, x, 14, 'CATCH', `${state.catches.length} fish`, '#8fe3a8') + 10;
  x += chip(ctx, x, 14, 'BASKET', `${basketValue(state)}c`, '#7ac7ff') + 10;
  chip(ctx, x, 14, 'DAY VALUE', `${dayValue(state)} / ${GOAL_COINS}c`, dayValue(state) >= GOAL_COINS ? '#8fe3a8' : INK);

  for (const b of hitboxes(state).slice(0, 3)) {
    const active = (b.id === 'log' && state.overlay === 'log') || (b.id === 'shop' && state.overlay === 'shop');
    ctx.fillStyle = active ? '#ffd34e' : 'rgba(13,24,42,0.78)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = active ? '#20304a' : INK;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.id === 'log' ? 'LOG' : b.id === 'shop' ? 'SHOP' : state.overlay === 'pause' ? '▶' : '❚❚', b.x + b.w / 2, b.y + 31);
  }

  // Evening clock: 17:00 to the 21:00 bell.
  const bx = 16, by = 72, bw = 430;
  ctx.fillStyle = 'rgba(13,24,42,0.78)';
  roundRect(ctx, bx, by, bw, 40, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, bx + 92, by + 13, bw - 112, 14, 7); ctx.fill();
  const grad = ctx.createLinearGradient(bx + 92, 0, bx + bw - 20, 0);
  grad.addColorStop(0, '#ffb35c'); grad.addColorStop(0.6, '#e86a8a'); grad.addColorStop(1, '#5a6ac9');
  ctx.fillStyle = grad;
  if (dayFrac(state) > 0.01) { roundRect(ctx, bx + 92, by + 13, (bw - 112) * dayFrac(state), 14, 7); ctx.fill(); }
  ctx.textAlign = 'left';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(clockLabel(state), bx + 14, by + 29);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(state.nightfall ? 'nightfall!' : 'bell at 21:00', bx + bw - 108, by + 27);
}

function hintFor(state) {
  if (state.overlay === 'log') return 'L / Esc — back to the pier';
  if (state.overlay === 'shop') return 'Click a BUY button · B / Esc — back to the pier';
  switch (state.mode) {
    case 'aim': return '1/2/3 pick a spot · ↑↓ aim · HOLD Space/mouse to charge, release to cast · L log · B shop';
    case 'charge': return 'Release to cast — land in the golden ring!';
    case 'fly': return '…';
    case 'wait': return 'Wait for the plunge… a nibble is not a bite. Do not strike yet!';
    case 'bite': return 'STRIKE! Space / click NOW!';
    case 'fight': return 'HOLD Space/mouse to reel · RELEASE when it surges or the line snaps';
    case 'caught': return 'Into the basket it goes.';
    default: return '';
  }
}

function drawHint(ctx, state) {
  const text = hintFor(state);
  if (!text) return;
  ctx.font = '700 21px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 40;
  ctx.fillStyle = 'rgba(13,24,42,0.82)';
  roundRect(ctx, (W - w) / 2, H - 52, w, 40, 12); ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 25);
}

function drawMessage(ctx, state) {
  if (!state.message || state.messageT <= 0 || state.overlay) return;
  ctx.font = '800 27px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 48;
  ctx.fillStyle = 'rgba(13,24,42,0.88)';
  roundRect(ctx, (W - w) / 2, 126, w, 50, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,78,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, W / 2, 160);
}

function drawPowerMeter(ctx, state) {
  const x = 452, y = 268, h = 196;
  ctx.fillStyle = 'rgba(13,24,42,0.85)';
  roundRect(ctx, x - 14, y - 52, 86, h + 92, 14); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', x + 29, y - 24);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.62, '#ffd34e'); grad.addColorStop(1, '#ff6a55');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, 58, h, 10); ctx.fill();
  ctx.fillStyle = grad;
  const fh = (h * state.power) / 100;
  if (fh > 4) { roundRect(ctx, x, y + h - fh, 58, fh, 10); ctx.fill(); }
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(String(Math.round(state.power)), x + 29, y + h + 34);
  // Predicted landing marker on the water.
  const angleFactor = 0.8 + 0.2 * Math.sin((2 * state.aimAngle * Math.PI) / 180);
  const landX = Math.min(1235, 535 + (state.power / 100) * angleFactor * 640);
  ctx.strokeStyle = '#ffd34e'; ctx.lineWidth = 3.4;
  const ly = surfaceY(landX);
  ctx.beginPath();
  ctx.moveTo(landX - 15, ly - 15); ctx.lineTo(landX + 15, ly + 15);
  ctx.moveTo(landX + 15, ly - 15); ctx.lineTo(landX - 15, ly + 15);
  ctx.stroke();
}

function drawFightBars(ctx, state) {
  const f = state.fight;
  const x = 360, y = H - 132, w = 560;
  ctx.fillStyle = 'rgba(13,24,42,0.88)';
  roundRect(ctx, x - 22, y - 58, w + 44, 118, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('LINE TENSION', x, y - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = f.surgeState === 'surge' ? '#ff8a75' : f.surgeState === 'warn' ? GOLD : '#8fe3a8';
  ctx.fillText(
    f.surgeState === 'surge' ? 'IT SURGES — LET GO!' : f.surgeState === 'warn' ? 'about to surge…' : f.reeling ? 'reeling…' : 'hold to reel',
    x + w, y - 28,
  );
  // Tension track with safe / warn / snap zones.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y - 16, w, 26, 9); ctx.fill();
  ctx.fillStyle = 'rgba(87,199,133,0.5)'; ctx.fillRect(x, y - 16, w * 0.55, 26);
  ctx.fillStyle = 'rgba(255,211,78,0.5)'; ctx.fillRect(x + w * 0.55, y - 16, w * 0.25, 26);
  ctx.fillStyle = 'rgba(255,90,70,0.55)'; ctx.fillRect(x + w * 0.8, y - 16, w * 0.2, 26);
  const t = Math.min(100, f.tension);
  ctx.fillStyle = t > 80 ? '#ff5a46' : t > 55 ? '#ffd34e' : '#57c785';
  if (t > 1) { roundRect(ctx, x, y - 16, (w * t) / 100, 26, 9); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(t)}%`, x + w / 2, y + 3);
  // Distance to the pier.
  ctx.textAlign = 'left';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`Fish ${f.distance.toFixed(1)} m out`, x, y + 38);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 190, y + 24, w - 190, 13, 6); ctx.fill();
  ctx.fillStyle = '#7ac7ff';
  const frac = Math.max(0, 1 - f.distance / (f.startDist + 7));
  if (frac > 0.01) { roundRect(ctx, x + 190, y + 24, (w - 190) * frac, 13, 6); ctx.fill(); }
}

function drawCaughtCard(ctx, state) {
  const c = state.caughtCard;
  if (!c) return;
  const x = 700, y = 150, w = 500, h = 300;
  const pop = 1 + Math.max(0, state.cardT - 2.35) * 0.5;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 0, 0, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COLOUR[c.species.rarity]; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#8fe3a8';
  ctx.fillText(`CAUGHT!  Fish #${state.catches.length} of the evening`, w / 2, 42);
  drawFish(ctx, c.species, w / 2, 138, 105, -1, { time: state.time });
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(c.species.name, w / 2, 226);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLOUR[c.species.rarity];
  ctx.fillText(`${c.species.rarity.toUpperCase()} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`, w / 2, 262);
  ctx.restore();
}

function panelShell(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(6,12,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 190, y = 92, w = 900, h = 560;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,78,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(title, x + 38, y + 58);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(subtitle, x + 38, y + 92);
  return { x, y, w, h };
}

function drawLog(ctx, state) {
  const { x, y, w } = panelShell(ctx, 'Catch Log', `The evening so far — basket ${basketValue(state)}c · coins ${state.coins}c · day value ${dayValue(state)} / ${GOAL_COINS}c`);
  const rows = state.catches.slice(-8).reverse();
  if (!rows.length) {
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.textAlign = 'center';
    ctx.fillText('No fish yet. The cove is waiting.', x + w / 2, y + 260);
  }
  rows.forEach((c, i) => {
    const ry = y + 126 + i * 52;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, x + 30, ry, w - 60, 46, 10); ctx.fill();
    drawFish(ctx, c.species, x + 98, ry + 23, 26, -1, { time: state.time + i });
    ctx.textAlign = 'left';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(c.species.name, x + 150, ry + 32);
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = RARITY_COLOUR[c.species.rarity];
    ctx.fillText(c.species.rarity, x + 420, ry + 32);
    ctx.fillStyle = DIM;
    ctx.fillText(`${c.kg.toFixed(2)} kg`, x + 545, ry + 32);
    ctx.fillText(c.at, x + 655, ry + 32);
    ctx.textAlign = 'right';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = c.sold ? DIM : GOLD;
    ctx.fillText(c.sold ? `${c.value}c sold` : `${c.value}c`, x + w - 48, ry + 32);
  });
  const ty = y + 126 + Math.max(1, rows.length) * 52 + 14;
  ctx.textAlign = 'left';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Total catch: ${state.catches.length} fish · escaped ${state.escaped} · lines snapped ${state.snapped}`, x + 38, Math.min(ty, y + 512));
  drawCloseButton(ctx);
}

function drawCloseButton(ctx) {
  ctx.fillStyle = '#ffd34e';
  roundRect(ctx, 1032, 636, 150, 46, 12); ctx.fill();
  ctx.fillStyle = '#20304a';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BACK', 1107, 666);
}

function drawShop(ctx, state) {
  const { x, y, w } = panelShell(ctx, 'Tackle Shop', `Coins ${state.coins}c · day value ${dayValue(state)} / ${GOAL_COINS}c`);
  // Sell button.
  const sell = hitboxes(state).find((b) => b.id === 'sell');
  const canSell = basketValue(state) > 0;
  ctx.fillStyle = canSell ? '#57c785' : 'rgba(255,255,255,0.14)';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 14); ctx.fill();
  ctx.fillStyle = canSell ? '#0e2a1a' : DIM;
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(canSell ? `SELL BASKET · +${basketValue(state)}c` : 'BASKET EMPTY', sell.x + sell.w / 2, sell.y + 38);

  GEAR.forEach((g, i) => {
    const ry = 222 + i * 92;
    const tier = state.gear[g.id];
    const next = g.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 30, ry - 14, w - 60, 82, 14); ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(g.tiers[tier].name, x + 52, ry + 22);
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(next ? `Next: ${next.name} — ${next.blurb}` : g.tiers[tier].blurb, x + 52, ry + 50);
    // Tier pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x + 560 + p * 30, ry + 14, 10, 0, 6.29); ctx.fill();
    }
    const btn = hitboxes(state).find((b) => b.id === 'buy' && b.gear === g.id);
    if (next) {
      const afford = state.coins >= next.cost;
      ctx.fillStyle = afford ? '#ffd34e' : 'rgba(255,255,255,0.14)';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
      ctx.fillStyle = afford ? '#20304a' : DIM;
      ctx.font = '800 23px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BUY · ${next.cost}c`, btn.x + btn.w / 2, btn.y + 36);
    } else {
      ctx.fillStyle = '#8fe3a8';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEST OWNED', btn.x + btn.w / 2, btn.y + 36);
    }
  });
  drawCloseButton(ctx);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,24,0.38)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '800 96px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillText('DUSKLINE', W / 2, 178);
  ctx.shadowBlur = 0;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('One evening at Lantern Cove. Fish till the 21:00 bell.', W / 2, 226);
  const lines = [
    'Pick a spot (1/2/3), hold to charge, release to cast into the ring.',
    'Wait out the nibbles — strike the instant the bobber plunges!',
    'Reel while it rests, let go while it surges, or the line snaps.',
    `Sell the basket, upgrade your tackle, reach ${GOAL_COINS} coins of day value.`,
  ];
  ctx.font = '700 25px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(13,24,42,0.75)';
    const w = ctx.measureText(line).width + 44;
    roundRect(ctx, (W - w) / 2, 262 + i * 52, w, 42, 12); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(line, W / 2, 291 + i * 52);
  });
  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillStyle = `rgba(255,211,78,${pulse})`;
  ctx.fillText('Press SPACE or click to start fishing', W / 2, 548);
}

function drawEnd(ctx, state) {
  const grade = gradeFor(state);
  const { x, y, w } = panelShell(ctx, 'Nightfall — settling up', 'The bell has rung over Lantern Cove.');
  ctx.textAlign = 'center';
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillStyle = dayValue(state) >= GOAL_COINS ? '#8fe3a8' : GOLD;
  ctx.fillText(grade.title, x + w / 2, y + 168);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(grade.note, x + w / 2, y + 206);
  const best = state.catches.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  const stats = [
    ['Day value', `${dayValue(state)} / ${GOAL_COINS} coins`],
    ['Fish caught', `${state.catches.length} of ${state.casts} casts`],
    ['Coins in pocket', `${state.coins}c · basket ${basketValue(state)}c`],
    ['Best fish', best ? `${best.species.name} · ${best.kg.toFixed(2)} kg · ${best.value}c` : 'none tonight'],
    ['Escaped / snapped', `${state.escaped} / ${state.snapped}`],
  ];
  stats.forEach(([label, value], i) => {
    const ry = y + 248 + i * 52;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, x + 150, ry - 34, w - 300, 46, 10); ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = '700 23px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(label, x + 178, ry);
    ctx.textAlign = 'right';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(value, x + w - 178, ry);
  });
  if (best) drawFish(ctx, best.species, x + w / 2, y + 528, 44, -1, { time: state.time });
  ctx.textAlign = 'center';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('Press R to fish another evening', x + w / 2, y + 548);
}

export function drawGame(ctx, state) {
  const pal = palette(state);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 10, (Math.random() - 0.5) * state.shake * 8);
  }
  drawSky(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawZoneMarkers(ctx, state);

  // Approaching shadow while waiting; the hooked fish while fighting.
  if (state.mode === 'wait' && state.bobber) {
    const b = state.bobber;
    const t = 1 - state.waitT / state.waitTotal;
    const sx = b.x + 150 * (1 - t) * (b.x > 900 ? -1 : 1) * 0.9;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.translate(sx, surfaceY(b.x) + 62 + Math.sin(state.time * 3) * 4);
    ctx.fillStyle = '#0e2438';
    ctx.beginPath(); ctx.ellipse(0, 0, 46, 15, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(70, -17); ctx.lineTo(70, 17); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (state.mode === 'bite' && state.bobber && state.hooked) {
    drawFish(ctx, state.hooked.species, state.bobber.x, surfaceY(state.bobber.x) + 34, 62, -1, { time: state.time, tilt: -0.35 });
  }
  if (state.mode === 'fight' && state.fight) {
    const f = state.fight;
    const size = 52 + Math.min(46, f.kg * 7);
    drawFish(ctx, f.species, f.fishX, f.fishY, size, -1, {
      time: state.time, surging: f.surgeState !== 'calm',
      tilt: Math.sin(state.time * (f.surgeState === 'surge' ? 13 : 6)) * 0.16,
    });
  }

  drawPier(ctx, state, pal);
  const tip = drawAnglerAndRod(ctx, state);
  drawLine(ctx, state, tip);

  if (state.bobber && (state.mode === 'fly' || state.mode === 'wait' || state.mode === 'bite')) {
    const b = state.bobber;
    const dip = state.mode === 'bite' ? 1.6 : state.dip;
    drawBobber(ctx, b.x, b.y, state.time, dip);
  }
  if (state.mode === 'bite' && state.bobber) {
    const b = state.bobber;
    const frac = Math.max(0, state.biteT / state.biteWindow);
    ctx.strokeStyle = '#ff5a46';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(b.x, surfaceY(b.x) - 66, 30, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff5a46';
    ctx.font = '800 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', b.x, surfaceY(b.x) - 44);
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('STRIKE!', b.x, surfaceY(b.x) - 112);
  }

  // Ripples and splash particles.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(220,244,255,${0.55 * (1 - r.t / 1.4)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, r.r, r.r * 0.3, 0, 0, 6.29); ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (state.mode !== 'title') drawHud(ctx, state);
  if (state.mode === 'charge') drawPowerMeter(ctx, state);
  if (state.mode === 'fight' && state.fight) drawFightBars(ctx, state);
  if (state.mode === 'caught') drawCaughtCard(ctx, state);
  drawMessage(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.overlay === 'log') drawLog(ctx, state);
  if (state.overlay === 'shop') drawShop(ctx, state);
  if (state.overlay === 'pause') {
    ctx.fillStyle = 'rgba(6,12,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText('Paused', W / 2, 330);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(`P / Esc to resume · M sound ${isMuted() ? 'off' : 'on'} · R restart evening`, W / 2, 378);
  }
  if (state.mode === 'end') drawEnd(ctx, state);
  drawHint(ctx, state);
}
