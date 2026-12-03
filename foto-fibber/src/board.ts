// The 3×3 punch-out board and the bonus rules.
//
// SURPRISE TILES (Settings → Surprise tiles)
//   Every tile looks the same. Most hide a surprise (6 of 9 in 1 vs 1, 7 of 9 in Party),
//   only a few are plain photos. You find out when you punch it:
//     ★ Golden         every point scored that turn is doubled
//     🌀 Twist         forced to tell the truth, or forced to fib (secret until the reveal)
//     🖼️ Pick one       choose between two photos
//     🙈 Blind lock    choose Truth/Fib before you see the photo
//     🔎 Blurry clue   after you describe, everyone sees a blurred glimpse of the real photo
//     ⚡ Speed round    only 15 seconds to describe
//     ☝️ One sentence   one sentence, then only yes/no answers
//     🤐 No questions   guessers just listen
//     🎭 In character   describe it as a pirate / sports commentator / …
//     💣 Double or nothing  fool them: your points ×2. Fool nobody: lose 2
//     🍀 Lucky box      a free point, just for picking it
//     🧲 Tile thief (1 vs 1)  win this tile and steal one of your rival's
//     🦹 Heist (Party)  fool half the table: steal 2 points from the leader
//
// 1 VS 1 "SHOWDOWN": claim the board. Fool your rival and the tile is yours;
//   three in a row = +3. (A 3×3 grid can't be shared fairly by more players,
//   so Party mode is all surprises instead.)
//
// BONUS RULES (Settings → Bonus rules)
//   💰 Double down   each guesser gets a few per game: right = +2, wrong = Fibber +1
//   🔥 Hot streak    every 3 right calls in a row: +1
//   🏁 Final round   the last lap around the table is worth double
//   Party only:
//   🐺 Lone wolf     the only one to call it right (3+ guessers): +1
//   👑 Bounty        when the leader is fibbing, every right call is worth +1 extra
import type { Photo } from './photos';

export type Choice = 'truth' | 'fib';
export type Special =
  | 'twist' | 'pick2' | 'blind' | 'blur' | 'speed' | 'sentence' | 'silent' | 'character'
  | 'allin' | 'lucky' | 'thief' | 'heist';

export interface Tile {
  photo: Photo;
  used: boolean;
  owner?: number;        // 1 vs 1: player index that claimed it; -1 = busted
  golden?: boolean;
  special?: Special;     // hidden until punched
  twist?: Choice;        // for 'twist'
  character?: string;    // for 'character'
}

export interface PlayerStats {
  name: string; score: number;
  fooled: number; correct: number;
  tiles?: number; chips?: number; streak?: number; bestStreak?: number;
  fibs?: number; truths?: number; wolves?: number;
}

export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
export const LINE_BONUS = 3;
export const SPEED_SECONDS = 15;

const CHARACTERS = [
  'a pirate', 'a sports commentator', 'a nature documentary narrator', 'a very sleepy person',
  'a robot', 'an over-excited game show host', 'a spy whispering secrets', 'a fancy art critic',
  'a grandparent telling a story', 'a cowboy', 'a breaking-news reporter', 'someone who is terrified of it',
  'a medieval knight', 'a tour guide', 'a motivational coach', 'an alien who just landed',
];

