import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './style.css';
import { eyes, eyesSVG, type Mood } from './eyes';
import { music, musicRate, sfx, hold, type Track } from './audio';
import {
  loadPhotos, drawPhotos, markSeen, photoCount, allPhotos, creditLine, setCommunityPhotos, communityCount,
  hidePhoto, resetSeen, setBlocked, type Photo,
} from './photos';
import { haptic, stayAwake, onBack, onPause, lockPortrait, isNative } from './native';
import { fibIdea } from './fibs';
import { settings, setSetting, onSettings, type Settings } from './settings';
import {
  makeBoard, scoreTurn, specialOf, isSoleLeader, SPECIALS, LINE_BONUS, SPEED_SECONDS,
  type Tile, type Choice, type Special, type EventKind, type PlayerStats,
} from './board';
import { ART, badge, surpriseCard, surpriseName, surpriseRule, surpriseScore, type Surprise } from './surprises';
import { confetti, shake, flash, countUp } from './fx';
import { community, prepareImage, RULES, REPORT_REASONS, sendReport, flushReports, alreadyReported, type ReportReason } from './community';
import { adsOn, bannerHTML, banner, removeAll, gameStarted, gameFinished, betweenGames, privacyOptions } from './ads';
import { premium } from './premium';
import { config } from './config';

// ---------------------------------------------------------------- state
interface Player extends PlayerStats {
  color: string;
}
interface Game {
  v: 3;
  mode: 'duel' | 'party';
  players: Player[];
  turnsEach: number;
  timer: number;           // seconds to describe, 0 = no timer
  turn: number;            // 0-based
  offset: number;          // who goes first (rotates on rematch)
  bonuses: boolean;        // mystery tiles on for this game
  powerUps: boolean;       // bonus rules on for this game
  doubled: Record<number, boolean>; // who doubled down this turn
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
// The store apps only offer photo submissions once the online photo service is connected
// (demo mode keeps photos on one device, which only makes sense in the web preview).
// Moderation is never in the app: it's the admin.html website.
const canSubmit = community.kind !== 'demo' || !isNative;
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
  const sheet = document.querySelector<HTMLElement>('.sheet-back');
  if (sheet) { sheet.dispatchEvent(new Event('close')); return true; }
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
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...G, photo: undefined, choice: undefined, tile: undefined, votes: {}, doubled: {} })); } catch {} }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
function savedGame(): Game | null {
  try {
    const g = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    if (!(g?.v === 2 || g?.v === 3) || !(g.players?.length >= 2) || g.turn >= g.turnsEach * g.players.length) return null;
    return { ...g, v: 3, bonuses: g.bonuses ?? false, powerUps: g.powerUps ?? false, doubled: {} };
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
        <button class="btn primary mode-btn" data-act="setup:duel">1 vs 1<small>Showdown for the board</small></button>
        <button class="btn primary mode-btn" data-act="setup:party">Party Mode<small>3–10 players · mystery night</small></button>
        <button class="btn" data-act="howto">How to Play</button>
      </div>
      <div class="menu-foot">
        <button class="btn ghost" data-act="settings">⚙️ Settings</button>
        ${canSubmit ? `<button class="btn ghost" data-act="submit">📸 Add a photo</button>` : ''}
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
      <h3>Two ways to play</h3>
      <div class="modes">
        <div class="mode-card duel"><b>1 vs 1 · Showdown</b><span>A battle for the board. Fool your rival to <b>claim</b> the tile. Three in a row: <b>+${LINE_BONUS}</b>.</span></div>
        <div class="mode-card party"><b>Party · Mystery night</b><span>3–10 players. The board is full of surprises, there's a <b>bounty</b> on the leader, and lone wolves get paid.</span></div>
      </div>
      <h3>Surprise tiles</h3>
      <p>Every tile looks the same, but most hide a surprise. You only find out when you punch it out. Only a few are plain photos.</p>
      <p><b>Handicaps</b> make fibbing harder, so they pay more. <b>Advantages</b> make it easier, so getting caught costs you. <b>Gambles</b> raise the stakes.</p>
      <ul class="surprise-guide">
        <li>${badge('golden', 34)}<span><b>Golden photo</b><br><span class="score-note">🏆 Every point scored that turn is doubled, for everyone</span></span></li>
        ${(Object.keys(SPECIALS) as Special[]).map(k => `<li>${badge(k, 34)}<span><b>${SPECIALS[k].name.replace('!', '')}</b>${SPECIALS[k].only ? ` <i>(${SPECIALS[k].only === 'duel' ? '1 vs 1' : 'Party'})</i>` : ''}<br>${SPECIALS[k].text({ twist: 'fib', character: 'a pirate' } as Tile).replace(/must fib/, 'must tell the truth, or must fib')}. <span class="score-note">🏆 ${SPECIALS[k].score}</span></span></li>`).join('')}
      </ul>
      <h3>Bonus rules</h3>
      <ul>
        <li>💰 <b>Double down</b> (a few per game): right = +2, wrong = the Fibber gets +1</li>
        <li>🔥 <b>Hot streak</b>: every 3 right calls in a row, +1</li>
        <li>🏁 <b>Final round</b>: the last lap is worth double</li>
        <li>🐺 <b>Lone wolf</b> (Party): the only one who called it right, +1</li>
        <li>👑 <b>Bounty</b> (Party): catch the leader fibbing, +1</li>
      </ul>
      <p class="sub small left">Turn surprises or bonus rules off in Settings for a simpler game.</p>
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
        ${sw('boardBonuses', 'Surprise tiles', 'Golden ★ and hidden surprise tiles. In 1 vs 1: claim tiles, three in a row')}
        ${sw('powerUps', 'Bonus rules', 'Double down, hot streaks, final round. Party: lone wolf, bounty')}
        ${sw('reduceMotion', 'Reduce motion', 'No confetti, shaking or bouncing')}
      </section>
      <section><h3>Photos</h3>
        ${sw('communityPhotos', 'Player photos', 'Mix approved player-submitted photos into the deck')}
        ${canSubmit ? `<button class="btn small" data-act="submit">📸 Submit a photo</button>` : ''}
        <div class="row"><button class="btn small" data-act="reseen">Reshuffle deck</button><button class="btn small" data-act="credits">Credits</button></div>
        ${community.kind === 'demo' && !isNative ? `<button class="btn small" data-act="review">🛡️ Review photos &amp; reports</button>
          <p class="sub small left">Demo: the moderator page, for submissions and reports made on this device.</p>` : ''}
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
      review: () => { location.href = 'admin.html'; },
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
  const min = mode === 'duel' ? 2 : 3, max = mode === 'duel' ? 2 : 10;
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
        <p class="sub small mode-blurb">${mode === 'duel'
          ? '⚔️ Showdown: fool your rival to claim tiles. Three in a row wins big.'
          : '🎉 Mystery night: 3–10 players, a board full of surprises, bounties and heists.'}</p>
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
        <p class="sub small">${names.length * turnsEach} turns · about ${Math.max(5, Math.round(names.length * turnsEach * ((timer || 60) + 50) / 60 / 5) * 5)} minutes${settings.boardBonuses ? ' · surprises on' : ''}${settings.powerUps ? ' · bonus rules on' : ''}</p>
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
    bonuses: settings.boardBonuses, powerUps: settings.powerUps, doubled: {},
    players: names.map((name, i) => ({
      name, color: COLORS[i], score: 0, fooled: 0, correct: 0, tiles: 0,
      chips: settings.powerUps ? Math.max(2, turnsEach) : 0, streak: 0, bestStreak: 0, fibs: 0, truths: 0, wolves: 0,
    })),
    board: [],
  };
  newBoard();
  stayAwake(true);
  gameStarted();
  passPhone();
}

