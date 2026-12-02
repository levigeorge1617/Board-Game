import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './style.css';
import { eyes, eyesSVG, type Mood } from './eyes';
import { audio } from './audio';
import { loadPhotos, drawPhotos, markSeen, photoCount, creditLine, type Photo } from './photos';
import { haptic, stayAwake, onBack, onPause, lockPortrait } from './native';
import { fibIdea } from './fibs';

// ---------------------------------------------------------------- state
type Choice = 'truth' | 'fib';
interface Player {
  name: string; color: string; score: number;
  fooled: number;   // guessers fooled while Fibber
  correct: number;  // right calls while guessing
}
interface Game {
  v: 2;
  mode: 'duel' | 'party';
  players: Player[];
  turnsEach: number;
  timer: number;           // seconds to describe, 0 = no timer
  turn: number;            // 0-based
  offset: number;          // who goes first (rotates on rematch)
  board: { photo: Photo; used: boolean }[];
  photo?: Photo;
  choice?: Choice;
  votes: Record<number, Choice>;
}

const COLORS = ['#ff3d6e', '#19b36b', '#ffb020', '#2fa8ff', '#b04dff', '#ff7a1a', '#00c2b8', '#ff5cc8', '#8bc34a', '#6d7cff'];
const SETUP_KEY = 'ff.setup';
const SAVE_KEY = 'ff.game';
let G: Game;
let timerId = 0;
let loadedPhotos: Photo[] = [];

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
type Back = 'menu' | 'quit' | 'exit' | 'none';
let handlers: Handlers = {};
let backMode: Back = 'exit';

function screen(opts: {
  mood?: Mood; face?: 'full' | 'compact' | 'none'; tint?: '' | 'truth' | 'fib';
  panel: string; panelClass?: string; on?: Handlers; back?: Back;
}) {
  clearTimeout(timerId);
  const face = opts.face ?? 'full';
  app.innerHTML = `
    ${face === 'none' ? '' : `<header class="face ${face === 'compact' ? 'compact' : ''} ${opts.tint ?? ''}">${eyesSVG()}</header>`}
    <main class="panel ${opts.panelClass ?? ''}">${opts.panel}</main>`;
  handlers = opts.on ?? {};
  backMode = opts.back ?? 'quit';
  eyes.attach(app);
  eyes.setMood(opts.mood ?? 'shifty');
}

app.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [act, arg = ''] = el.dataset.act!.split(':');
  const fn = handlers[act] ?? globalActs[act];
  if (fn) { if (!el.dataset.silent) { audio.tap(); haptic.tap(); } fn(arg, el); }
});
app.addEventListener('contextmenu', e => e.preventDefault()); // no long-press menus

let quitArmed = 0;
function armQuit(label?: HTMLElement) {
  if (quitArmed && Date.now() - quitArmed < 3000) { quitArmed = 0; clearSave(); return menu(); }
  quitArmed = Date.now();
  if (label) {
    label.textContent = 'Tap again to quit (scores are lost)';
    setTimeout(() => { if (label.isConnected) label.textContent = 'Quit game'; }, 3000);
  } else toast('Press back again to quit the game');
}

const globalActs: Handlers = {
  menu: () => menu(),
  sound: (_a, el) => { el.textContent = audio.toggle() ? '🔊 Sound on' : '🔈 Sound off'; },
  quit: (_a, el) => armQuit(el),
};

// Android back button: step back where it makes sense, never lose a game by accident.
onBack(() => {
  if (backMode === 'exit') return false;
  if (backMode === 'menu') menu();
  if (backMode === 'quit') armQuit();
  return true;
});

function toast(msg: string) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

const avatar = (p: Player, sub = '') => `
  <div class="avatar" style="background:${p.color}">${initial(p)}</div>
  <h1 class="title logo name-big" style="color:${p.color}">${esc(p.name)}</h1>${sub}`;

// ---------------------------------------------------------------- save / resume
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...G, photo: undefined, choice: undefined, votes: {} })); } catch {} }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
function savedGame(): Game | null {
  try {
    const g = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    return g?.v === 2 && g.players?.length >= 2 && g.turn < g.turnsEach * g.players.length ? g : null;
  } catch { return null; }
}
onPause(() => { if (G && backMode === 'quit') save(); });

