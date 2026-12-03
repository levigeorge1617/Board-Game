import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './style.css';
import { eyes, eyesSVG, type Mood } from './eyes';
import { music, musicRate, sfx, hold, type Track } from './audio';
import {
  loadPhotos, drawPhotos, markSeen, photoCount, allPhotos, creditLine, setCommunityPhotos, communityCount,
  hidePhoto, resetSeen, type Photo,
} from './photos';
import { haptic, stayAwake, onBack, onPause, lockPortrait, isNative } from './native';
import { fibIdea } from './fibs';
import { settings, setSetting, onSettings, type Settings } from './settings';
import { makeBoard, claims, newLines, LINE_BONUS, type Tile, type Choice } from './board';
import { confetti, shake, flash, countUp } from './fx';
import { community, prepareImage, RULES } from './community';
import { adsOn, bannerHTML, banner, removeAll, gameStarted, gameFinished, betweenGames, privacyOptions } from './ads';
import { premium } from './premium';
import { config } from './config';

// ---------------------------------------------------------------- state
interface Player {
  name: string; color: string; score: number;
  fooled: number;   // guessers fooled while Fibber
  correct: number;  // right calls while guessing
  tiles?: number;   // board tiles claimed
}
interface Game {
  v: 3;
  mode: 'duel' | 'party';
  players: Player[];
  turnsEach: number;
  timer: number;           // seconds to describe, 0 = no timer
  turn: number;            // 0-based
  offset: number;          // who goes first (rotates on rematch)
  bonuses: boolean;        // board mechanic on for this game
  board: Tile[];
  tile?: number;           // index of the tile being played
  photo?: Photo;
  choice?: Choice;
  votes: Record<number, Choice>;
}

const COLORS = ['#ff3d6e', '#19b36b', '#ffb020', '#2fa8ff', '#b04dff', '#ff7a1a', '#00c2b8', '#ff5cc8', '#8bc34a', '#6d7cff'];
const SETUP_KEY = 'ff.setup';
const SAVE_KEY = 'ff.game';
const DEV = import.meta.env.DEV || /[?&]dev\b/.test(location.search);
let G: Game;

const app = document.getElementById('app')!;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const fibberIdx = () => (G.turn + G.offset) % G.players.length;
const fibber = () => G.players[fibberIdx()];
const guessers = () => G.players.map((p, i) => ({ p, i })).filter(x => x.i !== fibberIdx());
const totalTurns = () => G.turnsEach * G.players.length;
const initial = (p: Player) => esc([...p.name][0]?.toUpperCase() ?? '?');
const ffBadge = `<svg class="ff" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--frame)"/><text x="50" y="66" text-anchor="middle" font-family="Luckiest Guy" font-size="50" fill="#f3f0f7" transform="rotate(-6 50 50)">FF</text></svg>`;

// ---------------------------------------------------------------- rendering
type Handlers = Record<string, (arg: string, el: HTMLElement) => void>;
type Back = 'menu' | 'quit' | 'exit' | 'none' | (() => void);
let handlers: Handlers = {};
let backMode: Back = 'exit';

// Every delayed step belongs to the screen that scheduled it; leaving the screen cancels them.
let timers: number[] = [];
const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };

function screen(opts: {
  mood?: Mood; face?: 'full' | 'compact' | 'none'; tint?: '' | 'truth' | 'fib';
  panel: string; panelClass?: string; on?: Handlers; back?: Back; music?: Track | 'keep'; ad?: boolean;
}) {
  timers.forEach(clearTimeout); timers = [];
  musicRate(1);
  const face = opts.face ?? 'full';
  const ad = !!opts.ad && adsOn();
  app.innerHTML = `
    ${face === 'none' ? '' : `<header class="face ${face === 'compact' ? 'compact' : ''} ${opts.tint ?? ''}">${eyesSVG()}</header>`}
    <main class="panel ${opts.panelClass ?? ''}">${opts.panel}</main>
    ${ad ? bannerHTML() : ''}`;
  handlers = opts.on ?? {};
  backMode = opts.back ?? 'quit';
  if (opts.music !== 'keep' && opts.music !== undefined) music(opts.music);
  banner(ad);
  eyes.attach(app);
  eyes.setMood(opts.mood ?? 'shifty');
}

app.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [act, arg = ''] = el.dataset.act!.split(':');
  const fn = handlers[act] ?? globalActs[act];
  if (fn) { if (!el.dataset.silent) { sfx.tap(); haptic.tap(); } fn(arg, el); }
});
app.addEventListener('contextmenu', e => e.preventDefault()); // no long-press menus

let quitArmed = 0;
function armQuit(label?: HTMLElement) {
  if (quitArmed && Date.now() - quitArmed < 3000) { quitArmed = 0; clearSave(); sfx.back(); return menu(); }
  quitArmed = Date.now();
  if (label) {
    label.textContent = 'Tap again to quit (scores are lost)';
    later(() => { if (label.isConnected) label.textContent = 'Quit game'; }, 3000);
  } else toast('Press back again to quit the game');
}

const globalActs: Handlers = {
  menu: () => { sfx.back(); menu(); },
  quit: (_a, el) => armQuit(el),
  premium: () => premiumScreen(currentBack()),
};
const currentBack = (): (() => void) => {
  const b = backMode;
  return typeof b === 'function' ? b : b === 'quit' ? passPhoneOrMenu : menu;
};
const passPhoneOrMenu = () => (G && G.turn < totalTurns() ? passPhone() : menu());
window.addEventListener('ff:premium', () => premiumScreen(menu));

// Android back button: step back where it makes sense, never lose a game by accident.
onBack(() => {
  if (typeof backMode === 'function') { sfx.back(); backMode(); return true; }
  if (backMode === 'exit') return false;
  if (backMode === 'menu') { sfx.back(); menu(); }
  if (backMode === 'quit') armQuit();
  return true;
});

function toast(msg: string) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

const avatar = (p: Player, sub = '') => `
  <div class="avatar" style="background:${p.color}">${initial(p)}</div>
  <h1 class="title logo name-big" style="color:${p.color}">${esc(p.name)}</h1>${sub}`;

// Calm mode (Settings → Reduce motion) turns off shakes, confetti and bouncy animation.
const applyCalm = (s: Settings) => document.documentElement.classList.toggle('calm', s.reduceMotion);
applyCalm(settings); onSettings(applyCalm);
premium.onChange(() => { if (premium.active) removeAll(); });

