// Player-facing settings, saved on this device.
export interface Settings {
  musicVol: number;        // 0..1
  sfxVol: number;          // 0..1
  muted: boolean;
  haptics: boolean;
  fibIdeas: boolean;       // show the 🎲 fib idea spinner on the briefing screen
  boardBonuses: boolean;   // mystery tiles: golden + hidden surprises (1 vs 1 also claims tiles)
  powerUps: boolean;       // double down, lone wolf, hot streaks, double-points final round
  communityPhotos: boolean;// mix approved player-submitted photos into the deck
  reduceMotion: boolean;   // calmer animations, no confetti or screen shake
  showAdSlots: boolean;    // developer preview: show where ads would go (web build)
}

const KEY = 'ff.settings';
const DEFAULTS: Settings = {
  musicVol: 0.6, sfxVol: 0.8, muted: false, haptics: true, fibIdeas: true,
  boardBonuses: true, powerUps: true, communityPhotos: true,
  reduceMotion: matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  showAdSlots: false,
};

function load(): Settings {
  try {
    const old = localStorage.getItem('ff.sound'); // v1 had a single on/off toggle
    const s = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) };
    if (old === 'off' && !localStorage.getItem(KEY)) s.muted = true;
    return s;
  } catch { return { ...DEFAULTS }; }
}

export const settings: Settings = load();
const listeners: ((s: Settings) => void)[] = [];

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  listeners.forEach(fn => fn(settings));
}

export function onSettings(fn: (s: Settings) => void) { listeners.push(fn); }
