/**
 * Something to do with the hands rather than a question to answer: pieces are
 * dragged into bins. A bin either takes the pieces that belong to it, or is
 * filled until the values in it add up to its target.
 */
import type { Text } from './i18n';
import type { Pic } from './question';

export interface Piece {
  id: string;
  picture?: Pic;
  /** Written large on the piece when there is no picture. */
  text?: string;
  arabic?: string;
  /** The bin this piece belongs in; none for a piece that is not needed. */
  home?: string;
  /** Recording played when the piece is picked up. */
  clip?: string;
  /** Said when the piece is dropped in the wrong place. */
  hint?: Text;
  /** What it adds to a bin that has a target. */
  value?: number;
}

export interface Bin {
  id: string;
  label?: Text;
  picture?: Pic;
  /** Fill until the values add up to this. */
  target?: number;
  /** Written in place of the bare target, such as a price. */
  targetText?: string;
  /** Takes one piece only, like a slot. */
  single?: boolean;
  /** A slot for whichever piece carries this text, as when spelling a word. */
  wants?: string;
}

export interface Mission {
  /** Collection item this mission is about. */
  item: string;
  prompt: Text;
  clip?: string;
  /** Shown above the bins. */
  board?: Pic;
  pieces: Piece[];
  bins: Bin[];
  /** Slots run from right to left, as Arabic is read. */
  rtl?: boolean;
  /** A wrong drop only shakes: no heart is lost and nothing is crossed out. For words of the Quran. */
  gentle?: boolean;
  /** Recordings played one after another when the mission is done. */
  clips?: string[];
  /** The running total of a bin is not shown. */
  blind?: boolean;
  praise: Text;
  reveal: Text;
}

/** What a piece says, in either script. */
export const written = (piece: Piece): string | undefined => piece.arabic ?? piece.text;

/** Whether the pieces now in the bins complete the mission. */
export function complete(mission: Mission, placed: ReadonlyMap<string, string>): boolean {
  const sorted = mission.pieces.every((p) => !p.home || placed.get(p.id) === p.home);
  const spelled = mission.bins.every((bin) => bin.wants === undefined
    || mission.pieces.some((p) => placed.get(p.id) === bin.id && written(p) === bin.wants));
  return sorted && spelled && mission.bins.every((bin) => bin.target === undefined || total(mission, placed, bin.id) === bin.target);
}

export const total = (mission: Mission, placed: ReadonlyMap<string, string>, bin: string): number =>
  mission.pieces.reduce((sum, p) => sum + (placed.get(p.id) === bin ? p.value ?? 0 : 0), 0);

/**
 * A way to finish from where things stand: which piece goes to which bin.
 * Null when there is none, which a mission as first set out must never be.
 */
export function solve(mission: Mission, placed: ReadonlyMap<string, string> = new Map()): Map<string, string> | null {
  const plan = new Map<string, string>();
  for (const p of mission.pieces) {
    if (p.home && placed.get(p.id) !== p.home) plan.set(p.id, p.home);
  }
  // Slots take any loose piece with their text.
  const taken = new Set<string>();
  for (const bin of mission.bins) {
    if (bin.wants === undefined || mission.pieces.some((p) => placed.get(p.id) === bin.id)) continue;
    const piece = mission.pieces.find((p) => !p.home && !placed.has(p.id) && !taken.has(p.id) && written(p) === bin.wants);
    if (!piece) return null;
    taken.add(piece.id);
    plan.set(piece.id, bin.id);
  }
  const free = mission.pieces.filter((p) => !p.home && !placed.has(p.id) && !taken.has(p.id));
  const bins = mission.bins.filter((b) => b.target !== undefined);
  const used = new Set<string>();
  const fill = (index: number): boolean => {
    if (index === bins.length) return true;
    const bin = bins[index];
    const pick = (from: number, left: number): boolean => {
      if (left === 0) return fill(index + 1);
      for (let i = from; i < free.length; i++) {
        const piece = free[i];
        const value = piece.value ?? 0;
        if (used.has(piece.id) || value <= 0 || value > left) continue;
        used.add(piece.id);
        plan.set(piece.id, bin.id);
        if (pick(i + 1, left - value)) return true;
        used.delete(piece.id);
        plan.delete(piece.id);
      }
      return false;
    };
    const left = bin.target! - total(mission, placed, bin.id);
    return left >= 0 && pick(0, left);
  };
  return fill(0) ? plan : null;
}

/** A letter, number or word to trace with a finger. */
export interface Glyph {
  /** Collection item this is about. */
  item: string;
  prompt: Text;
  clip?: string;
  text: string;
  arabic?: boolean;
  praise: Text;
}

/** Something that may be found while exploring. */
export interface Found {
  id: string;
  name: Text;
  picture?: Pic;
  /** One of the things the hunt is after. */
  wanted: boolean;
}

/** A place to search for everything of one kind. */
export interface Hunt {
  /** Collection item this hunt is about. */
  item: string;
  prompt: Text;
  things: Found[];
  praise: Text;
  /** Said after a wrong pick: what the hunt is after, once more. */
  reveal: Text;
}

/** A square field to cross, corner to corner, on the squares that keep a rule. */
export interface Maze {
  /** Collection item this maze is about. */
  item: string;
  prompt: Text;
  /** Squares along one side. */
  size: number;
  /** Row by row. The first is the start and the last is the way out. */
  cells: { text?: string; picture?: Pic; ok: boolean }[];
  praise: Text;
  /** Said after a wrong step: the rule once more. */
  reveal: Text;
}

/** The shortest way from a square to the way out, or null when there is none. */
export function wayOut(maze: Maze, from = 0, closed: ReadonlySet<number> = new Set()): number[] | null {
  const { size, cells } = maze;
  const before = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift()!;
    if (at === cells.length - 1) {
      const path = [at];
      while (before.get(path[0])! >= 0) path.unshift(before.get(path[0])!);
      return path;
    }
    const [x, y] = [at % size, Math.floor(at / size)];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const next = ny * size + nx;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size || before.has(next) || !cells[next].ok || closed.has(next)) continue;
      before.set(next, at);
      queue.push(next);
    }
  }
  return null;
}
