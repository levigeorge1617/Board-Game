import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './style.css';
import { eyes, eyesSVG, type Mood } from './eyes';
import { audio } from './audio';
import { loadPhotos, drawPhotos, creditLine, type Photo } from './photos';

// ---------------------------------------------------------------- state
type Choice = 'truth' | 'fib';
interface Player { name: string; color: string; score: number; }
interface Game {
  mode: 'duel' | 'party';
  players: Player[];
  turnsEach: number;
  timer: number;           // seconds to describe, 0 = no timer
  turn: number;            // 0-based
  board: { photo: Photo; used: boolean }[];
  photo?: Photo;
  choice?: Choice;
  votes: Record<number, Choice>;
  deltas: number[];
}

const COLORS = ['#ff3d6e', '#19b36b', '#ffb020', '#2fa8ff', '#b04dff', '#ff7a1a', '#00c2b8', '#ff5cc8', '#8bc34a', '#6d7cff'];
const SETUP_KEY = 'ff.setup';
let G: Game;
let timerId = 0;

const app = document.getElementById('app')!;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const fibber = () => G.players[G.turn % G.players.length];
const fibberIdx = () => G.turn % G.players.length;
const guessers = () => G.players.map((p, i) => ({ p, i })).filter(x => x.i !== fibberIdx());
const totalTurns = () => G.turnsEach * G.players.length;
const vibrate = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch {} };
const ffBadge = `<svg class="ff" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--frame)"/><text x="50" y="66" text-anchor="middle" font-family="Luckiest Guy" font-size="50" fill="#f3f0f7" transform="rotate(-6 50 50)">FF</text></svg>`;

// ---------------------------------------------------------------- rendering
type Handlers = Record<string, (arg: string, el: HTMLElement) => void>;
let handlers: Handlers = {};

function screen(opts: { mood?: Mood; face?: 'full' | 'compact' | 'none'; tint?: '' | 'truth' | 'fib'; panel: string; panelClass?: string; on?: Handlers }) {
  clearInterval(timerId);
  const face = opts.face ?? 'full';
  app.innerHTML = `
    ${face === 'none' ? '' : `<header class="face ${face === 'compact' ? 'compact' : ''} ${opts.tint ?? ''}">${eyesSVG()}</header>`}
    <main class="panel ${opts.panelClass ?? ''}">${opts.panel}</main>`;
  handlers = opts.on ?? {};
  eyes.attach(app);
  eyes.setMood(opts.mood ?? 'shifty');
}

app.addEventListener('click', e => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [act, arg = ''] = el.dataset.act!.split(':');
  const fn = handlers[act] ?? globalActs[act];
  if (fn) { if (!el.dataset.silent) audio.tap(); fn(arg, el); }
});

const globalActs: Handlers = {
  menu: () => menu(),
  sound: (_a, el) => { el.textContent = audio.toggle() ? '🔊 Sound on' : '🔈 Sound off'; },
  quit: (_a, el) => {
    // Two-tap confirm (native dialogs are ugly and blocked in some webviews).
    if (el.dataset.armed) return menu();
    el.dataset.armed = '1'; el.textContent = 'Tap again to quit (scores are lost)';
    setTimeout(() => { delete el.dataset.armed; el.textContent = 'Quit game'; }, 3000);
  },
};

function toast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

