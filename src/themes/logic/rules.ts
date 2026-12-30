/** Makes the puzzles, so that each has exactly one right answer and they never run out. */
import { sample, shuffle, type Rng } from '../../core/random';
import type { Band } from '../../core/session';
import { COLORS, SHAPES, type Cell, type Clue, type Color, type Figure } from './draw';

export type Tier = 1 | 2 | 3;
const between = (from: number, to: number, rng: Rng) => from + Math.floor(rng() * (to - from + 1));
const COLOR_IDS = Object.keys(COLORS) as Color[];
export const key = (f: Figure) => `${f.shape}-${f.color}-${f.size ?? 1}`;

/** `count` shapes, all different in both shape and colour. */
export function figures(count: number, rng: Rng = Math.random): Figure[] {
  const colors = sample(COLOR_IDS, count, rng);
  return sample(SHAPES, count, rng).map((shape, i) => ({ shape, color: colors[i] }));
}

/** A repeating pattern for the youngest: AB, then AAB or ABB, then ABC. */
export function shapePattern(tier: Tier, rng: Rng = Math.random): { cells: Figure[]; next: Figure; others: Figure[] } {
  const [a, b, c, ...others] = figures(5, rng);
  const unit = tier === 1 ? [a, b] : tier === 2 ? (rng() < 0.5 ? [a, a, b] : [a, b, b]) : [a, b, c];
  const length = tier === 1 ? between(4, 5, rng) : between(5, 6, rng);
  const at = (i: number) => unit[i % unit.length];
  return { cells: Array.from({ length }, (_, i) => at(i)), next: at(length), others: [...new Set([...unit, c, ...others])] };
}

/** A number pattern. SD 1 meets even steps, SD 2 and 3 meet two rules at once. */
export function numberPattern(band: Band, tier: Tier, rng: Rng = Math.random): { cells: number[]; next: number } {
  const series = (length: number, term: (i: number) => number) => {
    const all = Array.from({ length: length + 1 }, (_, i) => term(i));
    return { cells: all.slice(0, length), next: all[length] };
  };
  if (band !== '8-10') {
    const step = tier === 1 ? between(1, 2, rng) : tier === 2 ? sample([3, 5, 10], 1, rng)[0] : -between(2, 4, rng);
    const start = step < 0 ? between(30, 50, rng) : between(1, 20, rng);
    return series(4, (i) => start + step * i);
  }
  const start = between(1, 9, rng);
  if (tier === 1) return series(4, (i) => ((start % 4) + 1) * 2 ** i);
  if (tier === 2) {
    // Two patterns take turns.
    const [up, other, step] = [between(2, 5, rng), between(20, 40, rng), between(2, 5, rng)];
    return series(6, (i) => (i % 2 ? other - step * ((i - 1) / 2) : start + up * (i / 2)));
  }
  // The step itself grows.
  const grow = between(1, 3, rng);
  return series(5, (i) => start + grow * ((i * (i + 1)) / 2));
}

export interface Odd { things: number[] | Figure[]; answer: number; why: 'color' | 'shape' | 'count' | 'even' | 'times' | 'digits'; with?: number }

/** `choices` things of which one does not belong. */
export function oddOne(band: Band, tier: Tier, choices: number, rng: Rng = Math.random): Odd {
  const answer = between(0, choices - 1, rng);
  if (band === '4-5') {
    const [a, b] = figures(2, rng);
    if (tier < 3) {
      const other = tier === 1 ? { shape: a.shape, color: b.color } : { shape: b.shape, color: a.color };
      return { things: Array.from({ length: choices }, (_, i) => (i === answer ? other : a)), answer, why: tier === 1 ? 'color' : 'shape' };
    }
    // Colours all differ, so only the shape can single one out.
    const colors = Array.from({ length: choices }, (_, i) => COLOR_IDS[i % COLOR_IDS.length]);
    return { things: colors.map((color, i) => ({ shape: i === answer ? b.shape : a.shape, color })), answer, why: 'shape' };
  }
  if (band === '6-7' && tier === 2) {
    const [f] = figures(1, rng);
    const many = between(2, 6, rng);
    const few = many + (many > 2 && rng() < 0.5 ? -1 : 1);
    // Drawn as clusters by the caller: the number says how many.
    return { things: Array.from({ length: choices }, (_, i) => (i === answer ? few : many)), answer, why: 'count', with: SHAPES.indexOf(f.shape) };
  }
  const parity = band === '6-7' && tier === 1;
  const step = band === '6-7' ? (tier === 1 ? 2 : 5) : tier === 1 ? sample([3, 4], 1, rng)[0] : tier === 2 ? sample([6, 7, 9], 1, rng)[0] : 0;
  for (;;) {
    let things: number[];
    if (step) {
      const good = sample(Array.from({ length: 12 }, (_, i) => (i + 1) * step), choices - 1, rng);
      let odd = between(step, step * 12, rng);
      while (odd % step === 0) odd++;
      things = [...good];
      things.splice(answer, 0, odd);
    } else {
      // Digits that add up to the same number, all but one.
      const sum = between(6, 12, rng);
      const fits = Array.from({ length: 90 }, (_, i) => i + 10).filter((n) => digits(n) === sum);
      const rest = Array.from({ length: 90 }, (_, i) => i + 10).filter((n) => digits(n) !== sum);
      if (fits.length < choices - 1) continue;
      things = sample(fits, choices - 1, rng);
      things.splice(answer, 0, sample(rest, 1, rng)[0]);
    }
    // No other simple rule may single out a different number.
    const odds = things.filter((n) => n % 2).length;
    const lone = odds === 1 ? things.findIndex((n) => n % 2) : odds === choices - 1 ? things.findIndex((n) => n % 2 === 0) : answer;
    if (!parity && lone !== answer) continue;
    return { things, answer, why: parity ? 'even' : step ? 'times' : 'digits', with: step || undefined };
  }
}

