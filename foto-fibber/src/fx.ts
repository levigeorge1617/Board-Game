// Visual fanfare: confetti, screen shake, flash, number count-ups.
// Everything respects the "Reduce motion" setting.
import { settings } from './settings';

const calm = () => settings.reduceMotion;

/** Shake the whole app. Intensity 1..3. */
export function shake(el: HTMLElement, level = 1, ms = 400) {
  if (calm()) return;
  el.style.setProperty('--shake', `${level * 3}px`);
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), ms);
}

/** Full-screen colour flash (the stamp landing). */
export function flash(color = '#fff') {
  if (calm()) return;
  const d = document.createElement('div');
  d.className = 'flash'; d.style.background = color;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 600);
}

/** Confetti burst from a point (defaults to upper middle). */
export function confetti(opts: { colors?: string[]; count?: number; x?: number; y?: number; spread?: number } = {}) {
  if (calm()) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext('2d')!;
  g.scale(dpr, dpr);
  const colors = opts.colors ?? ['#ff3d6e', '#19b36b', '#e6dc17', '#2fa8ff', '#b04dff', '#fff'];
  const ox = (opts.x ?? 0.5) * W, oy = (opts.y ?? 0.35) * H, spread = opts.spread ?? 1;
  const bits = Array.from({ length: opts.count ?? 140 }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3 * spread;
    const v = 7 + Math.random() * 11;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      c: colors[Math.floor(Math.random() * colors.length)], shape: Math.random() < 0.25 ? 1 : 0,
    };
  });
  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    g.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.vy += 0.32; b.vx *= 0.985; b.vy *= 0.985;
      b.x += b.vx; b.y += b.vy; b.r += b.vr;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r);
      g.globalAlpha = Math.max(0, 1 - t / 2600);
      g.fillStyle = b.c;
      if (b.shape) { g.beginPath(); g.arc(0, 0, b.w / 2.4, 0, Math.PI * 2); g.fill(); }
      else g.fillRect(-b.w / 2, -b.h / 2 * Math.abs(Math.cos(b.r * 2)), b.w, b.h * Math.abs(Math.cos(b.r * 2)) + 1);
      g.restore();
    }
    if (t < 2700) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/** Count a number up inside an element, calling onStep for each increment (for coin sounds). */
export function countUp(el: HTMLElement, from: number, to: number, stepMs = 120, onStep?: (i: number) => void) {
  if (to <= from) { el.textContent = String(to); return; }
  if (calm()) stepMs = Math.min(stepMs, 40);
  let v = from, i = 0;
  const step = () => {
    if (!el.isConnected) return;
    v++; el.textContent = String(v);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    onStep?.(i++);
    if (v < to) setTimeout(step, stepMs);
  };
  setTimeout(step, stepMs);
}
