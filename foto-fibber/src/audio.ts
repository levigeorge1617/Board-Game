// Sound engine (Web Audio).
// - One AudioContext with three volume buses: master → music / sfx.
// - Reliable unlock: browsers only start audio from certain gestures (a touch
//   *release*, click or key), so we keep listening until it actually runs.
// - Music per game phase: the two original tracks plus small procedural loops,
//   crossfaded. Phase → track mapping lives in main.ts.
// - All sound effects are synthesized: no extra files to download.
import menuUrl from './assets/audio/menu-loop.mp3?url';
import waitUrl from './assets/audio/waiting.mp3?url';
import { settings, onSettings } from './settings';

export type Track = 'menu' | 'sneak' | 'describe' | 'tension' | 'celebrate' | null;

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode;
let noiseBuf: AudioBuffer;
const fileBuffers: Partial<Record<'menu' | 'describe', AudioBuffer>> = {};
const FILES = { menu: menuUrl, describe: waitUrl };

function makeCtx() {
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  ctx = new AC({ latencyHint: 'interactive' });
  master = ctx.createGain();
  // Gentle limiter so stacked effects never clip.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
  master.connect(comp).connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  // Decode the music files in the background.
  (Object.keys(FILES) as ('menu' | 'describe')[]).forEach(async k => {
    try {
      const buf = await (await fetch(FILES[k])).arrayBuffer();
      fileBuffers[k] = await ctx!.decodeAudioData(buf);
      if (current === k) startTrack(k);
    } catch { /* missing track: play silence */ }
  });
}

function applyVolumes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  // Perceptual curve: sliders feel linear to the ear.
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.03);
  musicBus.gain.setTargetAtTime(settings.musicVol ** 2 * 0.9, t, 0.05);
  sfxBus.gain.setTargetAtTime(settings.sfxVol ** 2, t, 0.03);
}
onSettings(applyVolumes);

// ---- unlock ---------------------------------------------------------------
const UNLOCK_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];
function unlock() {
  if (!ctx) makeCtx();
  ctx!.resume().then(() => {
    if (ctx!.state !== 'running') return;
    UNLOCK_EVENTS.forEach(e => window.removeEventListener(e, unlock, true));
    if (current && !playing) startTrack(current);
  }).catch(() => {});
}
UNLOCK_EVENTS.forEach(e => window.addEventListener(e, unlock, true));
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  document.hidden ? ctx.suspend() : ctx.resume();
});

// ---- music ----------------------------------------------------------------
let current: Track = null;
let playing: { stop(at: number): void; gain: GainNode; rate?: AudioParam } | null = null;

export function music(t: Track) {
  if (t === current) return;
  current = t;
  if (!ctx || ctx.state !== 'running') return; // starts on unlock
  startTrack(t);
}

function startTrack(t: Track) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (playing) {
    const old = playing;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setValueAtTime(old.gain.gain.value, now);
    old.gain.gain.linearRampToValueAtTime(0, now + 0.6);
    old.stop(now + 0.7);
    playing = null;
  }
  if (!t) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(1, now + 0.5);
  g.connect(musicBus);
  if (t === 'menu' || t === 'describe') {
    const buf = fileBuffers[t];
    if (!buf) return; // still decoding; will start when ready
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true; src.connect(g); src.start(now);
    playing = { gain: g, rate: src.playbackRate, stop: at => { try { src.stop(at); } catch {} } };
  } else {
    // Each song has its own level so phases sound equally loud next to the recorded tracks.
    const lvl = ctx.createGain(); lvl.gain.value = SONGS[t].gain ?? 1; lvl.connect(g);
    const seq = new Sequencer(SONGS[t], lvl);
    playing = { gain: g, stop: at => seq.stop(at) };
  }
}

/** Speed up the current music (used for the last seconds of the clock). */
export function musicRate(r: number) {
  if (ctx && playing?.rate) playing.rate.setTargetAtTime(r, ctx.currentTime, 0.4);
}
/** Duck the music under a big moment (drumroll, fanfare). */
export function duck(level: number, seconds: number) {
  if (!ctx || !playing) return;
  const g = playing.gain.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(level, t + 0.15);
  g.setValueAtTime(level, t + seconds);
  g.linearRampToValueAtTime(1, t + seconds + 0.6);
}

// ---- procedural music -----------------------------------------------------
// Small original loops for phases that don't have a composed track yet.
// Swap any of these for a real recording later: add a file and map it above.
type Voice = (time: number, step: number, out: AudioNode) => void;
interface Song { bpm: number; steps: number; voices: Voice[]; gain?: number; }

