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
  /** The running total of a bin is not shown. */
  blind?: boolean;
  praise: Text;
  reveal: Text;
}

/** Whether the pieces now in the bins complete the mission. */
export function complete(mission: Mission, placed: ReadonlyMap<string, string>): boolean {
  const sorted = mission.pieces.every((p) => !p.home || placed.get(p.id) === p.home);
  const spelled = mission.bins.every((bin) => bin.wants === undefined
    || mission.pieces.some((p) => placed.get(p.id) === bin.id && p.text === bin.wants));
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
    const piece = mission.pieces.find((p) => !p.home && !placed.has(p.id) && !taken.has(p.id) && p.text === bin.wants);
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
