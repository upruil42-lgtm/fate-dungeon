const active = [];

// ?fast=1 时全局加速（自动化测试 / 急性子玩家）；Node 无 location，需守卫
const SPEED = typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('fast') === '1' ? 0.25 : 1;

export const Ease = {
  linear: t => t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  outQuart: t => 1 - Math.pow(1 - t, 4),
  inCubic: t => t * t * t,
  inQuad: t => t * t,
  outBack: t => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outElastic: t => {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }
};

export function tween(opts) {
  const tw = {
    dur: 300, delay: 0, ease: Ease.outCubic,
    onUpdate: null, onComplete: null,
    ...opts, elapsed: 0, done: false
  };
  tw.dur *= SPEED;
  tw.delay *= SPEED;
  active.push(tw);
  return tw;
}

export function updateTweens(dt) {
  for (let i = active.length - 1; i >= 0; i--) {
    const tw = active[i];
    if (tw.done) { active.splice(i, 1); continue; }
    tw.elapsed += dt;
    if (tw.elapsed < tw.delay) continue;
    const raw = Math.min(1, (tw.elapsed - tw.delay) / tw.dur);
    const k = tw.ease(raw);
    if (tw.onUpdate) tw.onUpdate(k, raw);
    if (raw >= 1) {
      tw.done = true;
      if (tw.onComplete) tw.onComplete();
      active.splice(i, 1);
    }
  }
}

export const sleep = ms => new Promise(r => setTimeout(r, ms * SPEED));

export function lerp(a, b, t) { return a + (b - a) * t; }

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick(arr, rand = Math.random) {
  return arr[Math.floor(rand() * arr.length)];
}

export function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