export const digits = (n: number): number => [...String(n)].reduce((a, d) => a + Number(d), 0);

/** The four turns and their mirror images of a figure of squares. */
export function turned(cells: readonly Cell[], quarter: number, mirror = false): Cell[] {
  let out: Cell[] = cells.map(([x, y]) => [mirror ? -x : x, y]);
  for (let i = 0; i < quarter; i++) out = out.map(([x, y]) => [-y, x]);
  const left = Math.min(...out.map(([x]) => x));
  const top = Math.min(...out.map(([, y]) => y));
  return out.map(([x, y]): Cell => [x - left, y - top]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

export const shapeKey = (cells: readonly Cell[]): string => turned(cells, 0).join(' ');

/** Squares joined edge to edge, with no symmetry: every turn and mirror image looks different. */
export function lopsided(size: number, rng: Rng = Math.random): Cell[] {
  for (;;) {
    const cells: Cell[] = [[0, 0]];
    while (cells.length < size) {
      const [x, y] = sample(cells, 1, rng)[0];
      const [dx, dy] = sample<Cell>([[1, 0], [-1, 0], [0, 1], [0, -1]], 1, rng)[0];
      if (!cells.some(([a, b]) => a === x + dx && b === y + dy)) cells.push([x + dx, y + dy]);
    }
    const all = [0, 1, 2, 3].flatMap((q) => [shapeKey(turned(cells, q)), shapeKey(turned(cells, q, true))]);
    if (new Set(all).size === 8) return turned(cells, 0);
  }
}

export function orders(n: number): number[][] {
  if (!n) return [[]];
  return orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)]));
}

export function holds(clue: Clue, order: number[]): boolean {
  const at = (n: number) => order.indexOf(n);
  if (clue.kind === 'before') return at(clue.a) < at(clue.b);
  if (clue.kind === 'just') return at(clue.b) === at(clue.a) + 1;
  if (clue.kind === 'first') return at(clue.a) === 0;
  if (clue.kind === 'last') return at(clue.a) === order.length - 1;
  return at(clue.a) !== 0;
}

/** Clues that leave one order only, none of them spare. */
export function lineClues(order: number[], hard: boolean, rng: Rng = Math.random): Clue[] {
  const chain: Clue[] = order.slice(1).map((b, i) => ({ kind: 'before', a: order[i], b }));
  if (!hard) return shuffle(chain, rng);
  const pool: Clue[] = order.flatMap((a, i): Clue[] => [
    ...order.slice(i + 1).map((b): Clue => ({ kind: 'before', a, b })),
    ...(i + 1 < order.length ? [{ kind: 'just', a, b: order[i + 1] } as Clue] : []),
    ...(i === order.length - 1 ? [{ kind: 'last', a } as Clue] : []),
    ...(i > 0 ? [{ kind: 'notFirst', a } as Clue] : [{ kind: 'first', a } as Clue]),
  ]);
  const solved = (clues: Clue[]) => orders(order.length).filter((o) => clues.every((c) => holds(c, o))).length === 1;
  const picked: Clue[] = [];
  for (const clue of shuffle(pool, rng)) {
    if (solved(picked)) break;
    picked.push(clue);
  }
  // Drop whatever the others already say.
  for (const clue of [...picked]) {
    const without = picked.filter((c) => c !== clue);
    if (solved(without)) picked.splice(picked.indexOf(clue), 1);
  }
  return picked;
}

/**
 * A number square: each number once in every row and column, and with
 * `boxed`, once in each of the four quarters too.
 */
