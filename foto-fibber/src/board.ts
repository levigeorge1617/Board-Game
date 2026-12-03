// The 3×3 punch-out board, now with stakes.
//
// - CLAIM:   fool at least half the guessers and the tile becomes yours (your colour).
//            Otherwise it's BUSTED (crossed out, nobody's).
// - LINES:   own three in a row (row, column or diagonal) → +3 bonus, once per line.
// - GOLDEN ★ tiles (2 per board, visible): every point scored that turn is doubled.
// - TWIST ? tile (1 per board, hidden): flip it and the game decides for you:
//            you MUST tell the truth, or you MUST fib.
//
// Picking a tile is now a choice: grab the golden one, block a rival's line,
// or build your own.
import type { Photo } from './photos';

export type Choice = 'truth' | 'fib';
export interface Tile {
  photo: Photo;
  used: boolean;
  owner?: number;     // player index that claimed it; -1 = busted
  golden?: boolean;
  twist?: Choice;     // hidden until flipped
}

export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
export const LINE_BONUS = 3;

export function makeBoard(photos: Photo[], bonuses: boolean): Tile[] {
  const tiles: Tile[] = photos.map(photo => ({ photo, used: false }));
  if (!bonuses || tiles.length < 9) return tiles;
  const idx = shuffle([...tiles.keys()]);
  tiles[idx[0]].golden = true;
  tiles[idx[1]].golden = true;
  tiles[idx[2]].twist = Math.random() < 0.5 ? 'truth' : 'fib';
  return tiles;
}

/** Did this Fibber fool enough guessers to claim the tile? */
export const claims = (fooled: number, guessers: number) => fooled > 0 && fooled * 2 >= guessers;

/** Lines that `player` completes by owning tile `at` (only new lines). */
export function newLines(board: Tile[], at: number, player: number): number[][] {
  return LINES.filter(l => l.includes(at) && l.every(i => board[i].owner === player));
}

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
