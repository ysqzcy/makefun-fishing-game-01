// All art is drawn in code: a dusk that deepens into night, layered water
// with fish shadows under it, the pier, the angler, and ten fish that each
// look like themselves. No images, no fonts beyond the system stack.

import { W, H, ZONES, surfaceY, dayFrac, rodTip, DECK_Y } from './world.js';

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

// Sky keyframes: golden dusk -> violet late -> lantern night.
const SKY = [
  { at: 0, top: '#3a5a8c', mid: '#e88a5a', low: '#ffd9a0', waterTop: '#4a7d9c', waterDeep: '#1d3d56' },
  { at: 0.5, top: '#2c3566', mid: '#b85a7a', low: '#f2a56b', waterTop: '#35597e', waterDeep: '#16283f' },
  { at: 1, top: '#10182e', mid: '#2c2a52', low: '#6a4a6e', waterTop: '#1e3654', waterDeep: '#0b1626' },
];

export function palette(state) {
  const f = dayFrac(state);
  const [a, b] = f < 0.5 ? [SKY[0], SKY[1]] : [SKY[1], SKY[2]];
  const t = f < 0.5 ? f * 2 : (f - 0.5) * 2;
  const out = {};
  for (const k of ['top', 'mid', 'low', 'waterTop', 'waterDeep']) out[k] = mix(a[k], b[k], t);
  out.night = f;
  return out;
}

export function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.62, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 372);

  // Stars come out as the light goes.
  if (pal.night > 0.35) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.4 + i));
      ctx.globalAlpha = (pal.night - 0.35) * 1.4 * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun sinking, moon rising to take its place.
  const sunY = 250 + pal.night * 150;
  if (sunY < 385) {
    const glow = ctx.createRadialGradient(1010, sunY, 8, 1010, sunY, 150);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(830, sunY - 170, 360, 340);
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath(); ctx.arc(1010, sunY, 34, 0, 6.29); ctx.fill();
  }
  const moonY = 300 - pal.night * 190;
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath(); ctx.arc(170, moonY, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = pal.top;
  ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.arc(182, moonY - 7, 20, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 1;

  // Drifting cloud bands.
  ctx.fillStyle = 'rgba(255,225,205,0.35)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 330 + state.time * (4 + i)) % (W + 320)) - 160;
    const cy = 56 + i * 44;
    for (const [dx, dy, r] of [[0, 0, 46], [52, 8, 34], [-54, 10, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.42, 0, 0, 6.29); ctx.fill();
    }
  }

  // Far headlands, two depths, and the cove lighthouse.
  ctx.fillStyle = mix('#5a4a72', '#141c30', pal.night);
  ctx.beginPath();
  ctx.moveTo(0, 372); ctx.lineTo(0, 300); ctx.quadraticCurveTo(220, 238, 430, 318);
  ctx.quadraticCurveTo(640, 372, 860, 330); ctx.quadraticCurveTo(1080, 268, 1280, 330);
  ctx.lineTo(1280, 372); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#3d3358', '#0d1424', pal.night);
  ctx.beginPath();
  ctx.moveTo(0, 380); ctx.lineTo(0, 344); ctx.quadraticCurveTo(300, 292, 560, 356);
  ctx.quadraticCurveTo(900, 392, 1280, 348); ctx.lineTo(1280, 380); ctx.closePath(); ctx.fill();

  const lx = 1186, ly = 252;
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.moveTo(lx - 13, ly + 92); ctx.lineTo(lx - 8, ly); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx + 13, ly + 92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(lx - 10, ly + 26, 20, 15); ctx.fillRect(lx - 11.5, ly + 58, 23, 15);
  ctx.fillStyle = '#2c2c3a';
  ctx.fillRect(lx - 9, ly - 14, 18, 14);
  const lampGlow = 0.35 + pal.night * 0.65;
  const lg = ctx.createRadialGradient(lx, ly - 7, 2, lx, ly - 7, 90);
  lg.addColorStop(0, `rgba(255,230,160,${0.9 * lampGlow})`);
  lg.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 95, ly - 102, 190, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lx, ly - 7, 5.5, 0, 6.29); ctx.fill();
}