// ---------------------------------------------------------------- save / resume
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...G, photo: undefined, choice: undefined, tile: undefined, votes: {} })); } catch {} }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
function savedGame(): Game | null {
  try {
    const g = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    if (!(g?.v === 2 || g?.v === 3) || !(g.players?.length >= 2) || g.turn >= g.turnsEach * g.players.length) return null;
    return { ...g, v: 3, bonuses: g.bonuses ?? false };
  } catch { return null; }
}
onPause(() => { if (G && backMode === 'quit') save(); });

// ---------------------------------------------------------------- menu & info
function menu() {
  stayAwake(false);
  const resume = savedGame();
  screen({
    panelClass: 'teal menu',
    back: 'exit',
    music: 'menu',
    ad: true,
    panel: `
      <h1 class="title logo"><span>Foto</span><span>Fibber</span></h1>
      <p class="tagline">Weird photos. Straight faces.</p>
      <div class="polaroids">${polaroids()}</div>
      <div class="stack">
        ${resume ? `<button class="btn alt" data-act="resume">Resume · turn ${resume.turn + 1}/${resume.turnsEach * resume.players.length}</button>` : ''}
        <button class="btn primary" data-act="setup:duel">1 vs 1</button>
        <button class="btn primary" data-act="setup:party">Party Mode</button>
        <button class="btn" data-act="howto">How to Play</button>
      </div>
      <div class="menu-foot">
        <button class="btn ghost" data-act="settings">⚙️ Settings</button>
        <button class="btn ghost" data-act="submit">📸 Add a photo</button>
      </div>`,
    on: {
      setup: m => setup(m as Game['mode']),
      howto, settings: () => settingsScreen(), submit: () => submitScreen(menu),
      resume: () => {
        const g = savedGame(); if (!g) return menu();
        if (!photoCount()) return toast('Photos are still loading… one sec!');
        G = g;
        // Re-link the saved board to today's photos (player photos get fresh URLs each launch).
        const byId = new Map(allPhotos().map(p => [p.id, p]));
        if (G.board.every(t => byId.has(t.photo.id))) G.board.forEach(t => (t.photo = byId.get(t.photo.id)!));
        else newBoard();
        stayAwake(true);
        passPhone();
      },
    },
  });
}

function polaroids() {
  const pics = [...allPhotos()].sort(() => Math.random() - 0.5).slice(0, 2);
  const spots = [['-9deg', '-62%', '.05s'], ['7deg', '62%', '.15s'], ['-2deg', '0%', '.25s']];
  return spots.map(([r, x, d], i) => `<div class="polaroid" style="--r:${r};--x:${x};--d:${d}">
      ${pics[i] ? `<img src="${pics[i].src}" alt="">` : '<div class="q">?</div>'}</div>`).join('');
}

function howto() {
  screen({
    face: 'compact',
    panelClass: 'howto',
    back: 'menu',
    music: 'menu',
    ad: true,
    panel: `
      <h2 class="heading">How to Play</h2>
      <p>One phone, two or more players. Somebody gets a weird photo. Are they describing it… or <b>fibbing</b>?</p>
      <h3>1. Pick a photo</h3>
      <p>The <b>Fibber</b> takes the phone and punches out a tile. Nobody else looks!</p>
      <h3>2. Lock it in</h3>
      <p>Secretly choose <b>Truth</b> (describe the real photo) or <b>Fib</b> (describe a photo you made up). Stuck? Spin a fib idea.</p>
      <h3>3. Describe it</h3>
      <p>Start the clock and talk everyone through the picture. Guessers can fire off questions. Stay in character!</p>
      <h3>4. Secret vote</h3>
      <p>When time's up, the phone goes around the circle. Each guesser secretly taps <b>Truth</b> or <b>Fib</b> and passes it on.</p>
      <h3>5. The reveal</h3>
      <p>The phone comes back to the Fibber, who reveals the photo, the verdict, and who fell for it.</p>
      <h3>Scoring</h3>
      <ul>
        <li>Guess right: <b>+1</b></li>
        <li>Fibber: <b>+1</b> for every guesser fooled</li>
        <li>Fool <i>everyone</i> (3+ players): <b>+1 bonus</b></li>
      </ul>
      <h3>The board</h3>
      <ul class="board-rules">
        <li><span class="mini-tile own" style="--c:#ff3d6e"></span><span>Fool at least half the guessers and the tile is <b>yours</b>. Otherwise it's <b>busted</b>.</span></li>
        <li><span class="mini-tile own line" style="--c:#ff3d6e"></span><span>Own <b>three in a row</b> (any direction): <b>+${LINE_BONUS}</b>.</span></li>
        <li><span class="mini-tile gold">★</span><span><b>Golden</b> tiles double every point scored that turn.</span></li>
        <li><span class="mini-tile">?</span><span>One tile per board is a secret <b>twist</b>: flip it and you're <i>forced</i> to tell the truth, or forced to fib.</span></li>
      </ul>
      <p class="sub small left">Turn the board rules off in Settings for a simpler game.</p>
      <p>The photos are real. Odd things happen in real life, so the truth can sound like the biggest fib of all.</p>
      <div class="foot"><button class="btn primary" data-act="menu">Got it</button></div>`,
  });
}

function credits(back: () => void) {
  const list = allPhotos().filter(p => !p.community).map(p => `<li>${creditLine(p, true)}</li>`).join('');
  const n = communityCount();
  screen({
    face: 'compact',
    back,
    ad: true,
    panel: `
      <h2 class="heading">Photo Credits</h2>
      <p class="sub">Every photo is a real snapshot, shared by its photographer under an open license. Thank you!</p>
      <ol class="credits-list">${list || '<li>Photos are still loading…</li>'}</ol>
      ${n ? `<p class="sub small">Plus ${n} photo${n === 1 ? '' : 's'} submitted by players, credited in the game.</p>` : ''}
      <div class="foot"><button class="btn primary" data-act="back">Back</button></div>`,
    on: { back: () => { sfx.back(); back(); } },
  });
}