// ---------------------------------------------------------------- screens
function menu() {
  audio.music('menu');
  screen({
    panelClass: 'teal',
    panel: `
      <h1 class="title logo"><span>Foto</span><span>Fibber</span></h1>
      <p class="tagline">Weird photos. Straight faces.</p>
      <div class="polaroids">${polaroids()}</div>
      <div class="stack">
        <button class="btn primary" data-act="setup:duel">1 vs 1</button>
        <button class="btn primary" data-act="setup:party">Party Mode</button>
        <button class="btn" data-act="howto">How to Play</button>
      </div>
      <div class="menu-foot">
        <button class="btn ghost" data-act="sound" data-silent="1">${audio.enabled ? '🔊 Sound on' : '🔈 Sound off'}</button>
        <button class="btn ghost" data-act="credits">Photo credits</button>
      </div>`,
    on: { setup: m => setup(m as Game['mode']), howto, credits },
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
    panel: `
      <h2 class="heading">How to Play</h2>
      <p>One phone, two or more players. Somebody gets a weird photo. Are they describing it… or <b>fibbing</b>?</p>
      <h3>1. Pick a photo</h3>
      <p>The <b>Fibber</b> takes the phone and picks a tile. Nobody else looks!</p>
      <h3>2. Lock it in</h3>
      <p>Secretly choose <b>Truth</b> (describe the real photo) or <b>Fib</b> (describe a photo you made up).</p>
      <h3>3. Describe it</h3>
      <p>Talk the group through the picture before the timer runs out. Guessers can fire off questions. Stay in character!</p>
      <h3>4. Secret vote</h3>
      <p>When time's up, the phone goes around the circle. Each guesser secretly taps <b>Truth</b> or <b>Fib</b> and passes it on.</p>
      <h3>5. The reveal</h3>
      <p>The phone comes back to the Fibber, who reveals the photo and the verdict.</p>
      <h3>Scoring</h3>
      <ul>
        <li>Guess right: <b>+1</b></li>
        <li>Fibber: <b>+1</b> for every guesser fooled</li>
        <li>Fool <i>everyone</i>: <b>+1 bonus</b></li>
      </ul>
      <p>The photos are real. Odd things happen in real life, so the truth can sound like the biggest fib of all.</p>
      <button class="btn primary" data-act="menu">Got it</button>`,
  });
}

function credits() {
  const list = loadedPhotos.map(p => `<li>${creditLine(p, true)}</li>`).join('');
  screen({
    face: 'compact',
    panel: `
      <h2 class="heading">Photo Credits</h2>
      <p class="sub">Every photo is a real snapshot, shared by its photographer under an open license. Thank you!</p>
      <ol class="credits-list">${list || '<li>No photos bundled yet.</li>'}</ol>
      <button class="btn primary" data-act="menu">Back</button>`,
  });
}

// ---------- setup
function savedSetup(): { names: string[]; turnsEach: number; timer: number } {
  try { return JSON.parse(localStorage.getItem(SETUP_KEY) ?? '') ; } catch { return { names: [], turnsEach: 3, timer: 45 }; }
}