export function drawWater(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 330, 0, H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 348, W, H - 348);

  // Sun / lantern glitter path on the surface.
  ctx.save();
  ctx.globalAlpha = 0.32 - pal.night * 0.16;
  ctx.fillStyle = '#ffd9a0';
  for (let i = 0; i < 30; i++) {
    const y = 356 + i * 7.4;
    const spread = 26 + i * 3.4;
    const x = 1010 + Math.sin(i * 12.9898 + state.time * 1.7) * spread;
    ctx.fillRect(x, y, 14 + (i % 5) * 7, 2.4);
  }
  ctx.restore();

  // Moving surface wavelets.
  ctx.strokeStyle = 'rgba(220,240,255,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = 372 + row * 38;
    ctx.beginPath();
    for (let x = 430; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.045 + state.time * 2 + row * 1.7) * 2.6;
      if (x === 430) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Underwater: ambient fish shadows drifting in the deep.
  for (const a of state.ambient) {
    const y = surfaceY(a.x) + a.y * 0.72;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.translate(a.x, y + Math.sin(state.time * 2 + a.phase) * 5);
    ctx.scale(a.dir, 1);
    ctx.fillStyle = '#0e2438';
    fishSilhouette(ctx, a.size);
    ctx.restore();
  }

  // Kelp and rocks on the cove floor.
  ctx.strokeStyle = 'rgba(46,110,86,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = 520 + i * 56 + (i % 3) * 13;
    const sway = Math.sin(state.time * 1.3 + i * 1.9) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 52, x + sway * 1.7, H - 96 - (i % 4) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,34,50,0.9)';
  for (const [x, r] of [[600, 42], [830, 56], [1090, 48], [1240, 60]]) {
    ctx.beginPath(); ctx.ellipse(x, H + 6, r, r * 0.42, 0, 0, 6.29); ctx.fill();
  }
}

function fishSilhouette(ctx, size) {
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(-size * 0.3, -size * 0.42, size * 0.55, -size * 0.18);
  ctx.quadraticCurveTo(size, 0, size * 0.55, size * 0.18);
  ctx.quadraticCurveTo(-size * 0.3, size * 0.42, -size, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.9, 0); ctx.lineTo(-size * 1.45, -size * 0.42); ctx.lineTo(-size * 1.45, size * 0.42);
  ctx.closePath(); ctx.fill();
}

