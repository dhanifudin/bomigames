import { sample, shuffle, type Rng } from './random';

export type Level = 'easy' | 'medium' | 'hard';
export const ROUND_LENGTH = 5;
export const HINT_AFTER_MISSES = 2;

export interface Item { code: string }

/** Flags that are too alike to show side by side to the youngest players. */
const LOOKALIKES: string[][] = [['au', 'nz']];

export const looksAlike = (a: string, b: string): boolean =>
  LOOKALIKES.some((group) => a !== b && group.includes(a) && group.includes(b));

export interface Question<T extends Item> { answer: T; choices: T[] }

export function makeQuestions<T extends Item>(
  pool: readonly T[],
  choiceCount: number,
  { length = ROUND_LENGTH, avoidLookalikes = false, rng = Math.random as Rng } = {},
): Question<T>[] {
  return sample(pool, length, rng).map((answer) => {
    const choices = [answer];
    for (const other of shuffle(pool, rng)) {
      if (choices.length >= choiceCount) break;
      if (other.code === answer.code) continue;
      if (avoidLookalikes && choices.some((c) => looksAlike(c.code, other.code))) continue;
      choices.push(other);
    }
    return { answer, choices: shuffle(choices, rng) };
  });
}

/** Tracks misses on one question. */
export class Attempt {
  misses = 0;
  miss(): void { this.misses++; }
  get firstTry(): boolean { return this.misses === 0; }
  get needsHint(): boolean { return this.misses >= HINT_AFTER_MISSES; }
}