// Every surprise changes the points, and in a way that fits what it does to you:
//  - HANDICAPS (harder to pull off a fib) pay the Fibber more when they succeed.
//  - ADVANTAGES (easier for the Fibber) cost the Fibber when the table catches them.
//  - GAMBLES raise the stakes both ways.
export type Kind = 'handicap' | 'advantage' | 'gamble';
export const SPECIALS: Record<Special, {
  icon: string; name: string; kind: Kind; secret?: boolean; only?: 'duel' | 'party';
  text: (t: Tile) => string;   // what happens
  score: string;               // what it does to the points
}> = {
  twist:     { icon: '🌀', name: 'Twist!', kind: 'handicap', secret: true, text: t => `You <b>must ${t.twist === 'truth' ? 'tell the truth' : 'fib'}</b>`, score: 'No choice, so your points are <b>doubled</b>' },
  blind:     { icon: '🙈', name: 'Blind lock', kind: 'handicap', text: () => `Choose Truth or Fib <b>before you see the photo</b>`, score: 'Brave! Your points are <b>tripled</b>' },
  blur:      { icon: '🔎', name: 'Blurry clue', kind: 'handicap', text: () => `After you talk, guessers get a <b>blurry look at the real photo</b>`, score: 'Fool them anyway and your points are <b>doubled</b>' },
  speed:     { icon: '⚡', name: 'Speed round', kind: 'handicap', text: () => `Only <b>${SPEED_SECONDS} seconds</b> to sell it`, score: 'Fool at least half the table: <b>+2 bonus</b>' },
  sentence:  { icon: '☝️', name: 'One sentence', kind: 'handicap', text: () => `<b>One sentence</b>, then you can only answer yes or no`, score: 'Fool at least half the table: <b>+3 mic-drop bonus</b>' },
  character: { icon: '🎭', name: 'In character', kind: 'handicap', text: t => `Describe it as <b>${t.character}</b>, the whole time`, score: '<b>+2 for every guesser you fool</b> (instead of +1)' },
  pick2:     { icon: '🖼️', name: 'Pick one', kind: 'advantage', text: () => `Two photos: <b>you choose</b> the one to use`, score: 'Everyone who catches you <b>takes 1 point from you</b>' },
  silent:    { icon: '🤐', name: 'No questions', kind: 'advantage', text: () => `Guessers <b>can't ask anything</b>, just listen`, score: 'Right calls are worth <b>+2</b> this turn' },
  allin:     { icon: '💣', name: 'Double or nothing', kind: 'gamble', text: () => `It's all or nothing this turn`, score: 'Fool half the table: <b>points ×2</b>. Fool nobody: <b>lose 2</b>' },
  lucky:     { icon: '🍀', name: 'Lucky box', kind: 'gamble', text: () => `Nothing to it. Just luck`, score: '<b>+1 free point</b>, whatever happens' },
  thief:     { icon: '🧲', name: 'Tile thief', kind: 'gamble', only: 'duel', text: () => `Win this tile and <b>steal one of your rival's</b>`, score: 'A stolen tile can complete your <b>three in a row</b>' },
  heist:     { icon: '🦹', name: 'Heist', kind: 'gamble', only: 'party', text: () => `Rob the leader`, score: 'Fool half the table: <b>steal 2 points</b> from the leader' },
};

export function makeBoard(photos: Photo[], opts: { tiles: boolean; duel: boolean }): Tile[] {
  const tiles: Tile[] = photos.map(photo => ({ photo, used: false }));
  if (!opts.tiles || tiles.length < 9) return tiles;
  // Everything is hidden: the board gives nothing away.
  const idx = shuffle([...tiles.keys()]);
  tiles[idx[0]].golden = true;
  tiles[idx[1]].golden = true;
  const mode = opts.duel ? 'duel' : 'party';
  const pool = shuffle((Object.keys(SPECIALS) as Special[]).filter(k => !SPECIALS[k].only || SPECIALS[k].only === mode));
  const hidden = opts.duel ? 4 : 5; // + 2 golden = 6 / 7 surprises, 3 / 2 plain photos
  for (let k = 0; k < hidden; k++) {
    const t = tiles[idx[2 + k]], s = pool[k];
    t.special = s;
    if (s === 'twist') t.twist = Math.random() < 0.5 ? 'truth' : 'fib';
    if (s === 'character') t.character = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
  }
  return tiles;
}

/** Older saves stored twist tiles without `special`. */
export const specialOf = (t?: Tile): Special | undefined => t?.special ?? (t?.twist ? 'twist' : undefined);

/** Did the Fibber fool enough guessers (at least half, and at least one)? */
export const claims = (fooled: number, guessers: number) => fooled > 0 && fooled * 2 >= guessers;

/** Lines that `player` completes by owning tile `at`. */
export function newLines(board: Tile[], at: number, player: number): number[][] {
  return LINES.filter(l => l.includes(at) && l.every(i => board[i].owner === player));
}

// ---------------------------------------------------------------- scoring
export type EventKind =
  | 'dd-win' | 'dd-lose' | 'wolf' | 'bounty' | 'streak' | 'golden' | 'final'
  | 'allin-win' | 'allin-lose' | 'allin-safe' | 'heist-win' | 'heist-fail' | 'lucky' | 'thief'
  | 'perk' | 'cost' | 'miss';
export interface ScoreEvent { kind: EventKind; icon: string; html: string }

export interface TurnInput {
  players: PlayerStats[];
  fibber: number;
  choice: Choice;
  votes: Record<number, Choice>;
  doubled: Record<number, boolean>;
  board: Tile[];
  tileIdx?: number;
  tilesOn: boolean;
  powerUps: boolean;
  duel: boolean;
  finalRound: boolean;
}
export interface TurnResult {
  deltas: number[];
  fooled: number;
  guessers: number;
  everyone: boolean;
  claimed: boolean;
  lines: number[][];
  events: ScoreEvent[];
}

