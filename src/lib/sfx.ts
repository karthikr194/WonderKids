import { isSoundEnabled } from './speech';

let ctx: AudioContext | null = null;
const audio = () => {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const play = (fn: () => void) => { if (isSoundEnabled()) { try { fn(); } catch { /* audio is optional */ } } };

function noiseBurst(dur = 0.12, gain = 0.25) {
  const c = audio();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = gain;
  src.buffer = buf;
  src.connect(g).connect(c.destination);
  src.start();
}

export const sfx = {
  pop: () => play(() => { noiseBurst(0.09, 0.3); tone(880, 0, 0.06, 'square', 0.04); }),
  boing: () => play(() => { tone(220, 0, 0.1, 'sine', 0.12); tone(330, 0.07, 0.12, 'sine', 0.1); }),
  tap: () => play(() => tone(660, 0, 0.08, 'triangle', 0.08)),
  correct: () => play(() => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.22); }),
  wrong: () => play(() => { tone(260, 0, 0.18, 'triangle', 0.1); tone(220, 0.14, 0.22, 'triangle', 0.1); }),
  win: () => play(() => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.2))),
  sticker: () => play(() => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.25))),
};
