// Bộ máy dùng chung cho 100 trò chơi.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function polar(i, k, rx = 38, ry = 38, cx = 50, cy = 50, start = -90) {
  const a = ((start + (i * 360) / k) * Math.PI) / 180;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
}

export const bar = (html = '') => `<div class="g-bar">${html}</div>`;
export const button = (label, cls = 'g-btn-primary', attrs = '') => `<button class="g-btn ${cls}" type="button" ${attrs}>${label}</button>`;
export const starSvg = (size = 22) => `<svg class="star-ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.8 5.9 6.4.9-4.7 4.5 1.1 6.4-5.6-3-5.6 3 1.1-6.4L3 9.4l6.4-.9z" fill="currentColor"/></svg>`;
export const dieFace = (v) => {
  const dots = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[v] || [4];
  return `<span class="die-face" aria-label="${v} chấm">${Array.from({ length: 9 }, (_, i) => `<i class="${dots.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
};

/**
 * Tạo ngữ cảnh cho một trò chơi.
 * Mọi hẹn giờ, sự kiện đều được dọn sạch khi đổi trò hoặc khi đã có người thắng.
 */
export function makeCtx({ stage, candidates, numbers, finish, sound }) {
  let disposed = false;
  let done = false;
  const timers = new Set();
  const intervals = new Set();
  const rafs = new Set();
  const listeners = [];
  let soundFn = sound;

  const ctx = {
    stage,
    candidates,
    numbers,
    n: candidates.length,
    get disposed() { return disposed; },
    get finished() { return done; },
    sound(name, arg) { if (!disposed) soundFn?.(name, arg); },
    finish(indices) {
      if (disposed || done) return;
      done = true;
      const arr = (Array.isArray(indices) ? indices : [indices]).filter((i) => Number.isInteger(i) && i >= 0 && i < candidates.length);
      if (!arr.length) return;
      finish([...new Set(arr)]);
    },
    later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
      timers.add(id);
      return id;
    },
    every(fn, ms) {
      const id = setInterval(() => { if (!disposed) fn(); }, ms);
      intervals.add(id);
      return id;
    },
    raf(fn) {
      let id = 0;
      let last = performance.now();
      const loop = (now) => {
        if (disposed) { rafs.delete(id); return; }
        const dt = Math.min(64, now - last); last = now;
        const keep = fn(now, dt);
        if (keep === false) { rafs.delete(id); return; }
        id = requestAnimationFrame(loop);
        rafs.add(id);
      };
      id = requestAnimationFrame(loop);
      rafs.add(id);
      return id;
    },
    on(el, ev, fn, opts) {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      listeners.push([el, ev, fn, opts]);
      return el;
    },
    ri(n = candidates.length) { return Math.floor(Math.random() * n); },
    shuffle(a) { return shuffleArray(a); },
    finalists(k) {
      const idx = candidates.map((_, i) => i);
      if (idx.length <= k) return { names: [...candidates], orig: idx };
      const pick = shuffleArray(idx).slice(0, k);
      return { names: pick.map((i) => candidates[i]), orig: pick };
    },
    numbersFor(fin) { return fin.orig.map((i) => numbers[i]); },
    setSound(fn) { soundFn = fn; },
    rawSound(name, arg) { soundFn?.(name, arg); },
  };

  return {
    ctx,
    dispose() {
      disposed = true;
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      rafs.forEach(cancelAnimationFrame);
      timers.clear(); intervals.clear(); rafs.clear();
      listeners.forEach(([el, ev, fn, opts]) => el.removeEventListener(ev, fn, opts));
      listeners.length = 0;
    },
  };
}

/** Chèn CSS động dùng chung (nếu chưa có). */
export function injectOnce(id, css) {
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id; s.textContent = css;
  document.head.appendChild(s);
}
