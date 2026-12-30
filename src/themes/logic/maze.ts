/** Rules for crossing a field: which squares may be stepped on. */
import { t, type Text } from '../../core/i18n';
import type { Maze } from '../../core/mission';
import type { Pic } from '../../core/question';
import { sample } from '../../core/random';
import type { LevelSpec } from '../levels';
import { COLORS, figure, SHAPES, type Color, type Shape } from './draw';
import { digits, walk } from './rules';

type Face = { text?: string; picture?: Pic };
export interface Rule { prompt: Text; good: () => Face; bad: () => Face; /** Whether a number keeps the rule, for rules about numbers. */ keeps?: (n: number) => boolean }

const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const one = <T>(list: readonly T[]): T => sample(list, 1)[0];
const COLOR_IDS = Object.keys(COLORS) as Color[];
const COLOR_NAMES: Record<Color, Text> = {
  red: t('merah', 'red'), blue: t('biru', 'blue'), yellow: t('kuning', 'yellow'), green: t('hijau', 'green'), purple: t('ungu', 'purple'),
};
const SHAPE_NAMES: Record<Shape, Text> = {
  circle: t('lingkaran', 'circles'), square: t('persegi', 'squares'), triangle: t('segitiga', 'triangles'),
  star: t('bintang', 'stars'), diamond: t('ketupat', 'diamonds'),
};

/** A rule about numbers: squares show numbers from a range, some keeping it and some not. */
function numbers(prompt: Text, keeps: (n: number) => boolean, from: number, to: number): Rule {
  const all = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const [yes, no] = [all.filter(keeps), all.filter((n) => !keeps(n))];
  return { prompt, keeps, good: () => ({ text: String(one(yes)) }), bad: () => ({ text: String(one(no)) }) };
}

const isPrime = (n: number): boolean => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d);

function byColour(): Rule {
  const color = one(COLOR_IDS);
  return {
    prompt: t(`Injak hanya yang ${COLOR_NAMES[color].id}!`, `Step only on the ${COLOR_NAMES[color].en} ones!`),
    good: () => ({ picture: figure({ shape: one(SHAPES), color }) }),
    bad: () => ({ picture: figure({ shape: one(SHAPES), color: one(COLOR_IDS.filter((c) => c !== color)) }) }),
  };
}

function byShape(): Rule {
  const shape = one(SHAPES);
  return {
    prompt: t(`Injak hanya ${SHAPE_NAMES[shape].id}!`, `Step only on the ${SHAPE_NAMES[shape].en}!`),
    good: () => ({ picture: figure({ shape, color: one(COLOR_IDS) }) }),
    bad: () => ({ picture: figure({ shape: one(SHAPES.filter((s) => s !== shape)), color: one(COLOR_IDS) }) }),
  };
}

/** Sums that come to a number, among sums that do not. */
function bySum(): Rule {
  const total = pick(8, 15);
  const sum = (n: number) => { const a = pick(1, n - 1); return `${a} + ${n - a}`; };
  return {
    prompt: t(`Injak hanya yang hasilnya ${total}!`, `Step only on sums that make ${total}!`),
    good: () => ({ text: sum(total) }),
    bad: () => ({ text: sum(total + one([-3, -2, -1, 1, 2, 3])) }),
  };
}

export function ruleFor(spec: LevelSpec): Rule {
  const multiples = (k: number, to: number) =>
    numbers(t(`Injak hanya kelipatan ${k}!`, `Step only on multiples of ${k}!`), (n) => n % k === 0, 2, to);
  if (spec.band === '4-5') {
    if (spec.tier === 1) return byColour();
    if (spec.tier === 2) return byShape();
    const limit = pick(4, 7);
    return numbers(t(`Injak hanya angka yang lebih kecil dari ${limit}!`, `Step only on numbers smaller than ${limit}!`), (n) => n < limit, 1, 10);
  }
  if (spec.band === '6-7') {
    if (spec.tier === 1) {
      return Math.random() < 0.5
        ? numbers(t('Injak hanya bilangan genap!', 'Step only on even numbers!'), (n) => n % 2 === 0, 1, 30)
        : numbers(t('Injak hanya bilangan ganjil!', 'Step only on odd numbers!'), (n) => n % 2 === 1, 1, 30);
    }
    if (spec.tier === 2) return Math.random() < 0.5 ? multiples(5, 60) : bySum();
    return multiples(one([2, 3]), 40);
  }
  if (spec.tier === 1) return multiples(one([3, 4]), 50);
  if (spec.tier === 2) return multiples(one([6, 7, 8, 9]), 99);
  const total = pick(6, 11);
  return Math.random() < 0.5
    ? numbers(t('Injak hanya bilangan prima!', 'Step only on prime numbers!'), isPrime, 2, 60)
    : numbers(t(`Injak hanya angka yang jumlah digitnya ${total}!`, `Step only on numbers whose digits add up to ${total}!`), (n) => digits(n) === total, 10, 99);
}

export function mazes(spec: LevelSpec, item: string): Maze[] {
  return Array.from({ length: spec.count }, (): Maze => {
    const rule = ruleFor(spec);
    const size = spec.choices;
    const path = new Set(walk(size));
    return {
      item, size, prompt: rule.prompt, reveal: rule.prompt, praise: t('Sampai! Hebat.', 'You made it across!'),
      // A few safe squares off the way make dead ends.
      cells: Array.from({ length: size * size }, (_, i) => {
        const ok = path.has(i) || Math.random() < 0.12;
        return { ...(ok ? rule.good() : rule.bad()), ok };
      }),
    };
  });
}
