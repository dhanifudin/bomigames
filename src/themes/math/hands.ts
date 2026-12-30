/** Maths done by hand: fill baskets to a number, pay exact prices, sort by what things are worth. */
import { t, type Text } from '../../core/i18n';
import type { Bin, Mission, Piece } from '../../core/mission';
import type { Pic } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import type { LevelSpec } from '../levels';
import { cluster, COLORS, SHAPES, type Color } from '../logic/draw';
import { numberLine, rupiah } from './draw';

const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const one = <T>(list: readonly T[]): T => sample(list, 1)[0];
const DONE = { praise: t('Pas sekali!', 'Exactly right!'), reveal: t('Coba lagi ya', 'Have another go') };
const numbered = (n: number | string): Text => t(String(n), String(n));

interface Filling {
  /** Values a piece can have. */
  pool: number[];
  /** Pieces that make up one target. */
  per: [number, number];
  /** The largest target allowed. */
  most?: number;
  prompt: Text;
  show: (value: number) => Partial<Piece>;
  targetText?: (target: number) => string;
}

/** Bins whose targets are made from pieces drawn from a pool, plus a few pieces to spare. */
function filling(spec: LevelSpec, item: (n: number) => string, { pool, per, most = Infinity, prompt, show, targetText }: Filling): Mission {
  const count = Math.max(1, spec.bins - 1);
  for (;;) {
    const sets = Array.from({ length: count }, () => Array.from({ length: pick(...per) }, () => one(pool)));
    const targets = sets.map((set) => set.reduce((a, b) => a + b, 0));
    if (Math.max(...targets) > most || new Set(targets).size < count) continue;
    const values = [...sets.flat(), ...Array.from({ length: pick(1, 2) }, () => one(pool))];
    return {
      item: item(targets[0]), prompt, ...DONE, blind: spec.level >= 7,
      bins: targets.map((target, i): Bin => ({ id: `b${i}`, target, targetText: targetText?.(target) })),
      pieces: shuffle(values).map((value, i): Piece => ({ id: `p${i}`, value, text: String(value), ...show(value) })),
    };
  }
}

/** Fill, pay and load: the child makes each number out of smaller ones. */
export function building(spec: LevelSpec, things: Pic[], item: (n: number) => string): Mission[] {
  return Array.from({ length: spec.count }, () => {
    if (spec.band === '4-5') {
      const picture = one(things);
      const dots = (value: number) => (value === 1 ? { picture } : { picture: cluster({ shape: 'circle', color: 'red' }, value) });
      return filling(spec, item, {
        pool: [[1], [1, 2], [1, 2, 3]][spec.tier - 1], per: spec.tier === 1 ? [2, 4] : [3, 4], most: 10, show: dots,
        prompt: t('Isi keranjang sampai jumlahnya sama dengan angkanya!', 'Fill each basket until it holds its number!'),
      });
    }
    const coin = { show: () => ({}), targetText: rupiah, prompt: t('Bayar dengan uang pas!', 'Pay the exact price!') };
    const load = { show: () => ({}), prompt: t('Muat truk sampai beratnya pas!', 'Load each truck to exactly its number!') };
    if (spec.band === '6-7') {
      if (spec.tier === 2) return filling(spec, item, { ...coin, pool: [100, 200, 500], per: [2, 3] });
      if (spec.tier === 3) return filling(spec, item, { ...load, pool: [1, 2, 5, 10, 20], per: [3, 3] });
      // Tens and ones: more of each than the number needs.
      const [tens, ones] = [pick(1, 3), pick(1, 5)];
      const values = [...Array<number>(tens + 1).fill(10), ...Array<number>(ones + 1).fill(1)];
      return {
        item: item(ones), ...DONE, prompt: t('Susun angkanya dari puluhan dan satuan!', 'Build the number from tens and ones!'),
        bins: [{ id: 'b0', target: tens * 10 + ones }],
        pieces: shuffle(values).map((value, i) => ({ id: `p${i}`, value, text: String(value) })),
      };
    }
    if (spec.tier === 1) return filling(spec, item, { ...coin, pool: [100, 200, 500, 1000, 2000], per: [3, 3] });
    const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    return filling(spec, item, { ...load, pool: spec.tier === 2 ? numbers(3, 15) : numbers(6, 30), per: spec.tier === 2 ? [3, 3] : [3, 4] });
  });
}

