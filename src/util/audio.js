let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() { ac(); }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.15, slideTo = null, delay = 0) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.12, freq = 1200, q = 1, delay = 0) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

export function sfx(name) {
  switch (name) {
    case 'click':   tone(520, 0.06, 'triangle', 0.06); break;
    case 'card':    noise(0.12, 0.07, 2600, 1.2); tone(700, 0.08, 'triangle', 0.05); break;
    case 'hit':     noise(0.16, 0.16, 900, 0.8); tone(160, 0.14, 'square', 0.06, 70); break;
    case 'hurt':    noise(0.2, 0.18, 420, 0.7); tone(110, 0.22, 'sawtooth', 0.07, 55); break;
    case 'block':   tone(320, 0.1, 'sine', 0.07, 480); break;
    case 'dice':    noise(0.07, 0.09, 3200, 2.5); break;
    case 'land':    noise(0.1, 0.11, 700, 1.6); tone(140, 0.08, 'sine', 0.05, 90); break;
    case 'poison':  tone(240, 0.18, 'sine', 0.06, 150); break;
    case 'seal':    tone(180, 0.3, 'sawtooth', 0.06, 80); break;
    case 'win':     [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, null, i * 0.09)); break;
    case 'lose':    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.14)); break;
    case 'reward':  [659, 880].forEach((f, i) => tone(f, 0.2, 'triangle', 0.07, null, i * 0.08)); break;
  }
}