function newBoard() {
  G.board = makeBoard(drawPhotos(9), { tiles: G.bonuses, duel: G.mode === 'duel' });
}

// ---------------------------------------------------------------- the turn
/** 1 vs 1: a versus scoreboard and the board. Party: the top of the leaderboard. */
function standings() {
  if (G.mode === 'duel') {
    const [a, b] = G.players;
    // One row: the board sits between the two scores (it *is* the versus).
    return `<div class="versus">
        <span class="vs-p" style="--c:${a.color}"><b>${esc(a.name)}</b><i>${a.score}</i></span>
        ${G.bonuses ? `<div class="mini-board pass-board">${G.board.map((t, i) => tileHTML(t, i)).join('')}</div>` : '<span class="vs-x">VS</span>'}
        <span class="vs-p" style="--c:${b.color}"><b>${esc(b.name)}</b><i>${b.score}</i></span>
      </div>`;
  }
  if (!G.turn) return '';
  const top = [...G.players].sort((x, y) => y.score - x.score).slice(0, 3);
  return `<div class="podium">${top.map((p, n) => `
      <span class="pod" style="--c:${p.color}">${n === 0 && p.score > 0 ? '<em>👑</em>' : ''}<b>${esc(p.name)}</b><i>${p.score}</i></span>`).join('')}</div>`;
}