// One fish, drawn like its species: shape, stripes, spots, whiskers, glow.
// Faces left (toward the pier) unless dir flips it.
export function drawFish(ctx, species, x, y, size, dir = -1, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  const s = size;
  const depth = { slim: 0.34, deep: 0.52, long: 0.3, eel: 0.2 }[species.shape] ?? 0.4;
  const len = species.shape === 'eel' ? 1.7 : species.shape === 'long' ? 1.35 : 1.05;
  const wiggle = Math.sin((opts.time ?? 0) * 9) * 0.12;

  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.7);
    g.addColorStop(0, 'rgba(255,220,130,0.55)');
    g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-s * 1.8, -s * 1.8, s * 3.6, s * 3.6);
  }
  if (opts.surging) {
    ctx.strokeStyle = 'rgba(255,90,70,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, s * len * 1.12, s * depth * 1.5, 0, 0, 6.29); ctx.stroke();
  }

  // Tail, wagging.
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(-s * len * 0.92, 0);
  ctx.rotate(wiggle);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-s * 0.52, -s * depth * 1.05); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.52, s * depth * 1.05);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -s * depth, 0, s * depth);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-s * len, 0);
  ctx.quadraticCurveTo(-s * len * 0.25, -s * depth * 1.25, s * len * 0.45, -s * depth * 0.72);
  ctx.quadraticCurveTo(s * len * 1.02, -s * depth * 0.2, s * len, 0);
  ctx.quadraticCurveTo(s * len * 1.02, s * depth * 0.24, s * len * 0.45, s * depth * 0.78);
  ctx.quadraticCurveTo(-s * len * 0.25, s * depth * 1.2, -s * len, 0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (species.stripes) {
    ctx.fillStyle = 'rgba(60,40,20,0.4)';
    for (let i = 0; i < species.stripes; i++) {
      ctx.fillRect(-s * len * 0.55 + i * s * 0.34, -s * depth * 1.3, s * 0.15, s * depth * 2.6);
    }
  }
  if (species.spots) {
    ctx.fillStyle = 'rgba(40,50,60,0.45)';
    for (let i = 0; i < 16; i++) {
      const px = -s * len * 0.8 + ((i * 37) % 100) / 100 * s * len * 1.6;
      const py = -s * depth * 0.7 + ((i * 53) % 100) / 100 * s * depth * 1.3;
      ctx.beginPath(); ctx.arc(px, py, s * 0.055, 0, 6.29); ctx.fill();
    }
  }
  if (species.patches) {
    ctx.fillStyle = '#d94f30';
    for (const [px, py, r] of [[-0.45, -0.2, 0.3], [0.1, 0.18, 0.36], [0.55, -0.28, 0.24]]) {
      ctx.beginPath(); ctx.ellipse(px * s, py * s, r * s, r * s * 0.62, 0.5, 0, 6.29); ctx.fill();
    }
  }
  if (species.plates) {
    ctx.strokeStyle = 'rgba(230,220,255,0.5)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-s * len * 0.6 + i * s * 0.36, 0, s * depth * 0.72, -1.1, 1.1);
      ctx.stroke();
    }
  }
  // Gill curve and lateral line.
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * len * 0.52, 0, s * depth * 0.78, -1.15, 1.15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * len * 0.9, 0); ctx.quadraticCurveTo(0, s * depth * 0.16, s * len * 0.8, 0); ctx.stroke();
  ctx.restore();

  // Dorsal + pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * depth * 0.95);
  ctx.quadraticCurveTo(s * 0.05, -s * depth * 1.75, s * 0.42, -s * depth * 0.8);
  ctx.quadraticCurveTo(s * 0.02, -s * depth * 0.66, -s * 0.34, -s * depth * 0.95);
  ctx.fill();
  ctx.save();
  ctx.translate(s * len * 0.34, s * depth * 0.4);
  ctx.rotate(0.6 + wiggle);
  ctx.beginPath(); ctx.ellipse(0, s * 0.14, s * 0.11, s * 0.26, 0, 0, 6.29); ctx.fill();
  ctx.restore();

  if (species.whiskers) {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.2;
    for (const dy of [-0.12, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(s * len * 0.94, dy * s);
      ctx.quadraticCurveTo(s * len * 1.22, dy * s * 1.8, s * len * 1.34, dy * s * 2.6);
      ctx.stroke();
    }
  }
  // Eye and mouth.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s * len * 0.72, -s * depth * 0.34, s * 0.11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(s * len * 0.75, -s * depth * 0.34, s * 0.06, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * len * 0.9, s * depth * 0.18, s * 0.11, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

export function drawZoneMarkers(ctx, state) {
  ctx.textAlign = 'center';
  ZONES.forEach((zone, i) => {
    const y = surfaceY(zone.ringX);
    const selected = state.spot === i && (state.mode === 'aim' || state.mode === 'charge' || state.mode === 'title');
    // Sweet-spot ring, pulsing.
    const pulse = 1 + Math.sin(state.time * 3.2) * 0.08;
    ctx.strokeStyle = selected ? 'rgba(255,211,78,0.95)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 3.4 : 2;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(zone.ringX, y + 4, 46 * pulse, 13 * pulse, 0, 0, 6.29);
    ctx.stroke();
    ctx.setLineDash([]);
    // Buoy.
    ctx.fillStyle = selected ? '#ffd34e' : '#d96a4f';
    ctx.beginPath(); ctx.arc(zone.x0 + 14, surfaceY(zone.x0 + 14) + Math.sin(state.time * 2.4 + i) * 3, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(zone.x0 + 7, surfaceY(zone.x0 + 14) - 3 + Math.sin(state.time * 2.4 + i) * 3, 14, 5);
    // Name plate.
    ctx.font = '700 19px system-ui, sans-serif';
    const label = `${i + 1} · ${zone.name}`;
    const wdt = ctx.measureText(label).width + 22;
    ctx.fillStyle = selected ? 'rgba(20,32,52,0.88)' : 'rgba(20,32,52,0.55)';
    roundRect(ctx, zone.ringX - wdt / 2, y - 52, wdt, 30, 9);
    ctx.fill();
    ctx.fillStyle = selected ? '#ffd34e' : '#d7e6f2';
    ctx.fillText(label, zone.ringX, y - 31);
  });
  // Reeds in the shallows.
  ctx.strokeStyle = 'rgba(74,140,96,0.9)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 556 + i * 17;
    const sway = Math.sin(state.time * 1.6 + i * 1.3) * 6;
    ctx.beginPath();
    ctx.moveTo(x, surfaceY(x) + 46);
    ctx.quadraticCurveTo(x + sway * 0.4, surfaceY(x) - 26, x + sway, surfaceY(x) - 58 - (i % 3) * 12);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5a3a';
      ctx.beginPath(); ctx.ellipse(x + sway, surfaceY(x) - 66 - (i % 3) * 12, 5, 13, sway * 0.02, 0, 6.29); ctx.fill();
    }
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPier(ctx, state, pal) {
  // Posts down into the water.
  ctx.fillStyle = '#4a3826';
  for (const x of [36, 150, 264, 378, 438]) ctx.fillRect(x, DECK_Y, 20, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const x of [36, 150, 264, 378, 438]) ctx.fillRect(x, DECK_Y + 92, 20, 5);
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7d5c3d' : '#8a6845';
    ctx.fillRect(-6, DECK_Y - 16 + (i % 2) * 2, 472, 17);
    ctx.fillStyle = 'rgba(40,26,14,0.55)';
    ctx.fillRect(i * 54, DECK_Y - 16, 3, 17);
  }
  ctx.fillStyle = '#5d4430';
  ctx.fillRect(-6, DECK_Y + 1, 472, 12);

  // Tackle crate and the catch basket, fish tails poking out.
  ctx.fillStyle = '#6a4f33';
  ctx.fillRect(96, DECK_Y - 52, 74, 38);
  ctx.strokeStyle = '#46331f'; ctx.lineWidth = 3;
  ctx.strokeRect(96, DECK_Y - 52, 74, 38);
  ctx.beginPath(); ctx.moveTo(96, DECK_Y - 33); ctx.lineTo(170, DECK_Y - 33); ctx.stroke();
  const inBasket = state.catches.filter((c) => !c.sold).length;
  ctx.fillStyle = '#a87c4f';
  ctx.beginPath();
  ctx.moveTo(196, DECK_Y - 44); ctx.lineTo(262, DECK_Y - 44); ctx.lineTo(252, DECK_Y - 12); ctx.lineTo(206, DECK_Y - 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,62,34,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(199 + i * 2, DECK_Y - 36 + i * 9); ctx.lineTo(259 - i * 2, DECK_Y - 36 + i * 9); ctx.stroke(); }
  if (inBasket > 0) {
    ctx.fillStyle = '#8fb8c9';
    for (let i = 0; i < Math.min(4, inBasket); i++) {
      const tx = 210 + i * 13;
      ctx.beginPath();
      ctx.moveTo(tx, DECK_Y - 42); ctx.lineTo(tx - 7, DECK_Y - 62 - (i % 2) * 7); ctx.lineTo(tx + 8, DECK_Y - 60 - (i % 2) * 5);
      ctx.closePath(); ctx.fill();
    }
  }

  // The pier lantern, brighter as night comes.
  const lx = 64, ly = DECK_Y - 168;
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(lx - 4, ly, 8, 168);
  ctx.fillRect(lx - 4, ly, 44, 7);
  const glowA = 0.25 + pal.night * 0.75;
  const g = ctx.createRadialGradient(lx + 38, ly + 24, 3, lx + 38, ly + 24, 150);
  g.addColorStop(0, `rgba(255,214,130,${0.75 * glowA})`);
  g.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = g;
  ctx.fillRect(lx - 115, ly - 125, 310, 310);
  ctx.fillStyle = '#2c2c3a';
  ctx.fillRect(lx + 26, ly + 8, 24, 32);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lx + 30, ly + 13, 16, 22);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(lx + 38, ly + 25, 4.4, 7.5, 0, 0, 6.29); ctx.fill();
}

