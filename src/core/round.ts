import { sample, shuffle, type Rng } from './random';

export const ROUND_LENGTH = 5;

export interface Item { code: string }

/** Flags that are too alike to show side by side to the youngest players. */
const LOOKALIKES: string[][] = [['au', 'nz'], ['it', 'mx', 'ng'], ['fr', 'nl', 'gb'], ['de', 'eg'], ['in', 'eg']];

export const looksAlike = (a: string, b: string): boolean =>
  LOOKALIKES.some((group) => a !== b && group.includes(a) && group.includes(b));

export interface Question<T extends Item> { answer: T; choices: T[] }

export function makeQuestions<T extends Item>(
  pool: readonly T[],
  choiceCount: number,
  { length = ROUND_LENGTH, avoidLookalikes = false, preferLookalikes = false, rng = Math.random as Rng } = {},
): Question<T>[] {
  return sample(pool, length, rng).map((answer) => {
    const choices = [answer];
    let others = shuffle(pool, rng);
    if (preferLookalikes) {
      others = [...others].sort((a, b) => Number(looksAlike(answer.code, b.code)) - Number(looksAlike(answer.code, a.code)));
    }
    for (const other of others) {
      if (choices.length >= choiceCount) break;
      if (other.code === answer.code) continue;
      if (avoidLookalikes && choices.some((c) => looksAlike(c.code, other.code))) continue;
      choices.push(other);
    }
    return { answer, choices: shuffle(choices, rng) };
  });
}
