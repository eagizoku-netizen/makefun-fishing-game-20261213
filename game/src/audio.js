// audio.js — every sound is synthesised with WebAudio; no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.06, 1400); },
  plop() { tone(320, 0.18, 'sine', 0.10, 90); noise(0.12, 0.05, 700); },
  nibble() { tone(660, 0.07, 'triangle', 0.05); },
  bite() { tone(880, 0.12, 'square', 0.06); tone(1174, 0.16, 'square', 0.06, null, 0.1); },
  hook() { noise(0.15, 0.09, 2000); tone(520, 0.14, 'triangle', 0.1, 780); },
  reelTick() { tone(1400, 0.03, 'square', 0.018); },
  surge() { tone(196, 0.3, 'sawtooth', 0.05, 147); },
  splash() { noise(0.4, 0.1, 600); },
  snap() { noise(0.08, 0.14, 3000); tone(1200, 0.25, 'sawtooth', 0.05, 200); },
  escape() { tone(392, 0.35, 'triangle', 0.08, 196); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.09)); },
  coin() { tone(1568, 0.09, 'square', 0.045); tone(2093, 0.18, 'square', 0.045, null, 0.07); },
  buy() { tone(784, 0.12, 'triangle', 0.09); tone(1046, 0.2, 'triangle', 0.09, null, 0.09); },
  denied() { tone(220, 0.18, 'square', 0.05, 185); },
  dayEnd() { [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, null, i * 0.14)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, null, i * 0.16)); },
};
