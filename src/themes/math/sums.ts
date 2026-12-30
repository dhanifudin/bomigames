/** Numbers for the maths games, by age and by how far up the levels a child is. */
import { sample, shuffle, type Rng } from '../../core/random';
import type { Band } from '../../core/session';

export type Op = '+' | '−' | '×';
export interface Sum { a: number; b: number; op: Op }

type Tier = 1 | 2 | 3;

/** The largest number to count. */
export const COUNT_TO: Record<Band, [number, number, number]> = { '4-5': [5, 8, 10], '6-7': [10, 15, 20], '8-10': [12, 16, 20] };
/** The largest number in adding and taking away. */
const SUM_TO: Record<Band, [number, number, number]> = { '4-5': [5, 8, 10], '6-7': [10, 15, 20], '8-10': [30, 60, 100] };

export const answerOf = ({ a, b, op }: Sum): number => (op === '+' ? a + b : op === '−' ? a - b : a * b);
export const written = ({ a, b, op }: Sum): string => `${a} ${op} ${b}`;

const between = (from: number, to: number, rng: Rng) => from + Math.floor(rng() * (to - from + 1));

/** One sum. The oldest meet times tables from the middle levels. */
export function makeSum(band: Band, tier: Tier, rng: Rng = Math.random): Sum {
  const max = SUM_TO[band][tier - 1];
  if (band === '8-10' && tier > 1 && rng() < (tier === 3 ? 0.6 : 0.35)) {
    const top = tier === 3 ? 10 : 5;
    return { a: between(2, top, rng), b: between(2, top, rng), op: '×' };
  }
  const low = band === '8-10' ? 6 : 1;
  const total = between(low * 2, max, rng);
  const part = between(low, total - low, rng);
  return rng() < 0.5 ? { a: part, b: total - part, op: '+' } : { a: total, b: part, op: '−' };
}

/** `count` sums, no two with the same answer where the range allows it. */
export function makeSums(band: Band, tier: Tier, count: number, rng: Rng = Math.random): Sum[] {
  const byAnswer = new Map<number, Sum>();
  for (let tries = 0; byAnswer.size < count && tries < 500; tries++) {
    const sum = makeSum(band, tier, rng);
    byAnswer.set(answerOf(sum), sum);
  }
  const sums = [...byAnswer.values()];
  while (sums.length < count) sums.push(makeSum(band, tier, rng));
  return shuffle(sums, rng);
}

/** `count` numbers up to `max`, all different while there are enough. */
export function makeNumbers(max: number, count: number, rng: Rng = Math.random): number[] {
  const all = Array.from({ length: max }, (_, i) => i + 1);
  const out = sample(all, count, rng);
  while (out.length < count) out.push(...sample(all, count - out.length, rng));
  return out;
}

/** Wrong answers: far from the right one at first, close neighbours later. */
export function wrongNumbers(right: number, count: number, near: 'avoid' | 'any' | 'prefer', max: number, rng: Rng = Math.random): number[] {
  const top = Math.max(max, right + count + 2);
  const all = Array.from({ length: top + 1 }, (_, i) => i).filter((n) => n !== right);
  const close = (n: number) => Math.abs(n - right) <= 2 || Math.abs(n - right) === 10;
  if (near === 'any') return sample(all.filter((n) => Math.abs(n - right) <= 10), count, rng);
  const first = sample(all.filter((n) => (near === 'prefer' ? close(n) : !close(n) && Math.abs(n - right) <= 10)), count, rng);
  return [...first, ...sample(all.filter((n) => !first.includes(n) && Math.abs(n - right) <= 10), count - first.length, rng)];
}