export function drawAnglerAndRod(ctx, state) {
  const tip = rodTip(state);
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const hip = { x: 330, y: DECK_Y - 66 + bob };
  const shoulder = { x: 338, y: DECK_Y - 118 + bob };

  // Legs and boots.
  ctx.strokeStyle = '#33415c';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(318, DECK_Y - 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hip.x + 6, hip.y); ctx.lineTo(352, DECK_Y - 18); ctx.stroke();
  ctx.fillStyle = '#26303f';
  ctx.fillRect(302, DECK_Y - 20, 30, 11);
  ctx.fillRect(340, DECK_Y - 20, 30, 11);

  // Coat.
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 17, shoulder.y - 6);
  ctx.quadraticCurveTo(shoulder.x + 20, shoulder.y - 10, shoulder.x + 17, shoulder.y + 26);
  ctx.lineTo(hip.x + 19, hip.y + 14);
  ctx.lineTo(hip.x - 18, hip.y + 14);
  ctx.quadraticCurveTo(shoulder.x - 20, shoulder.y + 24, shoulder.x - 17, shoulder.y - 6);
  ctx.fill();
  ctx.fillStyle = '#a84a2e';
  ctx.fillRect(shoulder.x - 2, shoulder.y, 5, 58);

  // Head, hat, scarf.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(shoulder.x + 4, shoulder.y - 26, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3d5a73';
  ctx.beginPath(); ctx.ellipse(shoulder.x + 4, shoulder.y - 38, 27, 7, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(shoulder.x + 2, shoulder.y - 40, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd34e';
  ctx.fillRect(shoulder.x - 13, shoulder.y - 44, 30, 5);
  ctx.strokeStyle = '#7ac7a8';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(shoulder.x - 8, shoulder.y - 10); ctx.quadraticCurveTo(shoulder.x - 26, shoulder.y + 14 + Math.sin(state.time * 2.6) * 4, shoulder.x - 20, shoulder.y + 34); ctx.stroke();
  ctx.fillStyle = '#26303f';
  ctx.beginPath(); ctx.arc(shoulder.x + 13, shoulder.y - 27, 2.4, 0, 6.29); ctx.fill();

  // Arms to the rod handle.
  const hand = tip.hand;
  ctx.strokeStyle = '#c95f3d';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulder.x + 8, shoulder.y + 6); ctx.quadraticCurveTo(shoulder.x + 26, shoulder.y + 34, hand.x - 16, hand.y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulder.x + 4, shoulder.y + 10); ctx.quadraticCurveTo(shoulder.x + 30, shoulder.y + 22, hand.x, hand.y); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 16, hand.y + 16, 6, 0, 6.29); ctx.fill();

  // Rod, bent under load.
  ctx.strokeStyle = '#5d4430';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 34, hand.y + 30);
  ctx.quadraticCurveTo(hand.x + 66, hand.y - 66 + tip.bend * 0.5, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6845';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(hand.x + 40, hand.y - 40 + tip.bend * 0.34);
  ctx.quadraticCurveTo(hand.x + 96, hand.y - 92 + tip.bend * 0.7, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9d4dd';
  ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 13, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a6a78';
  ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 13, 4, 0, 6.29); ctx.fill();
  if (state.mode === 'fight' && state.fight?.reeling) {
    const a = state.time * 22;
    ctx.strokeStyle = '#e8f2f8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hand.x - 4, hand.y + 13); ctx.lineTo(hand.x - 4 + Math.cos(a) * 13, hand.y + 13 + Math.sin(a) * 13); ctx.stroke();
  }
  return tip;
}

