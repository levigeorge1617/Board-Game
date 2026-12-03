// Music: the two original tracks, looped. SFX: tiny synthesized blips (no extra files).
import menuUrl from './assets/audio/menu-loop.mp3?url';
import waitUrl from './assets/audio/waiting.mp3?url';

type Track = 'menu' | 'wait' | null;
const KEY = 'ff.sound';

class Audio {
  enabled = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
  private tracks: Record<'menu' | 'wait', HTMLAudioElement>;
  private want: Track = null;
  private unlocked = false;
  private ctx: AudioContext | null = null;

  constructor() {
    const mk = (src: string, vol: number) => {
      const a = new window.Audio(src);
      a.loop = true; a.preload = 'auto'; a.volume = vol;
      return a;
    };
    this.tracks = { menu: mk(menuUrl, 0.55), wait: mk(waitUrl, 0.45) };
    // Browsers only allow sound after the first tap.
    const unlock = () => {
      this.unlocked = true;
      this.ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
      this.ctx.resume();
      this.sync();
    };
    window.addEventListener('pointerdown', unlock, { once: true, capture: true });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.pauseAll() : this.sync()));
  }

  music(t: Track) { this.want = t; this.sync(); }

  toggle() {
    this.enabled = !this.enabled;
    try { localStorage.setItem(KEY, this.enabled ? 'on' : 'off'); } catch {}
    this.sync();
    return this.enabled;
  }

  private pauseAll() { Object.values(this.tracks).forEach(a => a.pause()); }

  private sync() {
    if (!this.unlocked) return;
    for (const [name, a] of Object.entries(this.tracks)) {
      if (this.enabled && name === this.want) {
        if (a.paused) a.play().catch(() => {});
      } else if (!a.paused) {
        a.pause();
        if (name === 'wait') a.currentTime = 0;
      }
    }
  }

  // --- SFX ---
  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, slide = 0, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  tap() { this.tone(660, 0.06, 'triangle', 0.1); }
  flip() { this.tone(300, 0.18, 'sawtooth', 0.06, 500); }
  lock() { this.tone(180, 0.09, 'square', 0.12); this.tone(120, 0.14, 'square', 0.1, 0, 0.08); }
  tick() { this.tone(1200, 0.04, 'square', 0.05); }
  truth() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, 0, i * 0.09)); }
  fib() { this.tone(400, 0.5, 'sawtooth', 0.1, -260); this.tone(410, 0.5, 'sawtooth', 0.07, -270, 0.05); }
  drum() { for (let i = 0; i < 10; i++) this.tone(90 + Math.random() * 30, 0.07, 'triangle', 0.18, -30, i * 0.07); }
  fanfare() { [392, 523, 659, 784, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'square', 0.08, 0, i * 0.13)); }
}

export const audio = new Audio();