/** Pieces dealt out so that every bin gets at least one. */
function dealt(spec: LevelSpec, bins: Bin[], make: (bin: Bin, index: number) => Partial<Piece> | null): Piece[] {
  const pieces: Piece[] = [];
  const seen = new Set<string>();
  for (let tries = 0; pieces.length < Math.max(spec.choices, bins.length) && tries < 400; tries++) {
    const index = pieces.length < bins.length ? pieces.length : pick(0, bins.length - 1);
    const made = make(bins[index], index);
    const mark = made && (made.text ?? made.picture?.src ?? '');
    if (!made || !mark || seen.has(mark)) continue;
    seen.add(mark);
    pieces.push({ id: `p${pieces.length}`, home: bins[index].id, ...made });
  }
  return shuffle(pieces);
}

/** Something that works out to `answer`. */
function working(answer: number, hard: boolean): string {
  const kinds = ['+', '−'];
  const factor = [2, 3, 4, 5, 6, 7, 8, 9].filter((f) => answer % f === 0 && answer / f >= 2 && answer / f <= 12);
  if (hard && factor.length) kinds.push('×');
  if (hard && answer <= 12) kinds.push('÷');
  const kind = one(kinds);
  if (kind === '×') { const f = one(factor); return `${f} × ${answer / f}`; }
  if (kind === '÷') { const f = pick(2, 9); return `${answer * f} ÷ ${f}`; }
  if (kind === '−' || answer < 2) { const y = pick(1, 12); return `${answer + y} − ${y}`; }
  const x = pick(1, answer - 1);
  return `${x} + ${answer - x}`;
}

const distinct = (count: number, from: number, to: number): number[] =>
  sample(Array.from({ length: to - from + 1 }, (_, i) => from + i), count).sort((a, b) => a - b);