// The line from rod tip to bobber or fish, sagging when slack, singing
// straight (and red) when the tension budget is nearly spent.
export function drawLine(ctx, state, tip) {
  let target = null;
  if (state.mode === 'fly' || state.mode === 'wait' || state.mode === 'bite') {
    if (state.bobber) target = { x: state.bobber.x, y: state.bobber.y };
  } else if (state.mode === 'fight' && state.fight) {
    target = { x: state.fight.fishX - 30, y: state.fight.fishY - 8 };
  } else if (state.mode === 'aim' || state.mode === 'charge' || state.mode === 'title') {
    target = { x: tip.x + 6, y: tip.y + 44 + Math.sin(state.time * 2.2) * 4 };
  }
  if (!target) return;
  const tension = state.mode === 'fight' ? state.fight.tension : 0;
  const sag = state.mode === 'fight' ? Math.max(2, 34 - tension * 0.34) : 26;
  ctx.strokeStyle = tension > 72 ? 'rgba(255,96,80,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = tension > 72 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (state.mode === 'aim' || state.mode === 'charge' || state.mode === 'title') {
    drawBobber(ctx, target.x, target.y + 8, state.time);
  }
}

export function drawBobber(ctx, x, y, time, dip = 0) {
  const yy = y + Math.sin(time * 3.1) * 2.4 + dip * 9;
  ctx.fillStyle = '#e84f4f';
  ctx.beginPath(); ctx.arc(x, yy, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, yy, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#2c2c3a';
  ctx.fillRect(x - 1.6, yy - 17, 3.2, 9);
  ctx.fillStyle = '#ffd34e';
  ctx.beginPath(); ctx.arc(x, yy - 18, 3.6, 0, 6.29); ctx.fill();
}