function passPhone() {
  save();
  const p = fibber();
  const finalStart = G.powerUps && G.turn === totalTurns() - G.players.length && G.turn > 0;
  sfx.whoosh();
  if (finalStart) later(() => { sfx.fanfare(); confetti({ count: 60, y: 0.2 }); }, 300);
  screen({
    mood: 'shifty',
    face: 'compact',
    panelClass: `center pass ${G.mode}`,
    music: 'sneak',
    ad: true,
    panel: `
      <p class="sub">Turn ${G.turn + 1} of ${totalTurns()}</p>
      ${finalStart ? `<div class="final-banner">🏁 Final round! <b>Double points</b></div>` : isFinalRound() ? `<p class="sub small">🏁 Final round · double points</p>` : ''}
      ${standings()}
      <h2 class="heading">Pass the phone to</h2>
      ${avatar(p, `<p class="sub">Everyone else… look away! 🙈</p>`)}
      <div class="spacer"></div>
      <button class="btn primary" data-act="ready">I'm ${esc(p.name)}</button>
      <button class="btn ghost slim" data-act="quit">Quit game</button>`,
    on: { ready: pickTile },
  });
}

function tileHTML(t: Tile, i: number, opts: { pickable?: boolean; current?: number } = {}) {
  const owner = t.owner !== undefined && t.owner >= 0 ? G.players[t.owner] : null;
  const sp = specialOf(t);
  // Party mode: a used tile shows what was hiding under it.
  const found = t.used && !owner && t.owner !== -1 && (sp || t.golden) ? badge(sp ?? 'golden', 40) : '';
  const cls = ['tile', t.used ? 'used' : '', owner ? 'own' : '', t.owner === -1 ? 'bust' : '',
    found ? 'found' : '', opts.current === i ? 'current' : ''].join(' ');
  const inner = owner ? `<span class="own-mark">${initial(owner)}</span>`
    : t.owner === -1 ? '<span class="bust-mark">✕</span>'
    : found ? `<span class="found-mark">${found}</span>`
    : ffBadge;
  const label = owner ? `Claimed by ${esc(owner.name)}` : t.used ? 'Used' : 'Photo';
  return opts.pickable
    ? `<button class="${cls}" style="${owner ? `--c:${owner.color}` : ''}" data-act="pick:${i}" data-silent="1" aria-label="${label} tile ${i + 1}">${inner}</button>`
    : `<div class="${cls}" style="${owner ? `--c:${owner.color}` : ''}" data-i="${i}">${inner}</div>`;
}

const isFinalRound = () => G.powerUps && G.turn >= totalTurns() - G.players.length;
const currentTile = () => (G.tile !== undefined ? G.board[G.tile] : undefined);
const currentSpecial = () => (G.bonuses ? specialOf(currentTile()) : undefined);
/** What the Fibber found under this tile, golden included. */
const currentSurprise = (): Surprise | undefined => currentSpecial() ?? (G.bonuses && currentTile()?.golden ? 'golden' : undefined);
const chip = (sp: Surprise, t: Tile) =>
  `<div class="banner-chip special ${sp}" style="--sc:${ART[sp].color}">${badge(sp)}<span><strong>${surpriseName(sp)}</strong> ${surpriseRule(sp, t)}<em>🏆 ${surpriseScore(sp)}</em></span></div>`;

/** Chips announcing this turn's modifiers. `secret` also shows the twist (Fibber's eyes only). */
function modifierChips(secret: boolean) {
  const t = currentTile(), sp = currentSpecial(), out: string[] = [];
  if (G.bonuses && t?.golden) out.push(chip('golden', t));
  if (isFinalRound()) out.push(`<div class="banner-chip final">🏁 Final round: double points</div>`);
  if (G.powerUps && G.mode === 'party' && isSoleLeader(G.players, fibberIdx())) {
    out.push(`<div class="banner-chip bounty">👑 Bounty! ${esc(fibber().name)} is in the lead: catch them for <b>+1</b></div>`);
  }
  if (sp && t && (secret || !SPECIALS[sp].secret)) {
    out.push(chip(sp, t));
  }
  return out.join('');
}

const SPECIAL_SFX: Record<Surprise, () => void> = {
  golden: () => sfx.golden(),
  twist: () => sfx.twist(), pick2: () => { sfx.shutter(); sfx.flip(); }, blind: () => { sfx.ooh(); sfx.lock(); },
  blur: () => sfx.whoosh(), speed: () => { sfx.tick(); sfx.tock(); sfx.buzzer(); }, sentence: () => sfx.bell(),
  silent: () => sfx.back(), character: () => sfx.spin(), allin: () => { sfx.slam(); sfx.drumroll(0.6); },
  lucky: () => { sfx.coin(0); sfx.sparkle(); }, thief: () => { sfx.whoosh(); sfx.punch(); }, heist: () => { sfx.whoosh(); sfx.coin(2); },
};