// ---------------------------------------------------------------- menu & info
function menu() {
  audio.music('menu');
  stayAwake(false);
  const resume = savedGame();
  screen({
    panelClass: 'teal menu',
    back: 'exit',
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
        <button class="btn ghost" data-act="sound" data-silent="1">${audio.enabled ? '🔊 Sound on' : '🔈 Sound off'}</button>
        <button class="btn ghost" data-act="credits">Photo credits</button>
      </div>`,
    on: {
      setup: m => setup(m as Game['mode']),
      howto, credits,
      resume: () => {
        const g = savedGame(); if (!g) return menu();
        if (!photoCount()) return toast('Photos are still loading… one sec!');
        G = g;
        const ids = new Set(loadedPhotos.map(p => p.id));
        if (!G.board.every(t => ids.has(t.photo.id))) newBoard();
        stayAwake(true);
        passPhone();
      },
    },
  });
}

function polaroids() {
  const pics = [...loadedPhotos].sort(() => Math.random() - 0.5).slice(0, 2);
  const spots = [['-9deg', '-62%', '.05s'], ['7deg', '62%', '.15s'], ['-2deg', '0%', '.25s']];
  return spots.map(([r, x, d], i) => `<div class="polaroid" style="--r:${r};--x:${x};--d:${d}">
      ${pics[i] ? `<img src="${pics[i].src}" alt="">` : '<div class="q">?</div>'}</div>`).join('');
}

function howto() {
  screen({
    face: 'compact',
    panelClass: 'howto',
    back: 'menu',
    panel: `
      <h2 class="heading">How to Play</h2>
      <p>One phone, two or more players. Somebody gets a weird photo. Are they describing it… or <b>fibbing</b>?</p>
      <h3>1. Pick a photo</h3>
      <p>The <b>Fibber</b> takes the phone and flips a tile. Nobody else looks!</p>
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
      <p>The photos are real. Odd things happen in real life, so the truth can sound like the biggest fib of all.</p>
      <div class="foot"><button class="btn primary" data-act="menu">Got it</button></div>`,
  });
}

function credits() {
  const list = loadedPhotos.map(p => `<li>${creditLine(p, true)}</li>`).join('');
  screen({
    face: 'compact',
    back: 'menu',
    panel: `
      <h2 class="heading">Photo Credits</h2>
      <p class="sub">Every photo is a real snapshot, shared by its photographer under an open license. Thank you!</p>
      <ol class="credits-list">${list || '<li>Photos are still loading…</li>'}</ol>
      <div class="foot"><button class="btn primary" data-act="menu">Back</button></div>`,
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
        <p class="sub small">${names.length * turnsEach} turns · about ${Math.max(5, Math.round(names.length * turnsEach * ((timer || 60) + 50) / 60 / 5) * 5)} minutes</p>
        <div class="foot row">
          <button class="btn small" data-act="menu">Back</button>
          <button class="btn primary small" data-act="go">Start!</button>
        </div>`,
      on: {
        add: () => { names.push(''); draw(); app.querySelector<HTMLInputElement>('.player-row:last-child input')?.focus(); },
        rm: i => { names.splice(+i, 1); draw(); },
        turns: v => { turnsEach = +v; draw(); },
        timer: v => { timer = +v; draw(); },
        go: () => {
          if (!photoCount()) return toast('Photos are still loading… one sec!');
          const final = names.map((n, i) => n.trim() || `Player ${i + 1}`);
          if (new Set(final.map(n => n.toLowerCase())).size !== final.length) return toast('Players need different names');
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
    v: 2, mode, turnsEach, timer, turn: 0, offset: offset % names.length, votes: {},
    players: names.map((name, i) => ({ name, color: COLORS[i], score: 0, fooled: 0, correct: 0 })),
    board: [],
  };
  newBoard();
  stayAwake(true);
  passPhone();
}

function newBoard() {
  G.board = drawPhotos(9).map(photo => ({ photo, used: false }));
}

// ---------------------------------------------------------------- the turn
function passPhone() {
  audio.music('menu');
  save();
  const p = fibber();
  screen({
    mood: 'shifty',
    panelClass: 'center',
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

function pickTile() {
  if (G.board.every(t => t.used)) newBoard();
  screen({
    mood: 'down',
    face: 'compact',
    panel: `
      <h2 class="heading">Choose an image</h2>
      <div class="board wiggle">
        ${G.board.map((t, i) => `<button class="tile ${t.used ? 'used' : ''}" data-act="pick:${i}" aria-label="${t.used ? 'Used' : 'Photo'} tile ${i + 1}">${ffBadge}</button>`).join('')}
      </div>
      <p class="sub">Only <b class="who" style="color:${fibber().color}">${esc(fibber().name)}</b> should be looking.</p>`,
    on: {
      pick: (i, el) => {
        app.querySelectorAll<HTMLButtonElement>('.tile').forEach(t => (t.disabled = true));
        el.classList.add('pick');
        audio.flip();
        G.board[+i].used = true;
        G.photo = G.board[+i].photo;
        markSeen(G.photo.id);
        timerId = window.setTimeout(showPhoto, 520);
      },
    },
  });
}

function showPhoto() {
  const ph = G.photo!;
  screen({
    mood: 'down',
    face: 'compact',
    panel: `
      <div class="photo-wrap"><img src="${ph.src}" alt=""></div>
      <p class="credit">${creditLine(ph)}</p>
      <p class="sub">Describe it for real… or fib?</p>
      <div class="row">
        <button class="btn chunky truth" data-act="lock:truth">Truth</button>
        <button class="btn chunky fib" data-act="lock:fib">Fib</button>
      </div>`,
    on: {
      lock: c => {
        G.choice = c as Choice;
        audio.lock(); haptic.lock();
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
           <div class="idea">
             <p class="sub left">Need an idea?</p>
             <p class="idea-text" id="idea">${esc(fibIdea())}</p>
             <button class="btn small" data-act="spin">🎲 Another idea</button>
           </div>`}
      <div class="spacer"></div>
      <div class="foot">
        <p class="sub small" style="margin:0 0 8px">Next screen is safe to show everyone.</p>
        <button class="btn primary" data-act="go">${G.timer ? 'Start the clock' : 'Start describing'}</button>
      </div>`,
    on: {
      spin: () => { const el = document.getElementById('idea')!; el.textContent = fibIdea(); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); },
      go: describe,
    },
  });
}

/** Public: shows nothing secret, so the phone can sit face-up on the table. */
function describe() {
  audio.music('wait');
  const ph = G.photo!, p = fibber();
  screen({
    mood: 'shifty',
    face: 'compact',
    panelClass: 'center',
    panel: `
      <p class="sub"><b style="color:${p.color}">${esc(p.name)}</b> is describing their photo</p>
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
      if (left <= 10 && left > 0) { clock.classList.add('hurry'); audio.tick(); }
    }
    if (left > 0) { timerId = window.setTimeout(tick, 200); return; }
    clock.textContent = 'TIME!';
    clock.classList.remove('hurry');
    show(false);
    audio.fib(); haptic.alarm();
    timerId = window.setTimeout(() => vote(true), 1600); // straight into secret voting
  };
  timerId = window.setTimeout(tick, 200);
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
  audio.music('wait');
  if (k >= order.length) return backToFibber();
  const p = G.players[order[k]];
  screen({
    mood: 'shifty',
    panelClass: 'center',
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
        audio.lock(); haptic.lock();
        screen({
          mood: 'smug', panelClass: 'center',
          panel: `<div class="spacer"></div><div class="lock-icon">🔒</div><h2 class="heading">Vote locked</h2>
            <p class="sub">${k + 1 < order.length ? 'Pass it on!' : 'That was the last vote.'}</p><div class="spacer"></div>`,
        });
        timerId = window.setTimeout(() => passToVoter(order, k + 1), 900);
      },
    },
  });
}

function backToFibber() {
  const fb = fibber();
  screen({
    mood: 'shifty',
    panelClass: 'center',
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
function reveal() {
  audio.music(null);
  audio.drum();
  screen({
    mood: 'shifty',
    face: 'compact',
    panel: `
      <h2 class="heading">${esc(fibber().name)} was telling…</h2>
      <div class="photo-wrap reveal-photo"><div class="cover">${ffBadge.replace('class="ff"', 'class="ff drum"')}</div></div>`,
  });
  timerId = window.setTimeout(revealResult, 1100);
}

function revealResult() {
  const ph = G.photo!, c = G.choice!, f = fibberIdx(), gs = guessers();
  const deltas = G.players.map(() => 0);
  let fooled = 0;
  gs.forEach(({ i }) => {
    if (G.votes[i] === c) { deltas[i] += 1; G.players[i].correct++; } else fooled++;
  });
  const bonus = gs.length >= 2 && fooled === gs.length ? 1 : 0;
  deltas[f] += fooled + bonus;
  G.players[f].fooled += fooled;
  deltas.forEach((d, i) => (G.players[i].score += d));
  c === 'truth' ? audio.truth() : audio.fib();
  c === 'truth' ? haptic.good() : haptic.bad();

  const fb = fibber();
  const line = fooled === gs.length && gs.length > 0
    ? `${esc(fb.name)} fooled <b>everyone</b>!${bonus ? ' +1 bonus 🎉' : ''}`
    : fooled === 0 ? `Nobody fell for it. Sharp eyes!` : `${esc(fb.name)} fooled ${fooled} of ${gs.length}.`;
  const last = G.turn + 1 >= totalTurns();
  const calls = gs.map(({ p, i }) => {
    const v = G.votes[i], right = v === c;
    return `<span class="call ${right ? 'right' : 'wrong'}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}
      <b>${v === 'truth' ? 'Truth' : 'Fib'}</b>${right ? '✓' : '✗'}</span>`;
  }).join('');

  G.turn++;
  if (last) clearSave(); else save();

  screen({
    mood: c === 'truth' ? 'wide' : 'smug',
    face: 'compact',
    tint: c,
    panel: `
      <div class="photo-wrap reveal-photo"><img src="${ph.src}" alt="">
        <div class="stamp ${c}" id="stamp">${c === 'truth' ? 'TRUTH' : 'FIB!'}</div></div>
      <p class="credit">${creditLine(ph)}</p>
      <p class="result-line">${line}</p>
      <div class="calls">${calls}</div>
      ${scoreList(deltas)}
      <div class="foot"><button class="btn primary" data-act="next">${last ? 'Final scores' : 'Next turn'}</button></div>`,
    on: { next: () => (last ? final() : passPhone()) },
  });
  // After the slam, tuck the stamp into the corner so the whole photo can be seen.
  setTimeout(() => document.getElementById('stamp')?.classList.add('settled'), 1500);
}

function scoreList(deltas?: number[]) {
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
        <span class="pts">${p.score}</span>
      </div>`).join('')}</div>`;
}

function awards() {
  const best = (key: 'fooled' | 'correct') => {
    const top = Math.max(...G.players.map(p => p[key]));
    const winners = G.players.filter(p => p[key] === top);
    // No award if nobody scored it, or the whole table tied for it.
    return top > 0 && winners.length < G.players.length ? winners : [];
  };
  const names = (ps: Player[]) => ps.map(p => `<b style="color:${p.color}">${esc(p.name)}</b>`).join(' & ');
  const liar = best('fooled'), detector = best('correct');
  const out: string[] = [];
  if (liar.length) out.push(`<div class="award"><span>🎭</span><div><small>Smoothest fibber</small>${names(liar)} fooled ${liar[0].fooled} ${liar[0].fooled === 1 ? 'person' : 'people'}</div></div>`);
  if (detector.length) out.push(`<div class="award"><span>🔍</span><div><small>Human lie detector</small>${names(detector)} called ${detector[0].correct} right</div></div>`);
  return out.length ? `<div class="awards">${out.join('')}</div>` : '';
}

function final() {
  clearSave();
  stayAwake(false);
  audio.music('menu');
  audio.fanfare(); haptic.good();
  const top = Math.max(...G.players.map(p => p.score));
  const winners = G.players.filter(p => p.score === top);
  screen({
    mood: 'wide',
    back: 'menu',
    panel: `
      <div class="crown">👑</div>
      <h1 class="title logo name-big" style="color: var(--face)">${winners.map(w => esc(w.name)).join(' & ')}</h1>
      <p class="sub">${winners.length > 1 ? 'Tied for the win!' : 'Master of truth and lies.'}</p>
      ${awards()}
      ${scoreList()}
      <div class="foot row">
        <button class="btn small" data-act="menu">Menu</button>
        <button class="btn primary small" data-act="again">Rematch</button>
      </div>`,
    // Rematch: same crew, next player goes first.
    on: { again: () => startGame(G.mode, G.players.map(p => p.name), G.turnsEach, G.timer, G.offset + 1) },
  });
}

// ---------------------------------------------------------------- boot
lockPortrait();
menu();
loadPhotos().then(ps => {
  loadedPhotos = ps;
  const fan = app.querySelector('.polaroids');
  if (fan) fan.innerHTML = polaroids(); // fill in the menu fan once photos arrive
}).catch(() => toast('Could not load photos. Check your connection and restart.'));