function setup(mode: Game['mode']) {
  const saved = savedSetup();
  const min = 2, max = mode === 'duel' ? 2 : 10;
  let names = (saved.names ?? []).slice(0, max);
  while (names.length < (mode === 'duel' ? 2 : 3)) names.push('');
  let turnsEach = saved.turnsEach ?? 3, timer = saved.timer ?? 45;

  const draw = () => {
    screen({
      face: 'compact',
      panel: `
        <h2 class="heading">${mode === 'duel' ? '1 vs 1' : 'Party Mode'}</h2>
        <div class="players">
          ${names.map((n, i) => `
            <div class="player-row">
              <span class="dot" style="background:${COLORS[i]}"></span>
              <input data-i="${i}" maxlength="14" placeholder="Player ${i + 1}" value="${esc(n)}" autocomplete="off" enterkeyhint="next">
              ${names.length > min && mode === 'party' ? `<button class="x" data-act="rm:${i}" aria-label="Remove">×</button>` : ''}
            </div>`).join('')}
        </div>
        ${mode === 'party' && names.length < max ? `<button class="btn small" data-act="add">+ Add player</button>` : ''}
        <div class="opt">Turns each
          <div class="seg">${[2, 3, 4].map(v => `<button class="${v === turnsEach ? 'on' : ''}" data-act="turns:${v}">${v}</button>`).join('')}</div>
        </div>
        <div class="opt">Describe timer
          <div class="seg">${[30, 45, 60, 0].map(v => `<button class="${v === timer ? 'on' : ''}" data-act="timer:${v}">${v ? v + 's' : '∞'}</button>`).join('')}</div>
        </div>
        <div class="spacer"></div>
        <div class="row">
          <button class="btn small" data-act="menu">Back</button>
          <button class="btn primary small" data-act="go">Start!</button>
        </div>`,
      on: {
        add: () => { names.push(''); draw(); focusLast(); },
        rm: i => { names.splice(+i, 1); draw(); },
        turns: v => { turnsEach = +v; draw(); },
        timer: v => { timer = +v; draw(); },
        go: () => {
          const final = names.map((n, i) => n.trim() || `Player ${i + 1}`);
          if (new Set(final.map(n => n.toLowerCase())).size !== final.length) return toast('Players need different names');
          try { localStorage.setItem(SETUP_KEY, JSON.stringify({ names: names.map(n => n.trim()), turnsEach, timer })); } catch {}
          startGame(mode, final, turnsEach, timer);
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
  const focusLast = () => app.querySelector<HTMLInputElement>('.player-row:last-child input')?.focus();
  draw();
}

function startGame(mode: Game['mode'], names: string[], turnsEach: number, timer: number) {
  G = {
    mode, turnsEach, timer, turn: 0, votes: {}, deltas: [],
    players: names.map((name, i) => ({ name, color: COLORS[i], score: 0 })),
    board: [],
  };
  newBoard();
  passPhone();
}

function newBoard() {
  G.board = drawPhotos(9).map(photo => ({ photo, used: false }));
}

// ---------- turn flow
function passPhone() {
  audio.music('menu');
  const p = fibber();
  screen({
    mood: 'shifty',
    panel: `
      <p class="sub">Turn ${G.turn + 1} of ${totalTurns()}</p>
      <h2 class="heading">Pass the phone to</h2>
      <div class="avatar" style="background:${p.color}">${esc([...p.name][0].toUpperCase())}</div>
      <h1 class="title logo" style="color:${p.color}; font-size: clamp(40px, 12vw, 64px); transform: rotate(-2deg)">${esc(p.name)}</h1>
      <p class="sub">Everyone else… look away! 🙈</p>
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
        ${G.board.map((t, i) => `<button class="tile ${t.used ? 'used' : ''}" data-act="pick:${i}" aria-label="Tile ${i + 1}">${ffBadge}</button>`).join('')}
      </div>
      <p class="sub">Only <b class="who">${esc(fibber().name)}</b> should be looking.</p>`,
    on: {
      pick: (i, el) => {
        app.querySelectorAll('.tile').forEach(t => ((t as HTMLButtonElement).disabled = true));
        el.classList.add('pick');
        audio.flip();
        G.board[+i].used = true;
        G.photo = G.board[+i].photo;
        setTimeout(showPhoto, 520);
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
      <p class="sub" style="margin-top:-4px">Will you describe it… or fib?</p>
      <div class="row">
        <button class="btn chunky truth" data-act="lock:truth">Truth</button>
        <button class="btn chunky fib" data-act="lock:fib">Fib</button>
      </div>`,
    on: {
      lock: c => {
        G.choice = c as Choice;
        audio.lock(); vibrate(60);
        describe();
      },
    },
  });
}

function describe() {
  audio.music('wait');
  const ph = G.photo!, c = G.choice!;
  let left = G.timer;
  screen({
    mood: 'smug',
    face: 'compact',
    panel: `
      <p class="sub">Locked in: <span class="secret ${c}">${c === 'truth' ? 'TRUTH' : 'FIB'}</span> <small>(shh!)</small></p>
      <p class="sub" style="font-size:15px">${c === 'truth'
        ? 'Describe the real photo. Weird is fine, it really happened!'
        : 'Make up a different photo. Just as weird, just as convincing.'}</p>
      <div class="big-num" id="clock">${G.timer ? left : '🎤'}</div>
      <h2 class="heading" style="margin-top:-6px">Describe it!</h2>
      <div class="spacer"></div>
      <div class="hint"><b>Guessers:</b> grill them! “What colour is it?” “Who's in the background?” “Why is it doing that?”</div>
      <div class="row">
        <button class="btn small" data-act="peek" id="peek">👀 Hold to peek</button>
        <button class="btn primary small" data-act="vote">${G.timer ? 'Done early' : 'Start voting'}</button>
      </div>
      <div class="photo-wrap" id="peekwrap" style="display:none; position:fixed; inset:12% 4%; z-index:5"><img src="${ph.src}" alt=""></div>`,
    on: { vote: () => vote(), peek: () => {} },
  });
  // Press-and-hold peek for the describer only.
  const peekBtn = document.getElementById('peek')!, wrap = document.getElementById('peekwrap')!;
  const show = (v: boolean) => (wrap.style.display = v ? 'block' : 'none');
  peekBtn.addEventListener('pointerdown', () => show(true));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => peekBtn.addEventListener(ev, () => show(false)));

  if (G.timer) {
    const clock = document.getElementById('clock')!;
    timerId = window.setInterval(() => {
      left--;
      clock.textContent = String(Math.max(0, left));
      if (left <= 10 && left > 0) { clock.classList.add('hurry'); audio.tick(); }
      if (left <= 0) {
        clearInterval(timerId);
        clock.textContent = "TIME!";
        clock.classList.remove('hurry');
        audio.fib(); vibrate([80, 60, 80]);
        timerId = window.setTimeout(() => vote(true), 1600); // straight into secret voting
      }
    }, 1000);
  }
}

// ---------- secret pass-around voting
// The phone travels in turn order (starting after the Fibber); each guesser votes
// privately, then it comes back to the Fibber, who reveals.
function vote(timeUp = false) {
  clearTimeout(timerId);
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
    panel: `
      <p class="sub">Secret vote · ${k + 1} of ${order.length}</p>
      <h2 class="heading">${timeUp ? "Time's up! " : ''}Pass to</h2>
      <div class="avatar" style="background:${p.color}">${esc([...p.name][0].toUpperCase())}</div>
      <h1 class="title logo" style="color:${p.color}; font-size: clamp(40px, 12vw, 64px); transform: rotate(-2deg)">${esc(p.name)}</h1>
      <p class="sub">Keep your vote to yourself! 🤐</p>
      <div class="spacer"></div>
      <button class="btn primary" data-act="ready">I'm ${esc(p.name)}</button>`,
    on: { ready: () => ballot(order, k) },
  });
}

function ballot(order: number[], k: number) {
  const voter = order[k], fb = fibber();
  screen({
    mood: 'center',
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
        audio.lock(); vibrate(50);
        screen({ mood: 'smug', panel: `<div class="spacer"></div><div class="big-num" style="font-size:96px">🔒</div><h2 class="heading">Vote locked</h2><div class="spacer"></div>` });
        timerId = window.setTimeout(() => passToVoter(order, k + 1), 750);
      },
    },
  });
}

function backToFibber() {
  const fb = fibber();
  screen({
    mood: 'shifty',
    panel: `
      <p class="sub">All ${guessers().length} votes are in 🗳️</p>
      <h2 class="heading">Pass it back to</h2>
      <div class="avatar" style="background:${fb.color}">${esc([...fb.name][0].toUpperCase())}</div>
      <h1 class="title logo" style="color:${fb.color}; font-size: clamp(40px, 12vw, 64px); transform: rotate(-2deg)">${esc(fb.name)}</h1>
      <p class="sub">Gather round, everybody. Moment of truth…</p>
      <div class="spacer"></div>
      <button class="btn primary" data-act="reveal">Reveal!</button>`,
    on: { reveal },
  });
}

function reveal() {
  audio.music(null);
  audio.drum();
  screen({
    mood: 'shifty',
    face: 'compact',
    panel: `
      <h2 class="heading">${esc(fibber().name)} was telling…</h2>
      <div class="photo-wrap"><div class="cover">${ffBadge.replace('class="ff"', 'class="ff" style="width:30%"')}</div></div>`,
  });
  setTimeout(revealResult, 1100);
}

function revealResult() {
  const ph = G.photo!, c = G.choice!, f = fibberIdx(), gs = guessers();
  // scoring
  const deltas = G.players.map(() => 0);
  let fooled = 0;
  gs.forEach(({ i }) => { if (G.votes[i] === c) deltas[i] += 1; else fooled++; });
  deltas[f] += fooled + (fooled === gs.length && gs.length > 0 ? 1 : 0);
  deltas.forEach((d, i) => (G.players[i].score += d));
  G.deltas = deltas;
  c === 'truth' ? audio.truth() : audio.fib();
  vibrate(c === 'truth' ? 40 : [60, 40, 60]);

  const fb = fibber();
  const line = fooled === gs.length
    ? `${esc(fb.name)} fooled <b>everyone</b>! +1 bonus 🎉`
    : fooled === 0 ? `Nobody fell for it. Sharp eyes!` : `${esc(fb.name)} fooled ${fooled} of ${gs.length}.`;
  const last = G.turn + 1 >= totalTurns();

  screen({
    mood: c === 'truth' ? 'wide' : 'smug',
    face: 'compact',
    tint: c,
    panel: `
      <div class="photo-wrap"><img src="${ph.src}" alt="">
        <div class="stamp ${c}">${c === 'truth' ? 'TRUTH' : 'FIB!'}</div></div>
      <p class="credit">${creditLine(ph)}</p>
      <p class="result-line">${line}</p>
      ${scoreList(deltas)}
      <button class="btn primary" data-act="next">${last ? 'Final scores' : 'Next turn'}</button>`,
    on: { next: () => { G.turn++; last ? final() : passPhone(); } },
  });
}

function scoreList(deltas?: number[]) {
  const top = Math.max(...G.players.map(p => p.score));
  return `<div class="scores">${[...G.players]
    .map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p, i }) => `
      <div class="score-row ${p.score === top && top > 0 ? 'lead' : ''}">
        <span class="dot" style="background:${p.color}"></span>
        <span class="n">${esc(p.name)}</span>
        ${deltas ? `<span class="delta ${deltas[i] ? '' : 'zero'}">${deltas[i] ? '+' + deltas[i] : '·'}</span>` : ''}
        <span class="pts">${p.score}</span>
      </div>`).join('')}</div>`;
}

function final() {
  audio.music('menu');
  audio.fanfare();
  const top = Math.max(...G.players.map(p => p.score));
  const winners = G.players.filter(p => p.score === top);
  screen({
    mood: 'wide',
    panel: `
      <div class="crown">👑</div>
      <h1 class="title logo" style="color: var(--face); font-size: clamp(38px, 11vw, 56px)">${winners.map(w => esc(w.name)).join(' & ')}</h1>
      <p class="sub">${winners.length > 1 ? 'Tied for the win!' : 'Master of truth and lies.'}</p>
      ${scoreList()}
      <div class="spacer"></div>
      <div class="row">
        <button class="btn small" data-act="menu">Menu</button>
        <button class="btn primary small" data-act="again">Rematch</button>
      </div>`,
    on: { again: () => startGame(G.mode, G.players.map(p => p.name), G.turnsEach, G.timer) },
  });
}

// ---------------------------------------------------------------- boot
let loadedPhotos: Photo[] = [];
menu();
loadPhotos().then(ps => {
  loadedPhotos = ps;
  const fan = app.querySelector('.polaroids');
  if (fan) fan.innerHTML = polaroids(); // fill in the menu fan once photos arrive
}).catch(() => toast('Could not load photos'));