const N = (semi: number) => 220 * 2 ** (semi / 12); // A3-relative note helper

class Sequencer {
  private step = 0; private next: number; private timer: number; private stopAt = Infinity;
  constructor(private song: Song, private out: AudioNode) {
    this.next = ctx!.currentTime + 0.05;
    this.timer = window.setInterval(() => this.tick(), 25);
  }
  private tick() {
    const dt = 60 / this.song.bpm / 4; // sixteenth notes
    while (this.next < ctx!.currentTime + 0.12) {
      if (this.next >= this.stopAt) { clearInterval(this.timer); return; }
      for (const v of this.song.voices) v(this.next, this.step, this.out);
      this.step = (this.step + 1) % this.song.steps;
      this.next += dt;
    }
  }
  stop(at: number) { this.stopAt = at; setTimeout(() => clearInterval(this.timer), (at - ctx!.currentTime) * 1000 + 200); }
}

function pluck(out: AudioNode, t: number, f: number, dur = 0.18, vol = 0.25, type: OscillatorType = 'triangle', cutoff = 1800) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), lp = ctx!.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.frequency.value = cutoff;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function noiseHit(out: AudioNode, t: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function kick(out: AudioNode, t: number, vol = 0.7) {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
}

const SONGS: Record<'sneak' | 'tension' | 'celebrate', Song> = {
  // Secret phase (pass the phone, pick a tile, lock in): tiptoeing pizzicato, woodblock, sly bells.
  // Phone speakers play almost nothing below ~300 Hz, so the tune lives in the mid range and the
  // low notes are only a doubling for headphones.
  sneak: {
    bpm: 104, steps: 32, gain: 2.4,
    voices: [
      (t, s, o) => {
        const line = [0, , , 3, , 5, , , 6, , 5, , 3, , , , 0, , , 3, , 5, , , 7, , 6, , 5, , 3, ,][s];
        if (line === undefined) return;
        pluck(o, t, N(line), 0.16, 0.34, 'triangle', 2400);        // the tune (220–390 Hz)
        pluck(o, t, N(line + 12), 0.08, 0.06, 'square', 3000);     // bite, so it cuts through
        pluck(o, t, N(line - 12), 0.18, 0.2, 'triangle', 700);     // bass doubling
      },
      // tiptoe chords on the off-beats
      (t, s, o) => { if (s % 8 === 6) [12, 15, 19].forEach(n => pluck(o, t, N(n + (s >= 16 ? 2 : 0)), 0.07, 0.05, 'square', 2600)); },
      // woodblock
      (t, s, o) => { if (s % 8 === 0 || s === 11 || s === 27) noiseHit(o, t, 0.06, s % 8 ? 0.12 : 0.18, 'bandpass', s % 8 ? 1700 : 1150, 9); },
      // brushed hats
      (t, s, o) => { if (s % 4 === 2) noiseHit(o, t, 0.05, 0.09, 'highpass', 6500); },
      // sly bell answer
      (t, s, o) => { if (s === 14 || s === 30) { pluck(o, t, N(s === 14 ? 15 : 18), 0.6, 0.12, 'sine', 5000); pluck(o, t + 0.09, N(s === 14 ? 19 : 22), 0.5, 0.08, 'sine', 5000); } },
    ],
  },
  // Secret vote: clock ticks, low heartbeat pulse, a question-mark motif.
  tension: {
    bpm: 92, steps: 32, gain: 3.4,
    voices: [
      (t, s, o) => { if (s % 4 === 0) noiseHit(o, t, 0.03, 0.09, 'bandpass', s % 8 ? 2600 : 3400, 8); },
      (t, s, o) => { if (s % 16 === 0 || s % 16 === 3) kick(o, t, 0.35); },
      (t, s, o) => { const b = [0, , , , , , , , 1, , , , , , , , 0, , , , , , , , -1, , , , , , , ,][s]; if (b !== undefined) { pluck(o, t, N(b - 24), 1.6, 0.22, 'sawtooth', 300); pluck(o, t, N(b), 1.4, 0.07, 'sawtooth', 1400); } },
      (t, s, o) => { const m = [, , , , , , , , , , , , 12, , 15, , , , , , , , , , , , , , 13, , 11, ,][s]; if (m !== undefined) pluck(o, t, N(m), 0.6, 0.06, 'sine', 5000); },
    ],
  },
  // Final scores: bouncy major groove.
  celebrate: {
    bpm: 126, steps: 32,
    voices: [
      (t, s, o) => { if (s % 4 === 0) kick(o, t, 0.6); },
      (t, s, o) => { if (s % 8 === 4) noiseHit(o, t, 0.12, 0.18, 'bandpass', 1800, 0.8); },
      (t, s, o) => { if (s % 2 === 1) noiseHit(o, t, 0.03, 0.05, 'highpass', 8000); },
      (t, s, o) => { const b = [3, , 3, , 10, , 3, , 8, , 8, , 15, , 8, , 5, , 5, , 12, , 5, , 10, , 10, , 17, , 12, ,][s]; if (b !== undefined) pluck(o, t, N(b - 12), 0.2, 0.28, 'square', 900); },
      (t, s, o) => { const m = [15, , 19, , 22, , , , 20, , 19, , 15, , , , 17, , 20, , 24, , , , 22, , , , 19, , , ,][s]; if (m !== undefined) pluck(o, t, N(m), 0.3, 0.08, 'triangle', 6000); },
    ],
  },
};

// ---- sound effects --------------------------------------------------------
function ready() { return !!ctx && ctx.state === 'running'; }
function tone(f: number, dur: number, type: OscillatorType = 'square', vol = 0.15, slide = 0, delay = 0) {
  if (!ready()) return;
  const t = ctx!.currentTime + delay;
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur: number, vol: number, type: BiquadFilterType, freq: number, delay = 0, q = 1, sweepTo = 0) {
  if (!ready()) return;
  const t = ctx!.currentTime + delay;
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const chord = (notes: number[], dur: number, type: OscillatorType, vol: number, delay = 0, spread = 0) =>
  notes.forEach((n, i) => tone(N(n), dur, type, vol, 0, delay + i * spread));

export const sfx = {
  tap: () => tone(700, 0.05, 'triangle', 0.12),
  back: () => tone(500, 0.07, 'triangle', 0.1, -150),
  toggle: (on: boolean) => tone(on ? 880 : 520, 0.06, 'triangle', 0.12),
  whoosh: () => noise(0.35, 0.25, 'bandpass', 400, 0, 1.2, 3500),          // pass the phone
  punch: () => { noise(0.08, 0.5, 'lowpass', 1200); tone(140, 0.12, 'sine', 0.4, -60); noise(0.25, 0.12, 'highpass', 3000, 0.04); }, // cardboard punch-out
  flip: () => { noise(0.12, 0.2, 'bandpass', 2500, 0, 2, 600); tone(320, 0.15, 'triangle', 0.1, 400, 0.05); },
  shutter: () => { noise(0.04, 0.5, 'highpass', 2000); noise(0.06, 0.4, 'highpass', 1500, 0.09); },
  lock: () => { tone(190, 0.08, 'square', 0.18); tone(95, 0.16, 'square', 0.16, 0, 0.07); noise(0.05, 0.2, 'bandpass', 1500, 0.07, 4); },
  spin: () => { for (let i = 0; i < 7; i++) noise(0.03, 0.18, 'bandpass', 1800 + i * 300, i * 0.045, 6); tone(N(19), 0.25, 'triangle', 0.1, 0, 0.33); },
  tick: () => noise(0.03, 0.25, 'bandpass', 3200, 0, 10),
  tock: () => noise(0.04, 0.25, 'bandpass', 2000, 0, 10),
  heartbeat: () => { tone(60, 0.12, 'sine', 0.5, -15); tone(55, 0.14, 'sine', 0.4, -15, 0.16); },
  buzzer: () => { tone(110, 0.7, 'sawtooth', 0.22); tone(116, 0.7, 'sawtooth', 0.18); },  // time's up
  bell: () => chord([24, 31], 1.2, 'sine', 0.12, 0, 0.0),
  error: () => { tone(220, 0.12, 'square', 0.12); tone(180, 0.18, 'square', 0.12, 0, 0.12); },
  /** Crescendo snare roll for the reveal. */
  drumroll: (seconds = 2.2) => {
    if (!ready()) return;
    const hits = Math.floor(seconds / 0.045);
    for (let i = 0; i < hits; i++) {
      const p = i / hits;
      noise(0.06, 0.05 + p * 0.3, 'bandpass', 1600 + p * 1200, i * 0.045 * (1 - p * 0.15), 1.2);
    }
    tone(55, seconds, 'sine', 0.25, 30);
  },
  crash: () => { noise(1.8, 0.5, 'highpass', 5000, 0, 0.7); noise(0.4, 0.4, 'bandpass', 900, 0, 0.6); tone(70, 0.4, 'sine', 0.6, -30); },
  slam: () => { tone(90, 0.3, 'sine', 0.8, -50); noise(0.15, 0.6, 'lowpass', 900); },
  /** Brassy major fanfare for TRUTH. */
  truth: () => {
    [[12, 0], [16, 0.12], [19, 0.24], [24, 0.36]].forEach(([n, d]) => tone(N(n), 0.22, 'sawtooth', 0.09, 0, d));
    chord([12, 16, 19, 24, 28], 1.1, 'sawtooth', 0.06, 0.5);
    chord([24, 28, 31, 36], 1.2, 'triangle', 0.08, 0.5);
    tone(N(-12), 1.2, 'triangle', 0.25, 0, 0.5);
  },
  /** Cartoon "wah-wah" slide for FIB. */
  fib: () => {
    [[7, 0], [6, 0.28], [5, 0.56]].forEach(([n, d]) => tone(N(n), 0.26, 'sawtooth', 0.12, -6, d));
    tone(N(4), 0.9, 'sawtooth', 0.13, -40, 0.84);
    noise(0.6, 0.05, 'bandpass', 600, 0.84, 3);
  },
  /** Crowd reacts. */
  cheer: () => {
    noise(1.6, 0.28, 'bandpass', 1100, 0, 0.6, 1500);
    noise(1.4, 0.18, 'bandpass', 2400, 0.1, 1.5);
    [0.2, 0.5, 0.8].forEach(d => tone(2400 + Math.random() * 600, 0.25, 'sine', 0.05, 600, d)); // whistles
  },
  ooh: () => { tone(N(3), 0.9, 'sine', 0.12, 40); tone(N(7), 0.9, 'sine', 0.08, 50); noise(0.9, 0.08, 'bandpass', 700, 0, 2); },
  aww: () => { tone(N(7), 0.9, 'sine', 0.12, -60); tone(N(3), 0.9, 'sine', 0.08, -50); noise(0.9, 0.06, 'bandpass', 600, 0, 2, 350); },
  right: () => { tone(N(19), 0.12, 'triangle', 0.14); tone(N(24), 0.22, 'triangle', 0.14, 0, 0.08); },
  wrong: () => tone(150, 0.22, 'square', 0.1, -40),
  coin: (i = 0) => { tone(N(26 + (i % 5) * 2), 0.07, 'square', 0.08); tone(N(31 + (i % 5) * 2), 0.18, 'square', 0.07, 0, 0.06); },
  sparkle: () => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(N(24 + n), 0.25, 'sine', 0.08, 0, i * 0.05)),
  golden: () => { [0, 7, 12, 19].forEach((n, i) => tone(N(19 + n), 0.5, 'sine', 0.08, 0, i * 0.07)); noise(0.6, 0.05, 'highpass', 9000); },
  twist: () => { tone(N(12), 0.5, 'triangle', 0.15, 0); for (let i = 0; i < 6; i++) tone(N(12 + (i % 2) * 6), 0.12, 'sine', 0.08, 0, i * 0.08); },
  line: () => {   // three-in-a-row
    [0, 4, 7, 12].forEach((n, i) => tone(N(12 + n), 0.15, 'square', 0.08, 0, i * 0.09));
    chord([24, 28, 31], 0.8, 'triangle', 0.1, 0.4);
    noise(0.8, 0.1, 'highpass', 7000, 0.4);
  },
  fanfare: () => {
    const m = [[7, 0, .15], [7, .15, .15], [7, .3, .15], [12, .45, .6], [10, .95, .15], [12, 1.1, .15], [14, 1.25, .2], [19, 1.5, .9]];
    m.forEach(([n, d, l]) => { tone(N(n + 5), l, 'sawtooth', 0.08, 0, d); tone(N(n - 7), l, 'triangle', 0.1, 0, d); });
    chord([5, 9, 12, 17], 1.2, 'triangle', 0.06, 1.5);
    noise(1.5, 0.25, 'highpass', 5000, 1.5, 0.7);
  },
  pop: () => { noise(0.05, 0.4, 'bandpass', 1500, 0, 1); tone(600, 0.08, 'sine', 0.15, 600); },
};

export function sfxReady() { return ready(); }

/** Pause all sound (e.g. while a video ad plays). */
export function hold(on: boolean) {
  if (!ctx) return;
  on ? ctx.suspend() : ctx.resume();
}
