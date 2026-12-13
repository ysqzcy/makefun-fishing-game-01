// Synthesised sound: every noise is WebAudio, no files. Gentle water,
// a cast whoosh, the bite ding, reel clicks that quicken with tension,
// and a little coin-and-chime when a fish lands in the basket.

let ctx = null;
let muted = false;
let waterGain = null;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  startWater();
  return ctx;
}

export function unlockAudio() { ensure(); }

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Slow filtered noise, breathing like small waves against the pier posts.
function startWater() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waterGain = ctx.createGain();
  waterGain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(waterGain.gain);
  src.connect(filter).connect(waterGain).connect(ctx.destination);
  src.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function splashNoise(dur, freq, gain) {
  if (muted || !ensure()) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}

export const sfx = {
  cast() { splashNoise(0.35, 1400, 0.05); tone(700, 0.3, 'sine', 0.03, 300); },
  plip() { splashNoise(0.18, 900, 0.1); tone(520, 0.16, 'sine', 0.06, 240); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1320, 0.22, 'triangle', 0.14); tone(1760, 0.3, 'triangle', 0.1, null, 0.07); splashNoise(0.25, 1100, 0.12); },
  hook() { tone(440, 0.12, 'square', 0.05, 660); },
  click(tension) { tone(1800 + tension * 14, 0.03, 'square', 0.025); },
  surge() { tone(196, 0.35, 'sawtooth', 0.05, 147); },
  snap() { tone(2400, 0.18, 'square', 0.1, 300); splashNoise(0.3, 700, 0.1); },
  escape() { tone(392, 0.4, 'triangle', 0.08, 262); splashNoise(0.4, 600, 0.08); },
  caught(rare) {
    const notes = rare ? [659, 880, 1109, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.09));
    splashNoise(0.45, 800, 0.12);
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.24, 'square', 0.05, null, 0.08); },
  buy() { tone(784, 0.14, 'triangle', 0.1); tone(1047, 0.22, 'triangle', 0.1, null, 0.09); },
  denied() { tone(220, 0.18, 'square', 0.06, 185); },
  bell() { tone(1047, 1.1, 'sine', 0.09); tone(1568, 0.8, 'sine', 0.04, null, 0.02); },
};