// ---------------------------------------------------------------- settings
function settingsScreen() {
  const sw = (key: keyof Settings, label: string, hint = '') => `
    <button class="switch-row" data-act="flip:${key}" data-silent="1" role="switch" aria-checked="${!!settings[key]}">
      <span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><i class="switch ${settings[key] ? 'on' : ''}"></i>
    </button>`;
  const slider = (key: 'musicVol' | 'sfxVol', label: string) => `
    <label class="slider-row"><b>${label}</b>
      <input type="range" min="0" max="100" step="5" value="${Math.round(settings[key] * 100)}" data-key="${key}" aria-label="${label}">
      <output>${Math.round(settings[key] * 100)}</output></label>`;
  const showDev = DEV || settings.showAdSlots;
  const showAds = !config.paidEdition && (isNative || showDev);

  screen({
    face: 'compact',
    panelClass: 'settings',
    back: 'menu',
    music: 'menu',
    ad: true,
    panel: `
      <h2 class="heading">Settings</h2>
      <section><h3>Sound</h3>
        ${sw('muted', 'Mute everything')}
        ${slider('musicVol', 'Music')}
        ${slider('sfxVol', 'Sound effects')}
        ${sw('haptics', 'Vibration', isNative ? '' : 'Android browsers only; iPhone needs the app')}
      </section>
      <section><h3>Gameplay</h3>
        ${sw('fibIdeas', 'Fib ideas', 'Show the 🎲 idea spinner when you fib')}
        ${sw('boardBonuses', 'Board rules', 'Claim tiles, three-in-a-row, golden ★ and twist tiles')}
        ${sw('reduceMotion', 'Reduce motion', 'No confetti, shaking or bouncing')}
      </section>
      <section><h3>Photos</h3>
        ${sw('communityPhotos', 'Player photos', 'Mix approved player-submitted photos into the deck')}
        <button class="btn small" data-act="submit">📸 Submit a photo</button>
        <div class="row"><button class="btn small" data-act="reseen">Reshuffle deck</button><button class="btn small" data-act="credits">Credits</button></div>
      </section>
      ${showAds ? `<section><h3>Ads</h3>
        ${premium.active
          ? `<p class="sub left">✅ Ads removed. Thank you for supporting Foto Fibber!</p>`
          : `<button class="btn primary small" data-act="premium">🚫 Remove ads · ${config.store.displayPrice}</button>`}
        <div class="row"><button class="btn small" data-act="restore">Restore purchase</button>
        ${isNative ? `<button class="btn small" data-act="adprivacy">Ad privacy</button>` : ''}</div>
      </section>` : ''}
      <section><h3>About</h3>
        <button class="btn small" data-act="privacy">Privacy</button>
        <p class="sub small">Foto Fibber · ${allPhotos().length} photos in the deck</p>
      </section>
      ${showDev ? `<section class="dev"><h3>Developer</h3>
        ${sw('showAdSlots', 'Preview ad slots', 'Shows where banners and the between-games video go (web only)')}
        ${premium.demo && premium.active ? `<button class="btn small" data-act="unbuy">Undo demo purchase</button>` : ''}
      </section>` : ''}
      <div class="foot"><button class="btn primary" data-act="menu">Done</button></div>`,
    on: {
      flip: (key, el) => {
        const k = key as keyof Settings, v = !settings[k];
        setSetting(k, v as never);
        el.setAttribute('aria-checked', String(v));
        el.querySelector('.switch')!.classList.toggle('on', v);
        if (k !== 'muted' || !v) sfx.toggle(v);
        haptic.tap();
        if (k === 'communityPhotos') refreshCommunity();
        if (k === 'showAdSlots') settingsScreen();
      },
      reseen: () => { resetSeen(); toast('Deck reshuffled: every photo is fresh again'); },
      credits: () => credits(settingsScreen),
      submit: () => submitScreen(settingsScreen),
      restore: async () => toast((await premium.restore()) ? 'Purchase restored. No more ads!' : 'No purchase found on this account'),
      adprivacy: async () => { if (!(await privacyOptions())) toast('No ad privacy options needed here'); },
      privacy: privacyScreen,
      unbuy: () => { premium.reset(); settingsScreen(); },
    },
  });
  app.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(r => {
    const out = r.nextElementSibling as HTMLOutputElement;
    let last = 0;
    r.addEventListener('input', () => {
      const key = r.dataset.key as 'musicVol' | 'sfxVol';
      setSetting(key, +r.value / 100);
      out.textContent = r.value;
      if (key === 'sfxVol' && Date.now() - last > 120) { last = Date.now(); sfx.tap(); } // preview the level
    });
  });
}