export function square(n: number, boxed: boolean, rng: Rng = Math.random): number[] {
  const symbols = shuffle(Array.from({ length: n }, (_, i) => i + 1), rng);
  // With quarters, rows and columns may only trade places inside their own half.
  const order = () => (boxed
    ? shuffle([shuffle([0, 1], rng), shuffle([2, 3], rng)], rng).flat()
    : shuffle(Array.from({ length: n }, (_, i) => i), rng));
  const [rows, cols] = [order(), order()];
  const base = (r: number, c: number) => (boxed ? ((r % 2) * 2 + Math.floor(r / 2) + c) % 4 : (r + c) % n);
  return Array.from({ length: n * n }, (_, i) => symbols[base(rows[Math.floor(i / n)], cols[i % n])]);
}

/** The numbers a blank square could hold, going only by its row, column and quarter. */
function open(cells: readonly (number | null)[], n: number, boxed: boolean, at: number): number[] {
  const [r, c] = [Math.floor(at / n), at % n];
  const seen = new Set<number | null>();
  for (let i = 0; i < n * n; i++) {
    const [ir, ic] = [Math.floor(i / n), i % n];
    const sameBox = boxed && Math.floor(ir / 2) === Math.floor(r / 2) && Math.floor(ic / 2) === Math.floor(c / 2);
    if (ir === r || ic === c || sameBox) seen.add(cells[i]);
  }
  return Array.from({ length: n }, (_, i) => i + 1).filter((v) => !seen.has(v));
}

/** Every number the asked square holds in some way of finishing the puzzle. */
export function answersAt(cells: readonly (number | null)[], n: number, boxed: boolean, ask: number): Set<number> {
  const grid = [...cells];
  const found = new Set<number>();
  const fill = (): void => {
    const at = grid.indexOf(null);
    if (at < 0) return void found.add(grid[ask]!);
    for (const value of open(grid, n, boxed, at)) {
      grid[at] = value;
      fill();
      grid[at] = null;
      if (found.size > 1) return;
    }
  };
  fill();
  return found;
}

/** A square with blanks, of which the asked one can still hold only one number. */
export function squarePuzzle(n: number, boxed: boolean, blanks: number, rng: Rng = Math.random): { cells: (number | null)[]; ask: number; answer: number } {
  const full = square(n, boxed, rng);
  const ask = Math.floor(rng() * n * n);
  const cells: (number | null)[] = [...full];
  cells[ask] = null;
  let left = blanks - 1;
  for (const i of shuffle(cells.map((_, k) => k).filter((k) => k !== ask), rng)) {
    if (left <= 0) break;
    const kept = cells[i];
    cells[i] = null;
    if (answersAt(cells, n, boxed, ask).size === 1) left--;
    else cells[i] = kept;
  }
  return { cells, ask, answer: full[ask] };
}

/** Every different figure of four and of five squares, counting turns and mirror images as the same. */
const piece = (text: string): Cell[] => text.split(' ').map((xy) => xy.split(',').map(Number) as Cell);
export const PIECES: Record<4 | 5, Cell[][]> = {
  4: ['0,0 1,0 2,0 3,0', '0,0 1,0 0,1 1,1', '0,0 1,0 2,0 1,1', '1,0 2,0 0,1 1,1', '0,0 0,1 0,2 1,2'].map(piece),
  5: [
    '1,0 2,0 0,1 1,1 1,2', '0,0 1,0 2,0 3,0 4,0', '0,0 0,1 0,2 0,3 1,3', '1,0 1,1 0,2 1,2 0,3', '0,0 1,0 0,1 1,1 0,2', '0,0 1,0 2,0 1,1 1,2',
    '0,0 2,0 0,1 1,1 2,1', '0,0 0,1 0,2 1,2 2,2', '0,0 0,1 1,1 1,2 2,2', '1,0 0,1 1,1 2,1 1,2', '1,0 0,1 1,1 1,2 1,3', '0,0 1,0 1,1 1,2 2,2',
  ].map(piece),
};

/** A name for a figure that is the same however it is turned or flipped. */
export const freeKey = (cells: readonly Cell[]): string =>
  [0, 1, 2, 3].flatMap((q) => [shapeKey(turned(cells, q)), shapeKey(turned(cells, q, true))]).sort()[0];

/** A way across a square field, from the first square to the last, that never crosses itself. */
export function walk(size: number, rng: Rng = Math.random): number[] {
  const goal = size * size - 1;
  const path = [0];
  const tried = new Map<number, Set<number>>();
  while (path[path.length - 1] !== goal) {
    const at = path[path.length - 1];
    const [x, y] = [at % size, Math.floor(at / size)];
    const used = tried.get(path.length) ?? new Set<number>();
    tried.set(path.length, used);
    const next = shuffle([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]], rng)
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < size && ny < size)
      .map(([nx, ny]) => ny * size + nx)
      .find((n) => !path.includes(n) && !used.has(n));
    if (next === undefined) {
      tried.delete(path.length);
      path.pop();
      continue;
    }
    used.add(next);
    path.push(next);
  }
  return path;
}
