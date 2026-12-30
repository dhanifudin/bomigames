/** Sorting by a rule: colour, shape, both at once, digits, and turned or mirrored shapes. */
import { t, type Text } from '../../core/i18n';
import type { Bin, Mission, Piece } from '../../core/mission';
import { sample, shuffle } from '../../core/random';
import type { LevelSpec } from '../levels';
import { scatter, type Polygon } from '../math/draw';
import { blocks, COLORS, figure, SHAPES, type Color, type Figure, type Shape } from './draw';
import { digits, figures, lopsided, shapeKey, turned } from './rules';

const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const one = <T>(list: readonly T[]): T => sample(list, 1)[0];
const COLOR_IDS = Object.keys(COLORS) as Color[];

const COLOR_NAMES: Record<Color, Text> = {
  red: t('merah', 'red'), blue: t('biru', 'blue'), yellow: t('kuning', 'yellow'), green: t('hijau', 'green'), purple: t('ungu', 'purple'),
};
const SHAPE_NAMES: Record<Shape, Text> = {
  circle: t('lingkaran', 'circle'), square: t('persegi', 'square'), triangle: t('segitiga', 'triangle'),
  star: t('bintang', 'star'), diamond: t('ketupat', 'diamond'),
};
const CORNERS: [Polygon, number][] = [['circle', 0], ['triangle', 3], ['square', 4], ['pentagon', 5], ['hexagon', 6]];

type Sort = { prompt: Text; bins: Bin[]; make: (bin: Bin, index: number) => Partial<Piece> };

function byColour(spec: LevelSpec): Sort {
  const colors = sample(COLOR_IDS, spec.bins);
  return {
    prompt: t('Rapikan mainan: kumpulkan yang warnanya sama!', 'Tidy the toys: put the same colours together!'),
    bins: colors.map((color) => ({ id: color, label: COLOR_NAMES[color], picture: figure({ shape: 'circle', color, size: 0.7 }) })),
    make: (bin) => ({ picture: figure({ shape: one(SHAPES), color: bin.id as Color, size: 0.6 + Math.random() * 0.4 }) }),
  };
}

function byShape(spec: LevelSpec): Sort {
  const shapes = sample(SHAPES, spec.bins);
  return {
    prompt: t('Warnanya menipu! Kumpulkan yang bentuknya sama.', 'The colours are a trick! Put the same shapes together.'),
    bins: shapes.map((shape) => ({ id: shape, label: SHAPE_NAMES[shape] })),
    make: (bin) => ({ picture: figure({ shape: bin.id as Shape, color: one(COLOR_IDS), size: 0.6 + Math.random() * 0.4 }) }),
  };
}

/** Bins that ask for a colour and a shape together, shown or only named. */
function byBoth(spec: LevelSpec, named: boolean): Sort {
  // Some bins share a colour and some a shape, so one of the two is never enough.
  const [a, b] = figures(2);
  const kinds: Figure[] = [a, { shape: b.shape, color: a.color }, { shape: a.shape, color: b.color }, b].slice(0, spec.bins);
  const id = (f: Figure) => `${f.shape}-${f.color}`;
  return {
    prompt: named ? t('Baca labelnya: warna dan bentuk harus cocok!', 'Read the labels: colour and shape must both match!')
      : t('Cari yang sama persis: warna dan bentuknya!', 'Find the exact match: colour and shape!'),
    bins: kinds.map((f) => (named
      ? { id: id(f), label: t(`${SHAPE_NAMES[f.shape].id} ${COLOR_NAMES[f.color].id}`, `${COLOR_NAMES[f.color].en} ${SHAPE_NAMES[f.shape].en}`) }
      : { id: id(f), picture: figure({ ...f, size: 0.8 }) })),
    make: (_, i) => ({ picture: figure({ ...kinds[i], size: 0.5 + Math.random() * 0.5 }) }),
  };
}

function byCorners(spec: LevelSpec): Sort {
  const kinds = sample(CORNERS, spec.bins);
  return {
    prompt: t('Hitung sudutnya, lalu masukkan ke kotaknya!', 'Count the corners, then drop each in its box!'),
    bins: kinds.map(([, n]) => ({ id: String(n), label: t(`${n} sudut`, `${n} corners`) })),
    // The colour of a drawn shape goes by its place in a row, so a few are drawn and one is kept.
    make: (_, i) => ({ picture: scatter([kinds[i][0]]), text: `${kinds[i][0]}-${pick(0, 9)}` }),
  };
}

function byDigits(spec: LevelSpec): Sort {
  const sums = sample([5, 6, 7, 8, 9, 10, 11, 12], spec.bins);
  return {
    prompt: t('Jumlahkan angka-angkanya, lalu pilah!', 'Add up the digits of each number, then sort!'),
    bins: sums.map((s) => ({ id: String(s), label: t(`Jumlah ${s}`, `Adds to ${s}`) })),
    make: (bin) => {
      const fits = Array.from({ length: 290 }, (_, i) => i + 10).filter((n) => digits(n) === Number(bin.id));
      return { text: String(one(fits)) };
    },
  };
}

/** Turned copies go with their shape; mirror images belong in another box. */
function byTurn(spec: LevelSpec): Sort {
  const color = one(COLOR_IDS);
  const first = lopsided(5);
  let second = lopsided(5);
  const views = (cells: typeof first) => [0, 1, 2, 3].flatMap((q) => [shapeKey(turned(cells, q)), shapeKey(turned(cells, q, true))]);
  while (views(first).includes(shapeKey(second))) second = lopsided(5);
  const kinds = [first, turned(first, 0, true), second, turned(second, 0, true)].slice(0, spec.bins);
  return {
    prompt: t('Putar di kepalamu! Bayangan cermin masuk kotak lain.', 'Turn them in your head! Mirror images go in another box.'),
    bins: kinds.map((cells, i) => ({ id: `k${i}`, picture: blocks(cells, color) })),
    make: (_, i) => ({ picture: blocks(turned(kinds[i], pick(1, 3)), color) }),
  };
}

export function sorting(spec: LevelSpec): Mission[] {
  const rules: Record<LevelSpec['band'], ((spec: LevelSpec) => Sort)[]> = {
    '4-5': [byColour, byShape, (s) => byBoth(s, false)],
    '6-7': [byShape, byCorners, (s) => byBoth(s, true)],
    '8-10': [(s) => byBoth(s, true), byDigits, byTurn],
  };
  return Array.from({ length: spec.count }, (): Mission => {
    const { prompt, bins, make } = rules[spec.band][spec.tier - 1](spec);
    const pieces: Piece[] = [];
    const seen = new Set<string>();
    for (let tries = 0; pieces.length < Math.max(spec.choices, bins.length) && tries < 400; tries++) {
      const index = pieces.length < bins.length ? pieces.length : pick(0, bins.length - 1);
      const made = make(bins[index], index);
      const mark = made.text ?? made.picture!.src;
      if (seen.has(mark)) continue;
      seen.add(mark);
      // A piece with a picture shows only that; its text was there to tell copies apart.
      pieces.push({ id: `p${pieces.length}`, home: bins[index].id, ...made, ...(made.picture ? { text: undefined } : {}) });
    }
    return {
      item: `lg-sort-${spec.tier}`, prompt, bins, pieces: shuffle(pieces),
      praise: t('Rapi sekali!', 'Neatly sorted!'), reveal: t('Coba lagi ya', 'Have another go'),
    };
  });
}