/** Sort by what each piece is worth. */
export function sorting(spec: LevelSpec, item: (n: number) => string): Mission[] {
  const colors = Object.keys(COLORS) as Color[];
  return Array.from({ length: spec.count }, (): Mission => {
    const sortBy = (prompt: Text, bins: Bin[], make: (bin: Bin, index: number) => Partial<Piece> | null, about: number): Mission =>
      ({ item: item(about), prompt, ...DONE, bins, pieces: dealt(spec, bins, make) });
    const answers = (numbers: number[]): Bin[] => numbers.map((n) => ({ id: String(n), label: numbered(n) }));

    if (spec.band === '4-5') {
      const numbers = distinct(spec.bins, 1, [5, 8, 10][spec.tier - 1]);
      return sortBy(t('Hitung, lalu masukkan ke angka yang cocok!', 'Count, then drop each into its number!'), answers(numbers),
        (bin) => ({ picture: cluster({ shape: one(SHAPES), color: one(colors) }, Number(bin.id)) }), numbers[0]);
    }
    if (spec.band === '6-7' && spec.tier === 1) {
      const bins: Bin[] = [{ id: 'even', label: t('Genap', 'Even') }, { id: 'odd', label: t('Ganjil', 'Odd') }];
      return sortBy(t('Genap atau ganjil? Pilah angkanya!', 'Even or odd? Sort the numbers!'), bins,
        (_, i) => ({ text: String(pick(1, 10) * 2 - i) }), 2);
    }
    if (spec.band === '6-7' && spec.tier === 3) {
      const starts = distinct(spec.bins, 1, 4).map((n) => n * 10);
      const bins = starts.map((s): Bin => ({ id: String(s), label: numbered(`${s}–${s + 9}`) }));
      return sortBy(t('Hitung dulu, lalu masukkan ke kelompoknya!', 'Work it out, then drop it in its group!'), bins,
        (bin) => ({ text: working(Number(bin.id) + pick(0, 9), false) }), starts[0] / 10);
    }
    if (spec.band === '8-10' && spec.tier === 1) {
      const [a, b] = one([[3, 4], [3, 5], [4, 5], [6, 7], [4, 7]]);
      const bins: Bin[] = [a, b].map((n) => ({ id: String(n), label: t(`Kelipatan ${n}`, `Multiples of ${n}`) }));
      // A number in both tables would have two homes.
      return sortBy(t('Angka ini ada di perkalian berapa?', 'Which times table is each number in?'), bins, (bin) => {
        const [mine, other] = [Number(bin.id), bin.id === String(a) ? b : a];
        const n = mine * pick(2, 10);
        return n % other ? { text: String(n) } : null;
      }, a);
    }
    if (spec.band === '8-10' && spec.tier === 3) {
      const all: Bin[] = [
        { id: 'less', label: numbered('< ½') }, { id: 'half', label: numbered('= ½') },
        { id: 'more', label: numbered('> ½') }, { id: 'whole', label: numbered('= 1') },
      ];
      return sortBy(t('Pecahan ini lebih kecil atau lebih besar dari setengah?', 'Is each fraction less or more than a half?'), all.slice(0, spec.bins), (bin) => {
        const bottom = one(bin.id === 'half' ? [2, 4, 6, 8, 10] : [3, 4, 5, 6, 8, 10]);
        const top = bin.id === 'whole' ? bottom : bin.id === 'half' ? bottom / 2 : pick(1, bottom - 1);
        const fits = bin.id === 'less' ? top * 2 < bottom : bin.id === 'more' ? top * 2 > bottom : true;
        return fits ? { text: `${top}/${bottom}` } : null;
      }, 2);
    }
    // Workings that come to the same answer go together.
    const hard = spec.band === '8-10';
    const numbers = distinct(spec.bins, hard ? 12 : 5, hard ? 48 : 18);
    return sortBy(t('Hitung dulu, lalu masukkan ke jawabannya!', 'Work each one out, then drop it on its answer!'), answers(numbers),
      (bin) => ({ text: working(Number(bin.id), hard) }), numbers[0]);
  });
}

/** Steps along a number line, by age and tier: the youngest count on by ones. */
const STEPS: Record<LevelSpec['band'], number[][]> = {
  '4-5': [[1], [1], [2]],
  '6-7': [[2, 5, 10], [5, 10], [3, 4]],
  '8-10': [[25, 50, 100], [6, 7, 8, 9], [15, 125, 250]],
};

/** A number line with gaps: drag each number onto its letter. */
export function numberLines(spec: LevelSpec, item: (n: number) => string): Mission[] {
  return Array.from({ length: spec.count }, (): Mission => {
    const step = one(STEPS[spec.band][spec.tier - 1]);
    const start = step * pick(spec.band === '4-5' && spec.tier === 1 ? 0 : 1, spec.band === '4-5' ? 6 : 9)
      + (spec.deep && spec.band !== '4-5' ? pick(1, step - 1) : 0);
    const ticks = 7;
    const gaps = sample(Array.from({ length: ticks }, (_, i) => i), Math.min(5, spec.bins + 1)).sort((a, b) => a - b);
    const rest = Array.from({ length: ticks }, (_, i) => i).filter((i) => !gaps.includes(i));
    // Later only two numbers stay on the line, so the step has to be worked out.
    const kept = spec.tier === 3 || spec.deep ? sample(rest, 2) : rest;
    const value = (i: number) => start + i * step;
    const letter = (i: number) => 'ABCDE'[gaps.indexOf(i)];
    return {
      item: item(step), ...DONE,
      prompt: t('Angka mana yang hilang? Seret ke hurufnya!', 'Which numbers are missing? Drag each to its letter!'),
      board: numberLine(Array.from({ length: ticks }, (_, i) => (gaps.includes(i) ? letter(i) : kept.includes(i) ? value(i) : null))),
      bins: gaps.map((i) => ({ id: letter(i), single: true, label: numbered(letter(i)) })),
      pieces: shuffle(gaps).map((i) => ({ id: `n${value(i)}`, text: String(value(i)), home: letter(i) })),
    };
  });
}