function privacyScreen() {
  screen({
    face: 'compact', panelClass: 'howto', back: settingsScreen,
    panel: `
      <h2 class="heading">Privacy</h2>
      <p><b>The game itself collects nothing.</b> Names, scores and settings stay on this device.</p>
      <h3>Photos you submit</h3>
      <p>Only if you choose to. The photo is shrunk and its hidden data (like GPS location) is removed before upload. A person reviews it before anyone sees it. Your nickname is shown as the credit.</p>
      ${!config.paidEdition ? `<h3>Ads</h3>
      <p>The free app shows ads from Google AdMob, which may use your device's advertising ID. You can change ad privacy choices any time in Settings, or remove ads entirely.</p>` : ''}
      ${config.privacyUrl ? `<p><a href="${esc(config.privacyUrl)}" target="_blank" rel="noopener">Full privacy policy</a></p>` : ''}
      ${config.contactEmail ? `<p>Questions: ${esc(config.contactEmail)}</p>` : ''}
      <div class="foot"><button class="btn primary" data-act="back">Back</button></div>`,
    on: { back: () => { sfx.back(); settingsScreen(); } },
  });
}

// ---------------------------------------------------------------- remove ads
function premiumScreen(back: () => void) {
  if (premium.active) { toast('Ads are already removed 🎉'); return; }
  screen({
    face: 'compact', panelClass: 'center premium', back, mood: 'wide',
    panel: `
      <div class="premium-badge">🚫📺</div>
      <h2 class="heading">Remove ads</h2>
      <p class="sub">One small purchase, no ads ever again.</p>
      <ul class="perks">
        <li>No banners</li>
        <li>No video ads between games</li>
        <li>Supports more weird photos 📸</li>
      </ul>
      <div class="spacer"></div>
      <button class="btn primary" data-act="buy">Remove ads · ${config.store.displayPrice}</button>
      ${premium.demo ? `<p class="sub small">Preview build: no real payment is taken.</p>` : ''}
      <div class="row"><button class="btn small" data-act="restore">Restore</button><button class="btn small" data-act="back">Not now</button></div>`,
    on: {
      back: () => { sfx.back(); back(); },
      buy: async () => {
        const r = await premium.buy();
        if (r === 'bought') { sfx.fanfare(); confetti(); haptic.good(); toast('Ads removed. Thank you! 🎉'); back(); }
        else if (r === 'unavailable') toast('The store is not connected yet. Try again in a later version.');
      },
      restore: async () => {
        if (await premium.restore()) { toast('Purchase restored. No more ads!'); back(); } else toast('No purchase found on this account');
      },
    },
  });
}

// ---------------------------------------------------------------- community photos
function refreshCommunity() {
  if (!settings.communityPhotos) { setCommunityPhotos([]); return; }
  community.approved().then(setCommunityPhotos).catch(() => {});
}

function submitScreen(back: () => void) {
  let blob: Blob | null = null, preview = '';
  const draw = () => {
    screen({
      face: 'compact', panelClass: 'submit', back, music: 'keep',
      panel: `
        <h2 class="heading">Add a photo</h2>
        <p class="sub">Got a real photo that nobody would believe? Send it in. A human checks every one before it joins the game.</p>
        <label class="pick-photo ${preview ? 'has' : ''}">
          ${preview ? `<img src="${preview}" alt="Your photo">` : '<span>📷<br>Choose a photo</span>'}
          <input type="file" accept="image/*" id="file" hidden>
        </label>
        <input class="field" id="cap" maxlength="60" placeholder="What is it? (shown after the reveal)" autocomplete="off">
        <input class="field" id="nick" maxlength="20" placeholder="Your nickname for the credit" autocomplete="nickname">
        <details class="rules"><summary>Photo rules</summary><ul>${RULES.map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>
        <label class="consent"><input type="checkbox" id="ok"> <span>I took this photo (or have the right to share it), it follows the rules, and Foto Fibber may show it to players.</span></label>
        ${community.kind === 'demo' ? `<p class="sub small">Demo mode: photos stay on this device until the online photo service is set up.</p>` : ''}
        <div class="foot row">
          <button class="btn small" data-act="back">Back</button>
          <button class="btn primary small" data-act="send" id="send" ${blob ? '' : 'disabled'}>Send it</button>
        </div>`,
      on: {
        back: () => { sfx.back(); back(); },
        send: async (_a, el) => {
          const cap = (document.getElementById('cap') as HTMLInputElement).value.trim();
          const nick = (document.getElementById('nick') as HTMLInputElement).value.trim();
          if (!(document.getElementById('ok') as HTMLInputElement).checked) { sfx.error(); return toast('Please tick the box to confirm the rules'); }
          if (!blob) return;
          (el as HTMLButtonElement).disabled = true; el.textContent = 'Sending…';
          try {
            await community.submit(blob, cap, nick || 'Anonymous');
            sfx.sparkle(); haptic.good();
            thanks(back);
          } catch {
            sfx.error(); toast('Could not send it. Check your connection and try again.');
            (el as HTMLButtonElement).disabled = false; el.textContent = 'Send it';
          }
        },
      },
    });
    const keep = { cap: '', nick: '' };
    document.getElementById('file')!.addEventListener('change', async e => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      keep.cap = (document.getElementById('cap') as HTMLInputElement).value;
      keep.nick = (document.getElementById('nick') as HTMLInputElement).value;
      try {
        blob = await prepareImage(f);
        if (preview) URL.revokeObjectURL(preview);
        preview = URL.createObjectURL(blob);
        sfx.shutter();
        draw();
        (document.getElementById('cap') as HTMLInputElement).value = keep.cap;
        (document.getElementById('nick') as HTMLInputElement).value = keep.nick;
      } catch { sfx.error(); toast('That file is not a photo we can read'); }
    });
  };
  draw();
}

function thanks(back: () => void) {
  screen({
    mood: 'wide', panelClass: 'center', back, music: 'keep',
    panel: `
      <div class="spacer"></div><div class="lock-icon">📬</div>
      <h2 class="heading">Thanks!</h2>
      <p class="sub">Your photo is in the review queue. Once it's approved it'll start turning up in everyone's games.</p>
      ${community.kind === 'demo' ? `<p class="sub small">Demo mode: approve it at <b>admin.html</b> in this same browser.</p>` : ''}
      <div class="spacer"></div>
      <div class="row"><button class="btn small" data-act="more">Add another</button><button class="btn primary small" data-act="done">Done</button></div>`,
    on: { more: () => submitScreen(back), done: back },
  });
}

// ---------------------------------------------------------------- setup
function savedSetup(): { names?: string[]; turnsEach?: number; timer?: number } {
  try { return JSON.parse(localStorage.getItem(SETUP_KEY) ?? '{}') ?? {}; } catch { return {}; }
}

function setup(mode: Game['mode']) {
  const saved = savedSetup();
  const min = 2, max = mode === 'duel' ? 2 : 10;
  const names = (saved.names ?? []).slice(0, max);
  while (names.length < (mode === 'duel' ? 2 : 3)) names.push('');
  let turnsEach = saved.turnsEach ?? 3, timer = saved.timer ?? 45;

  const draw = () => {
    screen({
      face: 'compact',
      back: 'menu',
      music: 'menu',
      ad: true,
      panel: `
        <h2 class="heading">${mode === 'duel' ? '1 vs 1' : 'Party Mode'}</h2>
        <div class="players">
          ${names.map((n, i) => `
            <div class="player-row">
              <span class="dot" style="background:${COLORS[i]}"></span>
              <input id="p${i}" data-i="${i}" maxlength="14" placeholder="Player ${i + 1}" value="${esc(n)}" autocomplete="off" autocapitalize="words" enterkeyhint="${i < names.length - 1 ? 'next' : 'done'}">
              ${names.length > min && mode === 'party' ? `<button class="x" data-act="rm:${i}" aria-label="Remove ${esc(n || `player ${i + 1}`)}">×</button>` : ''}
            </div>`).join('')}
        </div>
        ${mode === 'party' && names.length < max ? `<button class="btn small" data-act="add">+ Add player</button>` : ''}
        <div class="opt">Turns each
          <div class="seg">${[2, 3, 4].map(v => `<button class="${v === turnsEach ? 'on' : ''}" data-act="turns:${v}">${v}</button>`).join('')}</div>
        </div>
        <div class="opt">Describe timer
          <div class="seg">${[30, 45, 60, 0].map(v => `<button class="${v === timer ? 'on' : ''}" data-act="timer:${v}" aria-label="${v ? v + ' seconds' : 'No timer'}">${v ? v + 's' : '∞'}</button>`).join('')}</div>
        </div>
        <p class="sub small">${names.length * turnsEach} turns · about ${Math.max(5, Math.round(names.length * turnsEach * ((timer || 60) + 50) / 60 / 5) * 5)} minutes${settings.boardBonuses ? ' · board rules on' : ''}</p>
        <div class="foot row">
          <button class="btn small" data-act="menu">Back</button>
          <button class="btn primary small" data-act="go">Start!</button>
        </div>`,
      on: {
        add: () => { sfx.pop(); names.push(''); draw(); app.querySelector<HTMLInputElement>('.player-row:last-child input')?.focus(); },
        rm: i => { names.splice(+i, 1); draw(); },
        turns: v => { turnsEach = +v; draw(); },
        timer: v => { timer = +v; draw(); },
        go: () => {
          if (!photoCount()) return toast('Photos are still loading… one sec!');
          const final = names.map((n, i) => n.trim() || `Player ${i + 1}`);
          if (new Set(final.map(n => n.toLowerCase())).size !== final.length) { sfx.error(); return toast('Players need different names'); }
          try { localStorage.setItem(SETUP_KEY, JSON.stringify({ names: names.map(n => n.trim()), turnsEach, timer })); } catch {}
          startGame(mode, final, turnsEach, timer, 0);
        },
      },
    });
    app.querySelectorAll<HTMLInputElement>('input[data-i]').forEach(inp => {
      inp.addEventListener('input', () => (names[+inp.dataset.i!] = inp.value));
      inp.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const next = app.querySelector<HTMLInputElement>(`input[data-i="${+inp.dataset.i! + 1}"]`);
        next ? next.focus() : inp.blur();
      });
    });
  };
  draw();
}

function startGame(mode: Game['mode'], names: string[], turnsEach: number, timer: number, offset: number) {
  G = {
    v: 3, mode, turnsEach, timer, turn: 0, offset: offset % names.length, votes: {},
    bonuses: settings.boardBonuses,
    players: names.map((name, i) => ({ name, color: COLORS[i], score: 0, fooled: 0, correct: 0, tiles: 0 })),
    board: [],
  };
  newBoard();
  stayAwake(true);
  gameStarted();
  passPhone();
}

function newBoard() {
  G.board = makeBoard(drawPhotos(9), G.bonuses);
}

// ---------------------------------------------------------------- the turn
function passPhone() {
  save();
  const p = fibber();
  sfx.whoosh();
  screen({
    mood: 'shifty',
    panelClass: 'center',
    music: 'sneak',
    ad: true,
    panel: `
      <p class="sub">Turn ${G.turn + 1} of ${totalTurns()}</p>
      <h2 class="heading">Pass the phone to</h2>
      ${avatar(p, `<p class="sub">Everyone else… look away! 🙈</p>`)}
      <div class="spacer"></div>
      <button class="btn primary" data-act="ready">I'm ${esc(p.name)}</button>
      <button class="btn ghost" data-act="quit">Quit game</button>`,
    on: { ready: pickTile },
  });
}

function tileHTML(t: Tile, i: number, opts: { pickable?: boolean; current?: number } = {}) {
  const owner = t.owner !== undefined && t.owner >= 0 ? G.players[t.owner] : null;
  const cls = ['tile', t.used ? 'used' : '', owner ? 'own' : '', t.owner === -1 ? 'bust' : '',
    t.golden && !t.used ? 'gold' : '', opts.current === i ? 'current' : ''].join(' ');
  const inner = owner ? `<span class="own-mark">${initial(owner)}</span>`
    : t.owner === -1 ? '<span class="bust-mark">✕</span>'
    : t.golden && !t.used ? `${ffBadge}<span class="star">★</span>` : ffBadge;
  const label = owner ? `Claimed by ${esc(owner.name)}` : t.used ? 'Used' : t.golden ? 'Golden photo' : 'Photo';
  return opts.pickable
    ? `<button class="${cls}" style="${owner ? `--c:${owner.color}` : ''}" data-act="pick:${i}" data-silent="1" aria-label="${label} tile ${i + 1}">${inner}</button>`
    : `<div class="${cls}" style="${owner ? `--c:${owner.color}` : ''}" data-i="${i}">${inner}</div>`;
}

function pickTile() {
  if (G.board.every(t => t.used)) { newBoard(); toast('Fresh board!'); }
  screen({
    mood: 'down',
    face: 'compact',
    music: 'sneak',
    panel: `
      <h2 class="heading">Choose an image</h2>
      <div class="board wiggle">${G.board.map((t, i) => tileHTML(t, i, { pickable: true })).join('')}</div>
      ${G.bonuses
        ? `<p class="sub small">★ doubles this turn's points · fool half the table to claim the tile · 3 in a row = +${LINE_BONUS}</p>`
        : ''}
      <p class="sub">Only <b class="who" style="color:${fibber().color}">${esc(fibber().name)}</b> should be looking.</p>`,
    on: {
      pick: (i, el) => {
        app.querySelectorAll<HTMLButtonElement>('.tile').forEach(t => (t.disabled = true));
        el.classList.add('pick');
        sfx.punch(); haptic.thud();
        const t = G.board[+i];
        t.used = true;
        G.tile = +i;
        G.photo = t.photo;
        markSeen(G.photo.id);
        if (t.golden) later(() => sfx.golden(), 250);
        later(showPhoto, 560);
      },
    },
  });
}

function showPhoto() {
  const ph = G.photo!, t = G.board[G.tile!];
  const twist = G.bonuses ? t.twist : undefined;
  sfx.shutter();
  if (twist) later(() => { sfx.twist(); haptic.alarm(); }, 300);
  screen({
    mood: twist ? 'wide' : 'down',
    face: 'compact',
    music: 'keep',
    panel: `
      ${t.golden && G.bonuses ? `<div class="banner-chip gold">★ Golden photo · points ×2 this turn</div>` : ''}
      ${twist ? `<div class="banner-chip twist ${twist}">🌀 TWIST! You <b>must ${twist === 'truth' ? 'tell the truth' : 'fib'}</b></div>` : ''}
      <div class="photo-wrap"><img src="${ph.src}" alt=""></div>
      <p class="credit">${creditLine(ph)}</p>
      <p class="sub">${twist ? 'No choice this time. Keep a straight face!' : 'Describe it for real… or fib?'}</p>
      <div class="row">
        <button class="btn chunky truth" data-act="lock:truth" ${twist === 'fib' ? 'disabled' : ''}>Truth</button>
        <button class="btn chunky fib" data-act="lock:fib" ${twist === 'truth' ? 'disabled' : ''}>Fib</button>
      </div>`,
    on: {
      lock: c => {
        G.choice = c as Choice;
        sfx.lock(); haptic.lock();
        brief();
      },
    },
  });
}

/** Private: only the Fibber sees this. Everything secret lives here, not on the clock screen. */
function brief() {
  const ph = G.photo!, truth = G.choice === 'truth';
  screen({
    mood: 'smug',
    face: 'compact',
    tint: truth ? 'truth' : 'fib',
    music: 'keep',
    panel: `
      <div class="brief">
        ${truth ? '' : `<div class="thumb"><img src="${ph.src}" alt=""></div>`}
        <div>
          <p class="sub left">Locked in 🤫</p>
          <h2 class="title verdict ${truth ? 'truth' : 'fib'}">${truth ? 'Truth' : 'Fib'}</h2>
        </div>
      </div>
      ${truth
        ? `<div class="photo-wrap"><img src="${ph.src}" alt=""></div>
           <div class="hint left"><b>Study it, then describe it.</b> Every weird detail is true, so own it. You can hold <b>👀 Peek</b> while you talk.</div>`
        : `<div class="hint left"><b>Describe a photo that isn't this one.</b> Make it just as strange, and keep a straight face.</div>
           ${settings.fibIdeas ? `<div class="idea">
             <p class="sub left">Need an idea?</p>
             <p class="idea-text" id="idea">${esc(fibIdea())}</p>
             <button class="btn small" data-act="spin" data-silent="1">🎲 Another idea</button>
           </div>` : ''}`}
      <div class="spacer"></div>
      <div class="foot">
        <p class="sub small" style="margin:0 0 8px">Next screen is safe to show everyone.</p>
        <button class="btn primary" data-act="go">${G.timer ? 'Start the clock' : 'Start describing'}</button>
      </div>`,
    on: {
      spin: () => {
        sfx.spin(); haptic.tap();
        const el = document.getElementById('idea')!;
        el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop', 'spinning');
        let n = 0;
        const roll = () => { el.textContent = fibIdea(); if (++n < 6) later(roll, 55); else el.classList.remove('spinning'); };
        roll();
      },
      go: describe,
    },
  });
}

/** Public: shows nothing secret, so the phone can sit face-up on the table. */
function describe() {
  const ph = G.photo!, p = fibber(), golden = G.bonuses && G.board[G.tile!]?.golden;
  sfx.bell();
  screen({
    mood: 'shifty',
    face: 'compact',
    panelClass: 'center',
    music: 'describe',
    panel: `
      <p class="sub"><b style="color:${p.color}">${esc(p.name)}</b> is describing their photo</p>
      ${golden ? `<div class="banner-chip gold">★ Golden photo: every point counts double!</div>` : ''}
      <div class="big-num" id="clock">${G.timer || 'GO!'}</div>
      <div class="hint"><b>Guessers:</b> grill them! “What colour is it?” “Who's in the background?” “Why is it doing that?”</div>
      <div class="spacer"></div>
      <div class="row">
        <button class="btn small no-callout" data-act="peek" data-silent="1" id="peek">👀 Hold to peek</button>
        <button class="btn primary small" data-act="vote">${G.timer ? 'Done early' : 'Time to vote'}</button>
      </div>
      <div class="peek" id="peekwrap" hidden><img src="${ph.src}" alt=""></div>`,
    on: { vote: () => vote(false), peek: () => {} },
  });
  // Press-and-hold peek, for the describer.
  const peekBtn = document.getElementById('peek')!, wrap = document.getElementById('peekwrap')!;
  const show = (v: boolean) => (wrap.hidden = !v);
  peekBtn.addEventListener('pointerdown', e => { e.preventDefault(); show(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => peekBtn.addEventListener(ev, () => show(false)));

  if (!G.timer) return;
  // Deadline-based so it stays accurate even if the browser throttles timers.
  const clock = document.getElementById('clock')!;
  const endAt = Date.now() + G.timer * 1000;
  let shown = G.timer;
  const tick = () => {
    if (!clock.isConnected) return;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    if (left !== shown) {
      shown = left;
      clock.textContent = String(left);
      if (left <= 10 && left > 0) {
        clock.classList.add('hurry');
        left % 2 ? sfx.tock() : sfx.tick();
        if (left <= 5) sfx.heartbeat();
        musicRate(1 + (10 - left) * 0.03); // the music speeds up as the clock runs out
      }
    }
    if (left > 0) { later(tick, 200); return; }
    clock.textContent = 'TIME!';
    clock.classList.remove('hurry');
    clock.classList.add('timeup');
    show(false);
    music(null);
    sfx.buzzer(); haptic.alarm();
    shake(app, 2, 500);
    later(() => vote(true), 1600); // straight into secret voting
  };
  later(tick, 200);
}

// ---------------------------------------------------------------- secret pass-around voting
// The phone travels in turn order (starting after the Fibber); each guesser votes
// privately, then it comes back to the Fibber, who reveals.
function vote(timeUp: boolean) {
  G.votes = {};
  const n = G.players.length, f = fibberIdx();
  const order = Array.from({ length: n - 1 }, (_, k) => (f + 1 + k) % n);
  passToVoter(order, 0, timeUp);
}

function passToVoter(order: number[], k: number, timeUp = false) {
  if (k >= order.length) return backToFibber();
  const p = G.players[order[k]];
  sfx.whoosh();
  screen({
    mood: 'shifty',
    panelClass: 'center',
    music: 'tension',
    panel: `
      <p class="sub">Secret vote · ${k + 1} of ${order.length}</p>
      <h2 class="heading">${timeUp && k === 0 ? "Time's up! " : ''}Pass to</h2>
      ${avatar(p, `<p class="sub">Keep your vote to yourself 🤐</p>`)}
      <div class="spacer"></div>
      <button class="btn primary" data-act="ready">I'm ${esc(p.name)}</button>`,
    on: { ready: () => ballot(order, k) },
  });
}

function ballot(order: number[], k: number) {
  const voter = order[k], fb = fibber();
  screen({
    mood: 'center',
    panelClass: 'center',
    music: 'tension',
    panel: `
      <p class="sub">${esc(G.players[voter].name)}, be honest…</p>
      <h2 class="heading">Was <span class="who" style="color:${fb.color}">${esc(fb.name)}</span><br>telling the truth?</h2>
      <div class="spacer"></div>
      <div class="stack">
        <button class="btn chunky truth" data-act="cast:truth">Truth</button>
        <button class="btn chunky fib" data-act="cast:fib">Fib</button>
      </div>
      <div class="spacer"></div>`,
    on: {
      cast: c => {
        G.votes[voter] = c as Choice;
        sfx.lock(); haptic.lock();
        screen({
          mood: 'smug', panelClass: 'center', music: 'tension',
          panel: `<div class="spacer"></div><div class="lock-icon">🔒</div><h2 class="heading">Vote locked</h2>
            <p class="sub">${k + 1 < order.length ? 'Pass it on!' : 'That was the last vote.'}</p><div class="spacer"></div>`,
        });
        later(() => passToVoter(order, k + 1), 900);
      },
    },
  });
}

function backToFibber() {
  const fb = fibber();
  sfx.whoosh();
  screen({
    mood: 'shifty',
    panelClass: 'center',
    music: 'tension',
    panel: `
      <p class="sub">All ${guessers().length} ${guessers().length === 1 ? 'vote is' : 'votes are'} in 🗳️</p>
      <h2 class="heading">Pass it back to</h2>
      ${avatar(fb, `<p class="sub">Gather round, everybody. Moment of truth…</p>`)}
      <div class="spacer"></div>
      <button class="btn primary" data-act="reveal">Reveal!</button>`,
    on: { reveal },
  });
}

// ---------------------------------------------------------------- reveal & scoring
const ROLL = 2600; // drumroll length (ms)

function reveal() {
  const gs = guessers();
  const t = gs.filter(({ i }) => G.votes[i] === 'truth').length, f = gs.length - t;
  screen({
    mood: 'shifty',
    face: 'compact',
    music: null,
    panelClass: 'center',
    panel: `
      <p class="sub">The table says…</p>
      <div class="tally"><span class="tally-t">${t} Truth</span><span class="tally-f">${f} Fib</span></div>
      <h2 class="heading">${esc(fibber().name)} was telling…</h2>
      <div class="photo-wrap reveal-photo rolling"><div class="cover">${ffBadge.replace('class="ff"', 'class="ff drum"')}</div></div>
      <div class="dots"><i></i><i></i><i></i></div>`,
  });
  sfx.drumroll(ROLL / 1000);
  // Build-up: the screen shakes harder as the roll gets louder.
  [0.35, 0.6, 0.8].forEach((at, n) => later(() => { shake(app, n + 1, 450); haptic.tap(); }, ROLL * at));
  later(revealResult, ROLL);
}

function revealResult() {
  const ph = G.photo!, c = G.choice!, f = fibberIdx(), gs = guessers(), fb = fibber();
  const tile = G.tile !== undefined ? G.board[G.tile] : undefined;
  const mult = G.bonuses && tile?.golden ? 2 : 1;

  // --- scoring
  const deltas = G.players.map(() => 0);
  let fooled = 0;
  gs.forEach(({ i }) => {
    if (G.votes[i] === c) { deltas[i] += 1; G.players[i].correct++; } else fooled++;
  });
  const bonus = gs.length >= 2 && fooled === gs.length ? 1 : 0;
  deltas[f] += fooled + bonus;
  G.players[f].fooled += fooled;
  for (let i = 0; i < deltas.length; i++) deltas[i] *= mult;

  // --- the board
  let claimed = false, lines: number[][] = [];
  if (G.bonuses && tile && G.tile !== undefined) {
    claimed = claims(fooled, gs.length);
    tile.owner = claimed ? f : -1;
    if (claimed) {
      G.players[f].tiles = (G.players[f].tiles ?? 0) + 1;
      lines = newLines(G.board, G.tile, f);
      deltas[f] += lines.length * LINE_BONUS;
    }
  }
  const before = G.players.map(p => p.score);
  deltas.forEach((d, i) => (G.players[i].score += d));

  const everyone = fooled === gs.length && gs.length > 0;
  const line = everyone
    ? `${esc(fb.name)} fooled <b>everyone</b>!${bonus ? ` +${bonus * mult} bonus 🎉` : ''}`
    : fooled === 0 ? `Nobody fell for it. Sharp eyes!` : `${esc(fb.name)} fooled ${fooled} of ${gs.length}.`;
  const last = G.turn + 1 >= totalTurns();
  const calls = gs.map(({ p, i }) => {
    const v = G.votes[i], right = v === c;
    return `<span class="call ${right ? 'right' : 'wrong'}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}
      <b>${v === 'truth' ? 'Truth' : 'Fib'}</b>${right ? '✓' : '✗'}</span>`;
  }).join('');
  const twist = G.bonuses && tile?.twist;

  G.turn++;
  if (last) clearSave(); else save();

  screen({
    mood: c === 'truth' ? 'wide' : 'smug',
    face: 'compact',
    tint: c,
    music: 'keep',
    panelClass: 'reveal',
    panel: `
      <div class="photo-wrap reveal-photo"><img src="${ph.src}" alt="">
        <div class="stamp ${c}" id="stamp">${c === 'truth' ? 'TRUTH' : 'FIB!'}</div></div>
      <p class="credit">${creditLine(ph)} · <button class="report" data-act="report" data-silent="1">⚑ Report</button></p>
      ${twist ? `<p class="banner-chip twist ${c} step">🌀 Twist tile: ${esc(fb.name)} <b>had to ${c === 'truth' ? 'tell the truth' : 'fib'}</b></p>` : ''}
      <div class="calls">${calls}</div>
      <p class="result-line step">${line}</p>
      ${mult > 1 ? `<p class="banner-chip gold step">★ Golden photo: points ×2</p>` : ''}
      ${G.bonuses && tile ? `
        <div class="claim step">
          <div class="mini-board">${G.board.map((t, i) => tileHTML(i === G.tile ? { ...t, owner: undefined } : t, i, { current: G.tile })).join('')}</div>
          <p>${claimed
            ? `Tile claimed by <b style="color:${fb.color}">${esc(fb.name)}</b>!${lines.length ? `<br><span class="line-bonus">Three in a row! +${lines.length * LINE_BONUS}</span>` : ''}`
            : `Tile <b>busted</b>. ${esc(fb.name)} needed to fool ${Math.ceil(gs.length / 2)}.`}</p>
        </div>` : ''}
      ${scoreList(deltas, before)}
      <div class="foot"><button class="btn primary" data-act="next">${last ? 'Final scores' : 'Next turn'}</button></div>`,
    on: {
      next: () => (last ? final() : passPhone()),
      report: (_a, el) => reportPhoto(ph, el),
    },
  });

  // --- the fanfare, step by step
  const truthy = c === 'truth';
  sfx.crash(); sfx.slam();
  later(() => (truthy ? sfx.truth() : sfx.fib()), 220);
  truthy ? haptic.good() : haptic.bad();
  flash(truthy ? 'rgba(25,179,107,.55)' : 'rgba(255,61,110,.55)');
  shake(app, 3, 500);
  confetti({ colors: truthy ? ['#19b36b', '#7dffb3', '#e6dc17', '#ffffff'] : ['#ff3d6e', '#ffb3c6', '#6a0ce8', '#ffffff'], y: 0.3 });

  let at = 1100;
  const step = (fn: () => void, gap: number) => { later(fn, at); at += gap; };
  const show = (sel: string) => app.querySelector(sel)?.classList.add('in');

  // Each guesser's call flips over, one at a time.
  app.querySelectorAll<HTMLElement>('.call').forEach(el => step(() => {
    el.classList.add('in');
    el.classList.contains('right') ? sfx.right() : sfx.wrong();
  }, 380));
  if (twist) step(() => { show('.banner-chip.twist'); sfx.twist(); }, 700);
  step(() => {
    show('.result-line');
    if (everyone) { sfx.cheer(); confetti({ count: 90, y: 0.6, spread: 1.4 }); haptic.good(); }
    else if (fooled === 0) sfx.aww();
    else sfx.ooh();
  }, 900);
  if (mult > 1) step(() => { show('.banner-chip.gold'); sfx.golden(); }, 700);
  if (G.bonuses && tile && G.tile !== undefined) {
    const idx = G.tile;
    step(() => {
      show('.claim');
      const cell = app.querySelector<HTMLElement>(`.mini-board [data-i="${idx}"]`);
      if (!cell) return;
      if (claimed) {
        cell.outerHTML = tileHTML(G.board[idx], idx, { current: idx }).replace('class="', 'class="claim-pop ');
        sfx.punch(); haptic.thud();
      } else { cell.outerHTML = tileHTML(G.board[idx], idx, { current: idx }).replace('class="', 'class="bust-pop '); sfx.wrong(); }
    }, lines.length ? 700 : 500);
    if (lines.length) step(() => {
      lines.flat().forEach(i => app.querySelector(`.mini-board [data-i="${i}"]`)?.classList.add('lit'));
      show('.line-bonus');
      sfx.line(); confetti({ count: 70, y: 0.55, colors: [fb.color, '#ffffff', '#e6dc17'] });
    }, 900);
  }
  // Points roll up.
  step(() => {
    let coin = 0;
    app.querySelectorAll<HTMLElement>('.score-row .pts[data-to]').forEach(el => {
      const from = +el.textContent!, to = +el.dataset.to!;
      el.closest('.score-row')!.classList.add('counting');
      countUp(el, from, to, 140, () => sfx.coin(coin++));
    });
    app.querySelectorAll('.delta').forEach(d => d.classList.add('in'));
  }, 900);
  step(() => {
    document.getElementById('stamp')?.classList.add('settled');
    music('menu');
  }, 0);
}

/** Two taps: report & hide this photo. Player photos also go back to the admin queue. */
function reportPhoto(ph: Photo, el: HTMLElement) {
  if (el.dataset.armed !== '1') {
    el.dataset.armed = '1'; el.textContent = 'Tap again to report & hide this photo';
    later(() => { if (el.isConnected) { el.dataset.armed = ''; el.textContent = '⚑ Report'; } }, 3000);
    return;
  }
  hidePhoto(ph.id);
  if (ph.community) community.report(ph.id, 'inappropriate').catch(() => {});
  el.textContent = 'Reported. You won’t see it again.';
  (el as HTMLButtonElement).disabled = true;
  sfx.toggle(false);
}

function scoreList(deltas?: number[], before?: number[]) {
  const top = Math.max(...G.players.map(p => p.score));
  const many = G.players.length > 5;
  return `<div class="scores ${many ? 'two' : ''}">${G.players
    .map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p, i }) => `
      <div class="score-row ${p.score === top && top > 0 ? 'lead' : ''}">
        <span class="dot" style="background:${p.color}"></span>
        <span class="n">${esc(p.name)}</span>
        ${deltas ? `<span class="delta ${deltas[i] ? '' : 'zero'}">${deltas[i] ? '+' + deltas[i] : ''}</span>` : ''}
        ${before && deltas?.[i] ? `<span class="pts" data-to="${p.score}">${before[i]}</span>` : `<span class="pts">${p.score}</span>`}
      </div>`).join('')}</div>`;
}

function awards() {
  const best = (key: 'fooled' | 'correct' | 'tiles') => {
    const top = Math.max(...G.players.map(p => p[key] ?? 0));
    const winners = G.players.filter(p => (p[key] ?? 0) === top);
    // No award if nobody scored it, or the whole table tied for it.
    return top > 0 && winners.length < G.players.length ? winners : [];
  };
  const names = (ps: Player[]) => ps.map(p => `<b style="color:${p.color}">${esc(p.name)}</b>`).join(' & ');
  const liar = best('fooled'), detector = best('correct'), boss = G.bonuses ? best('tiles') : [];
  const out: string[] = [];
  if (liar.length) out.push(`<div class="award"><span>🎭</span><div><small>Smoothest fibber</small>${names(liar)} fooled ${liar[0].fooled} ${liar[0].fooled === 1 ? 'person' : 'people'}</div></div>`);
  if (detector.length) out.push(`<div class="award"><span>🔍</span><div><small>Human lie detector</small>${names(detector)} called ${detector[0].correct} right</div></div>`);
  if (boss.length) out.push(`<div class="award"><span>🧩</span><div><small>Board boss</small>${names(boss)} claimed ${boss[0].tiles} ${boss[0].tiles === 1 ? 'tile' : 'tiles'}</div></div>`);
  return out.length ? `<div class="awards">${out.join('')}</div>` : '';
}

function final() {
  clearSave();
  stayAwake(false);
  gameFinished();
  const top = Math.max(...G.players.map(p => p.score));
  const winners = G.players.filter(p => p.score === top);
  const next = (go: () => void) => async () => { await betweenGames(hold); go(); };
  screen({
    mood: 'wide',
    back: 'menu',
    music: null,
    ad: true,
    panel: `
      <div class="crown">👑</div>
      <h1 class="title logo name-big winner" style="color: var(--face)">${winners.map(w => esc(w.name)).join(' & ')}</h1>
      <p class="sub">${winners.length > 1 ? 'Tied for the win!' : 'Master of truth and lies.'}</p>
      ${awards()}
      ${scoreList()}
      <div class="foot row">
        <button class="btn small" data-act="home">Menu</button>
        <button class="btn primary small" data-act="again">Rematch</button>
      </div>`,
    on: {
      home: next(menu),
      // Rematch: same crew, next player goes first.
      again: next(() => startGame(G.mode, G.players.map(p => p.name), G.turnsEach, G.timer, G.offset + 1)),
    },
  });
  sfx.fanfare(); haptic.good();
  confetti({ count: 180 });
  later(() => confetti({ count: 120, x: 0.2, y: 0.5 }), 700);
  later(() => confetti({ count: 120, x: 0.8, y: 0.5 }), 1100);
  later(() => music('celebrate'), 2600);
}

// ---------------------------------------------------------------- boot
lockPortrait();
menu();
loadPhotos().then(() => {
  const fan = app.querySelector('.polaroids');
  if (fan) fan.innerHTML = polaroids(); // fill in the menu fan once photos arrive
  refreshCommunity();
}).catch(() => toast('Could not load photos. Check your connection and restart.'));

// Installable web app: cache the game for offline play (web only; the native app bundles everything).
if (!isNative && import.meta.env.PROD && import.meta.env.MODE !== 'single' && location.protocol === 'https:') {
  try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* sandboxed: fine */ }
}