/** Score one turn. Updates player stats and the board; returns what happened, for the reveal. */
export function scoreTurn(g: TurnInput, esc: (s: string) => string): TurnResult {
  const { players: P, fibber: f, choice: c } = g;
  const name = (i: number) => `<b>${esc(P[i].name)}</b>`;
  const gs = P.map((_, i) => i).filter(i => i !== f);
  const tile = g.tileIdx !== undefined ? g.board[g.tileIdx] : undefined;
  const special = g.tilesOn ? specialOf(tile) : undefined;
  const deltas = P.map(() => 0);
  const events: ScoreEvent[] = [];
  const ev = (kind: EventKind, icon: string, html: string) => events.push({ kind, icon, html });

  c === 'fib' ? (P[f].fibs = (P[f].fibs ?? 0) + 1) : (P[f].truths = (P[f].truths ?? 0) + 1);

  // Calls
  const right = gs.filter(i => g.votes[i] === c);
  // Party bounty: the leader (alone at the top, with points) is fibbing.
  const bounty = g.powerUps && !g.duel && isSoleLeader(P, f);
  const fooled = gs.length - right.length;
  for (const i of gs) {
    const ok = g.votes[i] === c, dd = g.powerUps && g.doubled[i];
    if (ok) {
      deltas[i] += dd ? 2 : 1; P[i].correct++;
      if (dd) ev('dd-win', '💰', `${name(i)} doubled down and nailed it: <b>+2</b>`);
    } else if (dd) {
      deltas[f] += 1;
      ev('dd-lose', '💸', `${name(i)} doubled down… and missed. ${name(f)} <b>+1</b>`);
    }
  }
  const everyone = fooled === gs.length && gs.length > 0;
  deltas[f] += fooled + (gs.length >= 2 && everyone ? 1 : 0);
  P[f].fooled += fooled;

  if (bounty && right.length) {
    right.forEach(i => (deltas[i] += 1));
    ev('bounty', '👑', `Bounty collected! Everyone who caught the leader gets <b>+1</b>`);
  }

  if (g.powerUps) {
    // Lone wolf
    if (!g.duel && gs.length >= 3 && right.length === 1) {
      const w = right[0];
      deltas[w] += 1; P[w].wolves = (P[w].wolves ?? 0) + 1;
      ev('wolf', '🐺', `Lone wolf! Only ${name(w)} saw through it: <b>+1</b>`);
    }
    // Streaks
    for (const i of gs) {
      if (g.votes[i] === c) {
        P[i].streak = (P[i].streak ?? 0) + 1;
        P[i].bestStreak = Math.max(P[i].bestStreak ?? 0, P[i].streak!);
        if (P[i].streak! % 3 === 0) { deltas[i] += 1; ev('streak', '🔥', `${name(i)} is on fire: <b>${P[i].streak} in a row</b>, +1`); }
      } else P[i].streak = 0;
    }
  }

  // Surprises that change how this turn scores
  const won = claims(fooled, gs.length);
  const sx = special ? SPECIALS[special] : undefined;
  const sname = sx ? `${sx.name.replace('!', '')}` : '';
  const fibberWins = (mult: number, label: string) => {
    if (deltas[f] > 0) { deltas[f] *= mult; ev('perk', sx!.icon, `${sname}: ${label} ${name(f)} gets <b>+${deltas[f]}</b>`); }
    else ev('miss', sx!.icon, `${sname}: nobody fooled, so nothing to multiply`);
  };
  switch (special) {
    case 'twist': fibberWins(2, 'no choice, double points!'); break;
    case 'blind': fibberWins(3, 'chose blind, triple points!'); break;
    case 'blur': fibberWins(2, 'beat the clue, double points!'); break;
    case 'speed':
      if (won) { deltas[f] += 2; ev('perk', '⚡', `Speed round beaten! ${name(f)} <b>+2</b>`); }
      else ev('miss', '⚡', `Speed round: not enough people fooled, no bonus`);
      break;
    case 'sentence':
      if (won) { deltas[f] += 3; ev('perk', '☝️', `Mic drop! One sentence was all it took. ${name(f)} <b>+3</b>`); }
      else ev('miss', '☝️', `One sentence wasn't enough: no mic drop`);
      break;
    case 'character':
      if (fooled) { deltas[f] += fooled; ev('perk', '🎭', `What a performance! <b>+${fooled}</b> extra for ${name(f)}`); }
      else ev('miss', '🎭', `In character… but nobody bought it`);
      break;
    case 'pick2':
      if (right.length) {
        right.forEach(i => (deltas[i] += 1));
        deltas[f] -= right.length;
        ev('cost', '🖼️', `Pick one: ${right.length === 1 ? 'the guesser who caught' : `${right.length} guessers caught`} ${name(f)} and ${right.length === 1 ? 'takes' : 'each take'} <b>1 point</b>`);
      } else ev('perk', '🖼️', `Pick one paid off: nobody caught ${name(f)}`);
      break;
    case 'silent':
      if (right.length) { right.forEach(i => (deltas[i] += 1)); ev('cost', '🤐', `No questions, still caught! Right calls get <b>+1 extra</b>`); }
      else ev('perk', '🤐', `No questions, no clue: nobody caught ${name(f)}`);
      break;
  }

  // Multipliers
  if (g.tilesOn && tile?.golden) { deltas.forEach((_, i) => (deltas[i] *= 2)); ev('golden', '★', 'Golden photo: <b>points ×2</b>'); }
  if (g.powerUps && g.finalRound) { deltas.forEach((_, i) => (deltas[i] *= 2)); ev('final', '🏁', 'Final round: <b>points ×2</b>'); }

  // Gambles that pay out at the reveal
  if (special === 'allin') {
    if (won) { deltas[f] *= 2; ev('allin-win', '💣', `Double or nothing… <b>DOUBLE!</b> ${name(f)} gets <b>+${deltas[f]}</b>`); }
    else if (fooled === 0) { deltas[f] -= 2; ev('allin-lose', '💣', `Double or nothing… <b>nothing.</b> ${name(f)} loses 2`); }
    else ev('allin-safe', '💣', `Double or nothing: not enough fooled. No bonus, no loss`);
  }
  if (special === 'heist') {
    const others = P.map((p, i) => ({ p, i })).filter(x => x.i !== f && x.p.score > 0);
    const top = Math.max(0, ...others.map(x => x.p.score));
    const leader = others.find(x => x.p.score === top);
    if (won && leader) {
      const s = Math.min(2, leader.p.score);
      deltas[leader.i] -= s; deltas[f] += s;
      ev('heist-win', '🦹', `Heist pulled off! ${name(f)} steals <b>${s}</b> from ${name(leader.i)}`);
    } else ev('heist-fail', '🦹', won ? `Heist… but there was nothing to steal` : `Heist foiled! The table didn't buy it`);
  }
  if (special === 'lucky') { deltas[f] += 1; ev('lucky', '🍀', `Lucky box: ${name(f)} <b>+1</b>`); }

  // 1 vs 1: claim the board
  let claimed = false, lines: number[][] = [];
  if (g.tilesOn && g.duel && tile && g.tileIdx !== undefined) {
    claimed = won;
    tile.owner = claimed ? f : -1;
    if (claimed) {
      P[f].tiles = (P[f].tiles ?? 0) + 1;
      const got = [g.tileIdx];
      if (special === 'thief') {
        const stolen = pickTheft(g.board, g.tileIdx, f);
        if (stolen !== undefined) {
          const victim = g.board[stolen].owner!;
          g.board[stolen].owner = f;
          P[f].tiles = (P[f].tiles ?? 0) + 1; P[victim].tiles = Math.max(0, (P[victim].tiles ?? 1) - 1);
          got.push(stolen);
          ev('thief', '🧲', `Tile thief! ${name(f)} steals a tile from ${name(victim)}`);
        } else ev('thief', '🧲', `Tile thief… but there was nothing to steal`);
      }
      const seen = new Set<string>();
      lines = got.flatMap(at => newLines(g.board, at, f)).filter(l => !seen.has(l.join()) && !!seen.add(l.join()));
      deltas[f] += lines.length * LINE_BONUS;
    }
  }

  // Never below zero
  deltas.forEach((d, i) => { if (P[i].score + d < 0) deltas[i] = -P[i].score; });
  deltas.forEach((d, i) => (P[i].score += d));
  return { deltas, fooled, guessers: gs.length, everyone, claimed, lines, events };
}

/** Is player `i` alone at the top of the scoreboard (with at least one point)? */
export function isSoleLeader(P: { score: number }[], i: number) {
  return P[i].score > 0 && P.every((p, j) => j === i || p.score < P[i].score);
}

/** Tile thief: take the rival tile that helps most (completes a line, else blocks one, else any). */
function pickTheft(board: Tile[], at: number, me: number): number | undefined {
  const rivals = board.map((t, i) => ({ t, i })).filter(x => x.t.owner !== undefined && x.t.owner >= 0 && x.t.owner !== me).map(x => x.i);
  if (!rivals.length) return undefined;
  const mine = (i: number) => board[i].owner === me || i === at;
  const value = (i: number) => LINES.filter(l => l.includes(i)).reduce((v, l) => {
    const others = l.filter(j => j !== i);
    if (others.every(mine)) return v + 100;                       // completes my line
    if (others.every(j => board[j].owner === board[i].owner)) return v + 10; // breaks their line
    return v + others.filter(mine).length;
  }, 0);
  return rivals.sort((a, b) => value(b) - value(a))[0];
}

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