function pickTile() {
  if (G.board.every(t => t.used)) { newBoard(); toast('Fresh board!'); }
  const duel = G.mode === 'duel';
  screen({
    mood: 'down',
    face: 'compact',
    music: 'sneak',
    panel: `
      <h2 class="heading">Choose an image</h2>
      <div class="board wiggle">${G.board.map((t, i) => tileHTML(t, i, { pickable: true })).join('')}</div>
      ${G.bonuses
        ? `<p class="sub small">Most tiles hide a surprise. A few are just photos. Which one?${duel ? `<br>Fool your rival to claim the tile · 3 in a row = +${LINE_BONUS}` : ''}</p>`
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
        const go = () => (currentSpecial() === 'pick2' ? choosePhoto() : showPhoto());
        later(() => (currentSurprise() ? surpriseReveal(go) : go()), 560);
      },
    },
  });
}

/** The tile flips over into a big, unmistakable surprise card. */
function surpriseReveal(next: () => void) {
  const t = currentTile()!, sp = currentSurprise()!;
  const label = sp === 'pick2' ? 'Show me both' : sp === 'blind' ? 'Okay, no peeking' : 'Show me the photo';
  screen({
    face: 'none', mood: 'wide', music: 'keep', panelClass: 'surprise',
    panel: `${surpriseCard(sp, t)}<div class="foot"><button class="btn primary" data-act="go">${label}</button></div>`,
    on: { go: next },
  });
  SPECIAL_SFX[sp](); haptic.alarm();
  later(() => sfx.sparkle(), 450);
  confetti({ colors: [ART[sp].color, '#ffffff', '#ffd23f'], count: 80, y: 0.3 });
}

/** 🖼️ Pick one: two photos, the Fibber keeps the one they like. */
function choosePhoto() {
  const t = currentTile()!;
  const alt = drawPhotos(1, G.board.map(b => b.photo.id))[0] ?? t.photo;
  const opts = [t.photo, alt];
  screen({
    mood: 'wide', face: 'compact', music: 'keep', panelClass: 'choose',
    panel: `
      ${modifierChips(true)}
      <div class="two-photos">${opts.map((o, i) => `
        <button class="photo-choice" data-act="take:${i}"><img src="${o.src}" alt=""><span>Use this one</span></button>`).join('')}
      </div>`,
    on: {
      take: i => {
        const ph = opts[+i];
        t.photo = ph; G.photo = ph; markSeen(ph.id);
        sfx.shutter(); haptic.lock();
        showPhoto(true);
      },
    },
  });
}

function showPhoto(chosen = false) {
  const ph = G.photo!, t = currentTile()!, sp = currentSpecial();
  const forced = sp === 'twist' ? t.twist : undefined;
  const blind = sp === 'blind';
  sfx.shutter();
  screen({
    mood: sp ? 'wide' : 'down',
    face: 'compact',
    music: 'keep',
    panel: `
      ${chosen ? modifierChips(false) : modifierChips(true)}
      ${blind
        ? `<div class="photo-wrap blind"><div class="cover"><span>🙈</span><p>No peeking. Decide first!</p></div></div>`
        : `<div class="photo-wrap"><img src="${ph.src}" alt=""></div>
      <p class="credit">${creditLine(ph)}</p>`}
      <p class="sub">${forced ? 'No choice this time. Keep a straight face!' : blind ? 'Truth or Fib… without looking?' : 'Describe it for real… or fib?'}</p>
      <div class="row">
        <button class="btn chunky truth" data-act="lock:truth" ${forced === 'fib' ? 'disabled' : ''}>Truth</button>
        <button class="btn chunky fib" data-act="lock:fib" ${forced === 'truth' ? 'disabled' : ''}>Fib</button>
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
  const secs = currentSpecial() === 'speed' ? SPEED_SECONDS : G.timer;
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
      ${modifierChips(false)}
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
        <button class="btn primary" data-act="go">${secs ? 'Start the clock' : 'Start describing'}</button>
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
  const ph = G.photo!, p = fibber(), sp = currentSpecial();
  const secs = sp === 'speed' ? SPEED_SECONDS : G.timer;
  sfx.bell();
  screen({
    mood: 'shifty',
    face: 'compact',
    panelClass: 'center',
    music: 'describe',
    panel: `
      <p class="sub"><b style="color:${p.color}">${esc(p.name)}</b> is describing their photo</p>
      ${modifierChips(false)}
      <div class="big-num" id="clock">${secs || 'GO!'}</div>
      ${sp === 'silent'
        ? `<div class="hint"><b>Guessers:</b> not a word! Just watch their face… 🤐</div>`
        : sp === 'sentence'
        ? `<div class="hint"><b>One sentence only!</b> After that, ${esc(p.name)} can only answer <b>yes</b> or <b>no</b>.</div>`
        : `<div class="hint"><b>Guessers:</b> grill them! “What colour is it?” “Who's in the background?” “Why is it doing that?”</div>`}
      <div class="spacer"></div>
      <div class="row">
        <button class="btn small no-callout" data-act="peek" data-silent="1" id="peek">👀 Hold to peek</button>
        <button class="btn primary small" data-act="vote">${secs ? 'Done early' : 'Time to vote'}</button>
      </div>
      <div class="peek" id="peekwrap" hidden><img src="${ph.src}" alt=""></div>`,
    on: { vote: () => vote(false), peek: () => {} },
  });
  // Press-and-hold peek, for the describer.
  const peekBtn = document.getElementById('peek')!, wrap = document.getElementById('peekwrap')!;
  const show = (v: boolean) => (wrap.hidden = !v);
  peekBtn.addEventListener('pointerdown', e => { e.preventDefault(); show(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => peekBtn.addEventListener(ev, () => show(false)));

  if (!secs) return;
  // Deadline-based so it stays accurate even if the browser throttles timers.
  const clock = document.getElementById('clock')!;
  const endAt = Date.now() + secs * 1000;
  let shown = secs;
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
  G.doubled = {};
  const n = G.players.length, f = fibberIdx();
  const order = Array.from({ length: n - 1 }, (_, k) => (f + 1 + k) % n);
  if (currentSpecial() === 'blur') return blurClue(() => passToVoter(order, 0, timeUp));
  passToVoter(order, 0, timeUp);
}

/** 🔎 Blurry clue: a smeared glimpse of the REAL photo. Does it match what they described? */
function blurClue(next: () => void) {
  sfx.whoosh(); haptic.alarm();
  screen({
    mood: 'wide', face: 'compact', panelClass: 'center', music: 'tension',
    panel: `
      <h2 class="heading">🔎 Blurry clue</h2>
      <p class="sub">Here's the real photo… sort of. Does it match what you heard?</p>
      <div class="photo-wrap blurred"><img src="${G.photo!.src}" alt=""></div>
      <div class="clue-bar"><i id="cluebar"></i></div>
      <button class="btn primary" data-act="go">Start voting</button>`,
    on: { go: next },
  });
  later(() => document.getElementById('cluebar')?.classList.add('run'), 50);
  later(next, 5000);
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
  const voter = order[k], fb = fibber(), me = G.players[voter];
  const chips = G.powerUps ? me.chips ?? 0 : 0;
  let dd = false;
  screen({
    mood: 'center',
    panelClass: 'center',
    music: 'tension',
    panel: `
      <p class="sub">${esc(me.name)}, be honest…${G.powerUps && (me.streak ?? 0) >= 2 ? ` <span class="streak">🔥 ${me.streak} in a row</span>` : ''}</p>
      <h2 class="heading">Was <span class="who" style="color:${fb.color}">${esc(fb.name)}</span><br>telling the truth?</h2>
      <div class="spacer"></div>
      <div class="stack">
        <button class="btn chunky truth" data-act="cast:truth">Truth</button>
        <button class="btn chunky fib" data-act="cast:fib">Fib</button>
      </div>
      ${G.powerUps ? `<button class="dd" data-act="dd" data-silent="1" ${chips ? '' : 'disabled'} aria-pressed="false">
        <span class="dd-coin">💰</span><span><b>Double down</b><small>${chips
          ? `Sure about this? Right = +2, wrong = ${esc(fb.name)} +1 · ${chips} left`
          : 'No double downs left this game'}</small></span></button>` : ''}
      <div class="spacer"></div>`,
    on: {
      dd: (_a, el) => {
        dd = !dd;
        el.classList.toggle('on', dd); el.setAttribute('aria-pressed', String(dd));
        dd ? (sfx.coin(3), haptic.thud()) : sfx.toggle(false);
      },
      cast: c => {
        G.votes[voter] = c as Choice;
        if (dd && chips) { G.doubled[voter] = true; me.chips = chips - 1; }
        sfx.lock(); haptic.lock();
        screen({
          mood: 'smug', panelClass: 'center', music: 'tension',
          panel: `<div class="spacer"></div><div class="lock-icon">${dd ? '💰' : '🔒'}</div><h2 class="heading">${dd ? 'Doubled down!' : 'Vote locked'}</h2>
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
  const dds = gs.filter(({ i }) => G.doubled[i]).length;
  screen({
    mood: 'shifty',
    face: 'compact',
    music: null,
    panelClass: 'center',
    panel: `
      <p class="sub">The table says…</p>
      <div class="tally"><span class="tally-t">${t} Truth</span><span class="tally-f">${f} Fib</span></div>
      ${dds ? `<p class="sub small">💰 ${dds} ${dds === 1 ? 'player' : 'players'} doubled down</p>` : ''}
      <h2 class="heading">${esc(fibber().name)} was telling…</h2>
      <div class="photo-wrap reveal-photo rolling"><div class="cover">${ffBadge.replace('class="ff"', 'class="ff drum"')}</div></div>
      <div class="dots"><i></i><i></i><i></i></div>`,
  });
  sfx.drumroll(ROLL / 1000);
  // Build-up: the screen shakes harder as the roll gets louder.
  [0.35, 0.6, 0.8].forEach((at, n) => later(() => { shake(app, n + 1, 450); haptic.tap(); }, ROLL * at));
  later(revealResult, ROLL);
}

const EVENT_SFX: Record<EventKind, () => void> = {
  'dd-win': () => { sfx.coin(0); sfx.coin(4); }, 'dd-lose': () => sfx.wrong(), wolf: () => { sfx.ooh(); sfx.sparkle(); },
  streak: () => sfx.sparkle(), golden: () => sfx.golden(), final: () => sfx.line(),
  'allin-win': () => { sfx.line(); sfx.cheer(); }, 'allin-lose': () => { sfx.slam(); sfx.aww(); }, 'allin-safe': () => sfx.toggle(false),
  'heist-win': () => { sfx.slam(); sfx.coin(1); sfx.coin(3); }, 'heist-fail': () => sfx.error(), lucky: () => { sfx.coin(0); sfx.sparkle(); },
  bounty: () => { sfx.fanfare(); }, thief: () => { sfx.whoosh(); sfx.punch(); },
  perk: () => { sfx.line(); }, cost: () => { sfx.wrong(); sfx.coin(1); }, miss: () => sfx.toggle(false),
};

function revealResult() {
  const ph = G.photo!, c = G.choice!, f = fibberIdx(), fb = fibber();
  const tile = currentTile(), sp = currentSpecial(), duel = G.mode === 'duel';
  const before = G.players.map(p => p.score);
  const r = scoreTurn({
    players: G.players, fibber: f, choice: c, votes: G.votes, doubled: G.doubled ?? {},
    board: G.board, tileIdx: G.tile, tilesOn: G.bonuses, powerUps: G.powerUps, duel, finalRound: isFinalRound(),
  }, esc);
  const gs = guessers();
  const line = r.everyone
    ? `${esc(fb.name)} fooled <b>everyone</b>!${gs.length >= 2 ? ' +1 bonus 🎉' : ''}`
    : r.fooled === 0 ? `Nobody fell for it. Sharp eyes!` : `${esc(fb.name)} fooled ${r.fooled} of ${gs.length}.`;
  const last = G.turn + 1 >= totalTurns();
  const calls = gs.map(({ p, i }) => {
    const v = G.votes[i], right = v === c;
    return `<span class="call ${right ? 'right' : 'wrong'}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}
      <b>${v === 'truth' ? 'Truth' : 'Fib'}</b>${G.doubled[i] ? '💰' : ''}${right ? '✓' : '✗'}</span>`;
  }).join('');
  const twist = sp === 'twist';
  const claimBoard = G.bonuses && duel && tile && G.tile !== undefined;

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
      <p class="credit split"><span>${creditLine(ph)}</span><button class="report" data-act="report" data-silent="1">⚑ Report</button></p>
      ${twist ? `<p class="banner-chip twist ${c} step">🌀 Twist tile: ${esc(fb.name)} <b>had to ${c === 'truth' ? 'tell the truth' : 'fib'}</b></p>` : ''}
      <div class="calls">${calls}</div>
      <p class="result-line step">${line}</p>
      ${r.events.length ? `<div class="events">${r.events.map(e => `<p class="event ${e.kind} step"><span>${e.icon}</span><span>${e.html}</span></p>`).join('')}</div>` : ''}
      ${claimBoard ? `
        <div class="claim step">
          <div class="mini-board">${G.board.map((t, i) => tileHTML(i === G.tile ? { ...t, owner: undefined } : t, i, { current: G.tile })).join('')}</div>
          <p>${r.claimed
            ? `Tile claimed by <b style="color:${fb.color}">${esc(fb.name)}</b>!${r.lines.length ? `<br><span class="line-bonus">Three in a row! +${r.lines.length * LINE_BONUS}</span>` : ''}`
            : `Tile <b>busted</b>. ${esc(fb.name)} needed to fool their rival.`}</p>
        </div>` : ''}
      ${scoreList(r.deltas, before)}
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
  // On a crowded table the list can still be taller than the screen: follow along as things land.
  const follow = (el: Element | null) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const show = (sel: string) => { const el = app.querySelector(sel); el?.classList.add('in'); follow(el); };

  // Each guesser's call flips over, one at a time (faster with a big table).
  const callGap = gs.length > 5 ? 220 : 380;
  app.querySelectorAll<HTMLElement>('.call').forEach(el => step(() => {
    el.classList.add('in');
    el.classList.contains('right') ? sfx.right() : sfx.wrong();
  }, callGap));
  if (twist) step(() => { show('.banner-chip.twist'); sfx.twist(); }, 700);
  step(() => {
    show('.result-line');
    // The photo has had its moment: shrink it so the points fit below.
    app.querySelector('.panel.reveal')?.classList.add('shrunk');
    app.querySelector('.face')?.classList.add('tiny');
    if (r.everyone) { sfx.cheer(); confetti({ count: 90, y: 0.6, spread: 1.4 }); haptic.good(); }
    else if (r.fooled === 0) sfx.aww();
    else sfx.ooh();
  }, 900);
  // Bonuses land one by one.
  app.querySelectorAll<HTMLElement>('.event').forEach((el, n) => step(() => {
    el.classList.add('in'); follow(el);
    EVENT_SFX[r.events[n].kind]();
    if (['allin-win', 'heist-win', 'bounty', 'perk'].includes(r.events[n].kind)) { shake(app, 2, 400); confetti({ count: 60, y: 0.55 }); }
    haptic.thud();
  }, 800));
  if (claimBoard) {
    const idx = G.tile!;
    step(() => {
      show('.claim');
      const cell = app.querySelector<HTMLElement>(`.mini-board [data-i="${idx}"]`);
      if (!cell) return;
      if (r.claimed) {
        cell.outerHTML = tileHTML(G.board[idx], idx, { current: idx }).replace('class="', 'class="claim-pop ');
        sfx.punch(); haptic.thud();
      } else { cell.outerHTML = tileHTML(G.board[idx], idx, { current: idx }).replace('class="', 'class="bust-pop '); sfx.wrong(); }
    }, r.lines.length ? 700 : 500);
    if (r.lines.length) step(() => {
      r.lines.flat().forEach(i => app.querySelector(`.mini-board [data-i="${i}"]`)?.classList.add('lit'));
      show('.line-bonus');
      sfx.line(); confetti({ count: 70, y: 0.55, colors: [fb.color, '#ffffff', '#e6dc17'] });
    }, 900);
  }
  // Points roll up (or down, after a heist).
  step(() => {
    let coin = 0;
    app.querySelectorAll<HTMLElement>('.score-row .pts[data-to]').forEach(el => {
      const from = +el.textContent!, to = +el.dataset.to!;
      el.closest('.score-row')!.classList.add('counting');
      if (to < from) { el.textContent = String(to); el.classList.add('drop'); return; }
      countUp(el, from, to, 140, () => sfx.coin(coin++));
    });
    app.querySelectorAll('.delta').forEach(d => d.classList.add('in'));
    follow(app.querySelector('.panel.reveal .scores'));
  }, 900);
  step(() => {
    document.getElementById('stamp')?.classList.add('settled');
    music('menu');
  }, 0);
}

/** Two taps: report & hide this photo. Player photos also go back to the admin queue. */
// Report sheet: pick a reason, say why (optional), send. Works on every photo, bundled ones too.
// It's an overlay rather than a screen, so the reveal (and its timers) carries on underneath.
function reportPhoto(ph: Photo, el: HTMLElement) {
  const done = () => { el.textContent = '⚑ Reported'; (el as HTMLButtonElement).disabled = true; };
  if (alreadyReported(ph.id)) { done(); return; }
  const back = document.createElement('div');
  back.className = 'sheet-back';
  back.innerHTML = `
    <form class="sheet" role="dialog" aria-modal="true" aria-labelledby="rep-h" novalidate>
      <div class="sheet-top">
        <img src="${esc(ph.src)}" alt="">
        <div><h2 id="rep-h">Report this photo</h2><p>What’s wrong with it?</p></div>
      </div>
      <div class="reasons">${REPORT_REASONS.map(r => `
        <label class="reason"><input type="radio" name="reason" value="${r.id}"><span><i>${r.icon}</i>${r.label}</span></label>`).join('')}
      </div>
      <label class="details"><span>Tell us more <em>(optional)</em></span>
        <textarea name="details" maxlength="300" rows="2" placeholder="e.g. there’s a face in the background who didn’t agree"></textarea>
      </label>
      <label class="check"><input type="checkbox" name="hide" checked><span>Don’t show it in my games again</span></label>
      <p class="sheet-note">A moderator reviews every report.</p>
      <div class="sheet-acts">
        <button type="button" class="btn ghost" data-x>Cancel</button>
        <button type="submit" class="btn primary" disabled>Send</button>
      </div>
    </form>`;
  document.body.append(back);
  const form = back.querySelector('form')!, send = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const details = form.querySelector('textarea')!;
  const reason = () => (form.querySelector<HTMLInputElement>('input[name=reason]:checked')?.value ?? '') as ReportReason | '';
  // "Something else" needs a few words; every other reason can be sent as is.
  const check = () => {
    const r = reason();
    send.disabled = !r || (r === 'other' && details.value.trim().length < 3);
    details.placeholder = r === 'other' ? 'Please say what’s wrong' : 'e.g. there’s a face in the background who didn’t agree';
  };
  form.addEventListener('change', () => { check(); sfx.tap(); });
  details.addEventListener('input', check);
  const close = () => { back.classList.add('out'); setTimeout(() => back.remove(), 200); };
  back.addEventListener('close', close);
  back.addEventListener('click', e => { if (e.target === back || (e.target as HTMLElement).closest('[data-x]')) { sfx.back(); close(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const r = reason();
    if (!r || send.disabled) return;
    const hide = form.querySelector<HTMLInputElement>('input[name=hide]')!.checked;
    sendReport({ photoId: ph.id, community: !!ph.community, reason: r, details: details.value.trim() });
    if (hide) hidePhoto(ph.id);
    done(); close(); sfx.toggle(false); haptic.tap();
    toast(hide ? 'Thanks. Reported, and you won’t see it again.' : 'Thanks. A moderator will take a look.');
  });
  sfx.whoosh();
  setTimeout(() => form.querySelector<HTMLInputElement>('input[name=reason]')?.focus({ preventScroll: true }), 250);
}

function scoreList(deltas?: number[], before?: number[]) {
  const top = Math.max(...G.players.map(p => p.score));
  const many = G.players.length > 5 || (!!deltas && G.players.length === 2);
  return `<div class="scores ${many ? 'two' : ''}">${G.players
    .map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p, i }) => `
      <div class="score-row ${p.score === top && top > 0 ? 'lead' : ''}">
        <span class="dot" style="background:${p.color}"></span>
        <span class="n">${esc(p.name)}</span>
        ${deltas ? `<span class="delta ${deltas[i] > 0 ? '' : deltas[i] < 0 ? 'neg' : 'zero'}">${deltas[i] > 0 ? '+' + deltas[i] : deltas[i] < 0 ? deltas[i] : ''}</span>` : ''}
        ${G.powerUps && (p.streak ?? 0) >= 2 ? `<span class="fire" title="${p.streak} right in a row">🔥${p.streak}</span>` : ''}
        ${before && deltas?.[i] ? `<span class="pts" data-to="${p.score}">${before[i]}</span>` : `<span class="pts">${p.score}</span>`}
      </div>`).join('')}</div>`;
}

function awards() {
  type K = 'fooled' | 'correct' | 'tiles' | 'bestStreak' | 'fibs' | 'truths' | 'wolves';
  const best = (key: K, min = 1) => {
    const top = Math.max(...G.players.map(p => p[key] ?? 0));
    const winners = G.players.filter(p => (p[key] ?? 0) === top);
    // No award if nobody earned it, or the whole table tied for it.
    return top >= min && winners.length < G.players.length ? winners : [];
  };
  const names = (ps: Player[]) => ps.map(p => `<b style="color:${p.color}">${esc(p.name)}</b>`).join(' & ');
  const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`;
  const list: [string, string, Player[], (p: Player) => string][] = [
    ['🎭', 'Smoothest fibber', best('fooled'), p => `fooled ${n(p.fooled, 'person', 'people')}`],
    ['🔍', 'Human lie detector', best('correct'), p => `called ${p.correct} right`],
    ['🧩', 'Board boss', G.bonuses && G.mode === 'duel' ? best('tiles') : [], p => `claimed ${n(p.tiles ?? 0, 'tile', 'tiles')}`],
    ['🔥', 'Hot streak', G.powerUps ? best('bestStreak', 3) : [], p => `${p.bestStreak} right in a row`],
    ['🐺', 'Lone wolf', G.powerUps && G.mode === 'party' ? best('wolves') : [], p => `the only one right ${n(p.wolves ?? 0, 'time', 'times')}`],
    ['🤥', 'Pants on fire', best('fibs', 2), p => `fibbed ${n(p.fibs ?? 0, 'time', 'times')}`],
    ['😇', 'Honest to a fault', best('truths', 2), p => `told the truth ${n(p.truths ?? 0, 'time', 'times')}`],
  ];
  const out = list.filter(([, , w]) => w.length).slice(0, 5)
    .map(([icon, title, w, txt]) => `<div class="award"><span>${icon}</span><div><small>${title}</small>${names(w)} ${txt(w[0])}</div></div>`);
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
  community.blocked().then(setBlocked).catch(() => {});
  flushReports().catch(() => {});
}).catch(() => toast('Could not load photos. Check your connection and restart.'));

// Installable web app: cache the game for offline play (web only; the native app bundles everything).
if (!isNative && import.meta.env.PROD && import.meta.env.MODE !== 'single' && location.protocol === 'https:') {
  try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* sandboxed: fine */ }
}
