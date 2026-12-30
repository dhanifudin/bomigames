/**
 * Puzzles told as small missions. They train what olympiads ask of young
 * children (patterns, grouping, comparing, turning shapes, ordering from
 * clues) without ever looking like schoolwork.
 */
import { t, type Text } from '../../core/i18n';
import type { Choice, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import { wrongNumbers } from '../math/sums';
import type { Game, Item, World } from '../types';
import {
  blocks, clueCard, cluster, COLORS, figure, flag, gridPic, holed, numberPic, row, scales, SHAPES,
  type Cell, type Clue, type Color, type Figure, type Scale,
} from './draw';
import { sorting } from './hands';
import { mazes } from './maze';
import {
  figures, key, lineClues, lopsided, numberPattern, oddOne, PIECES, shapeKey, shapePattern, squarePuzzle, turned, type Tier,
} from './rules';

const each = <T>(count: number, make: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => make(i));

const choice = (id: string, picture: Choice['picture']): Choice => ({ id, name: t('', ''), picture });
const number = (n: number): Choice => ({ id: String(n), name: t(String(n), String(n)), big: true });

const RIGHT = t('Hebat, misi berhasil!', 'Great, mission done!');
const said = (prompt: Text, reveal: Text = t('Lihat jawabannya', 'Look at the answer')) => ({ prompt, praise: RIGHT, reveal });

type Skill = 'next' | 'odd' | 'balance' | 'mirror' | 'line' | 'sort' | 'maze' | 'square' | 'fit';
const badge = (skill: Skill, spec: LevelSpec) => `lg-${skill}-${spec.tier}`;

/** A bridge of stones with one missing: which comes next? */
function next(spec: LevelSpec): Question[] {
  const prompt = t('Bantu kelinci menyeberang. Batu apa berikutnya?', 'Help the rabbit across. Which stone comes next?');
  return each(spec.count, () => {
    const item = badge('next', spec);
    if (spec.band === '4-5') {
      const { cells, next: right, others } = shapePattern(spec.tier);
      const wrong = others.filter((f) => key(f) !== key(right)).slice(0, spec.choices - 1);
      return {
        item, answer: key(right), board: { image: row(cells) }, ...said(prompt),
        choices: shuffle([right, ...wrong]).map((f) => choice(key(f), figure(f))),
      };
    }
    const { cells, next: right } = numberPattern(spec.band, spec.tier);
    return {
      item, answer: String(right), board: { image: row(cells) },
      ...said(prompt, t(`Jawabannya ${right}`, `The answer is ${right}`)),
      choices: shuffle([right, ...wrongNumbers(right, spec.choices - 1, spec.lookalikes, right + 10)]).map(number),
    };
  });
}

const WHY = {
  color: t('Warnanya lain', 'It is a different colour'),
  shape: t('Bentuknya lain', 'It is a different shape'),
  count: t('Jumlahnya lain', 'It has a different number'),
  even: t('Yang lain semuanya genap', 'All the others are even'),
  times: t('Yang lain ada di perkalian yang sama', 'The others are in the same times table'),
  digits: t('Jumlah angka yang lain sama', 'The digits of the others add up to the same'),
};

function odd(spec: LevelSpec): Question[] {
  return each(spec.count, () => {
    const { things, answer, why, with: extra } = oddOne(spec.band, spec.tier, spec.choices);
    const colors = Object.keys(COLORS) as Color[];
    const choices = things.map((thing, i): Choice => {
      if (typeof thing !== 'number') return choice(`${i}`, figure(thing));
      if (why === 'count') return choice(`${i}`, cluster({ shape: SHAPES[extra!], color: colors[extra! % colors.length] }, thing));
      return choice(`${i}`, numberPic(thing));
    });
    const reason = why === 'times' ? t(`Yang lain kelipatan ${extra}`, `The others are multiples of ${extra}`) : WHY[why];
    return {
      item: badge('odd', spec), answer: `${answer}`, choices,
      ...said(t('Ada penyusup! Mana yang tidak cocok?', 'An intruder! Which one does not belong?'), reason),
    };
  });
}

/** A scale with the heavier things on a side picked by chance. */
function weighed(heavy: Figure[], light: Figure[]): Scale {
  return Math.random() < 0.5 ? { left: heavy, right: light, tilt: -1 } : { left: light, right: heavy, tilt: 1 };
}

/** Shapes from heaviest to lightest, shown two at a time: which is at one end? */
function heaviest(spec: LevelSpec, links: number): Question {
  const all = figures(5);
  const chain = all.slice(0, links + 1);
  const lightest = links === 1 ? spec.tier === 2 : Math.random() < 0.5;
  const right = lightest ? chain[links] : chain[0];
  const others = [...chain.filter((f) => f !== right), ...all.slice(links + 1)];
  // With a single scale the answer must be one of the two on it.
  const wrong = others.slice(0, Math.max(1, spec.choices - 1));
  return {
    item: badge('balance', spec), answer: key(right),
    board: { image: scales(shuffle(chain.slice(1).map((f, i) => weighed([chain[i]], [f])))) },
    choices: shuffle([right, ...wrong]).map((f) => choice(key(f), figure(f))),
    ...said(lightest
      ? t('Di pasar buah ajaib: mana yang paling ringan?', 'At the magic market: which is the lightest?')
      : t('Di pasar buah ajaib: mana yang paling berat?', 'At the magic market: which is the heaviest?')),
  };
}

/** Level scales: how many of the small shape weigh as much as one of the big one? */
function worth(spec: LevelSpec): Question {
  const [a, b, c] = figures(3);
  const times = (f: Figure, n: number) => each(n, () => f);
  const level = (left: Figure[], right: Figure[]): Scale => ({ left, right, tilt: 0 });
  const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
  let list: Scale[];
  let value: number;
  let small = b;
  if (spec.tier === 1) {
    const ratio = pick(2, 3);
    value = ratio;
    list = [level(times(a, 2), times(b, 2 * ratio))];
  } else if (spec.tier === 2) {
    const [r, s] = [pick(2, 3), pick(2, 3)];
    value = r * s;
    small = c;
    list = [level([a], times(b, r)), level([b], times(c, s))];
  } else {
    const inside = pick(2, 3);
    value = pick(2, 5);
    small = c;
    list = [level([a, b], times(c, value + inside)), level([b], times(c, inside))];
  }
  return {
    item: badge('balance', spec), answer: String(value),
    board: { image: scales(list, { big: a, small }) },
    choices: shuffle([value, ...wrongNumbers(value, spec.choices - 1, spec.lookalikes, 12)]).map(number),
    ...said(
      t('Timbangannya seimbang. Berapa yang harus mengisi tanda tanya?', 'The scales are level. What number goes where the question mark is?'),
      t(`Jawabannya ${value}`, `The answer is ${value}`),
    ),
  };
}

const balance = (spec: LevelSpec): Question[] =>
  each(spec.count, () => {
    if (spec.band === '8-10') return worth(spec);
    if (spec.band === '6-7') return heaviest(spec, spec.tier === 3 ? 3 : 2);
    return heaviest(spec, spec.tier === 3 ? 2 : 1);
  });

/** Find the key that fits the lock: the same, the mirror image or a turned copy. */
function mirror(spec: LevelSpec): Question[] {
  const prompt = {
    '4-5': t('Buka peti harta: mana kunci yang sama?', 'Open the treasure chest: which key is the same?'),
    '6-7': t('Di dalam cermin ajaib, bentuk ini jadi yang mana?', 'In the magic mirror, which does this shape become?'),
    '8-10': t('Kuncinya terputar. Mana yang pas?', 'The key has been turned. Which one fits?'),
  }[spec.band];
  return each(spec.count, () => {
    const target = lopsided(spec.tier === 1 ? 4 : spec.tier === 2 ? 5 : 6);
    const color = sample(Object.keys(COLORS) as Color[], 1)[0];
    let right: Cell[];
    let wrong: Cell[][];
    if (spec.band === '4-5') {
      right = target;
      // Plainly other shapes at first; later its own mirror image too.
      wrong = [...(spec.tier === 3 ? [turned(target, 0, true)] : []), ...each(8, () => lopsided(target.length))];
    } else if (spec.band === '6-7') {
      right = turned(target, 0, true);
      wrong = [target, turned(target, 2), turned(target, 1), ...each(8, () => lopsided(target.length))];
    } else {
      right = turned(target, 1 + Math.floor(Math.random() * 3));
      wrong = shuffle([0, 1, 2, 3].map((q) => turned(target, q, true))).concat(each(8, () => lopsided(target.length)));
    }
    const seen = new Set([shapeKey(right)]);
    const picked = wrong.filter((w) => !seen.has(shapeKey(w)) && seen.add(shapeKey(w))).slice(0, spec.choices - 1);
    return {
      item: badge('mirror', spec), answer: shapeKey(right), board: { image: blocks(target, color) }, ...said(prompt),
      choices: shuffle([right, ...picked]).map((c) => choice(shapeKey(c), blocks(c, color))),
    };
  });
}

/** Stand them in line: by size for the youngest, from picture clues after that. */
function line(spec: LevelSpec): Question[] {
  return each(spec.count, () => {
    const item = badge('line', spec);
    const back = spec.reverse;
    let things: Figure[];
    let image;
    let prompt: Text;
    let clues: Clue[] = [];
    if (spec.band === '4-5') {
      const [f] = figures(1);
      things = each(spec.choices, (i) => ({ ...f, size: 0.35 + (0.75 * i) / (spec.choices - 1) }));
      if (back) things.reverse();
      prompt = back ? t('Antre naik kereta: yang paling besar dulu!', 'Line up for the train: biggest first!')
        : t('Antre naik kereta: yang paling kecil dulu!', 'Line up for the train: smallest first!');
    } else {
      things = figures(spec.choices);
      const order = shuffle(things.map((_, i) => i));
      things = order.map((i) => things[i]);
      // The clues count places from the flag; late on, the line is filled from its far end.
      clues = lineClues(order, spec.band === '8-10');
      image = clueCard(clues, order.reduce<Figure[]>((all, i, n) => { all[i] = things[n]; return all; }, []));
      if (back) things = [...things].reverse();
      prompt = back ? t('Ikuti petunjuk, lalu isi dari belakang antrean!', 'Follow the clues, then fill in from the back!')
        : t('Ikuti petunjuk. Siapa berdiri paling depan?', 'Follow the clues. Who stands at the front?');
    }
    // The signs are explained aloud where the harder ones appear.
    if (clues.some((c) => c.kind === 'just')) {
      prompt = t(`${prompt.id} Kuning artinya bersebelahan.`, `${prompt.en} Yellow means side by side.`);
    }
    const pieces = things.map(key);
    return {
      item, answer: pieces.join(''), pieces, board: { picture: flag(), image },
      choices: shuffle(things).map((f) => choice(key(f), figure(f))), ...said(prompt),
    };
  });
}

/** A number square with one square to work out. */
function squares(spec: LevelSpec): Question[] {
  // The youngest start on three by three; quarters come in with four by four.
  const n = spec.band === '4-5' && spec.tier < 3 ? 3 : 4;
  const blanks = Math.min(n * n - n, (n === 3 ? 1 : 2) + spec.level + (spec.band === '8-10' ? 2 : 0));
  return Array.from({ length: spec.count }, (): Question => {
    const { cells, ask, answer } = squarePuzzle(n, n === 4, blanks);
    const others = sample(Array.from({ length: n }, (_, i) => i + 1).filter((v) => v !== answer), spec.choices - 1);
    return {
      item: badge('square', spec), answer: String(answer), choices: shuffle([answer, ...others]).map(number),
      board: { image: gridPic(cells, n, ask, n === 4) },
      ...said(n === 4
        ? t('Tiap baris, kolom, dan kotak besar berisi 1 sampai 4. Angka apa di kotak kuning?', 'Each row, column and big box holds 1 to 4. What goes in the yellow square?')
        : t('Tiap baris dan kolom berisi 1, 2, 3. Angka apa di kotak kuning?', 'Each row and column holds 1, 2 and 3. What goes in the yellow square?'),
      t(`Jawabannya ${answer}`, `The answer is ${answer}`)),
    };
  });
}

/** A board with a hole, and the one piece that fills it. */
function fitting(spec: LevelSpec): Question[] {
  const size = spec.band === '4-5' ? 4 : 5;
  const colors = Object.keys(COLORS) as Color[];
  return Array.from({ length: spec.count }, (): Question => {
    const [right, ...rest] = shuffle(PIECES[size].map((_, i) => i));
    // The hole may lie any way round; from the second tier the pieces offered are turned too.
    const hole = turned(PIECES[size][right], Math.floor(Math.random() * 4), Math.random() < 0.5);
    const [w, h] = [Math.max(...hole.map(([x]) => x)) + 1, Math.max(...hole.map(([, y]) => y)) + 1];
    const [width, height] = [Math.max(w + 1, size - 1), Math.max(h + 1, 3)];
    const [dx, dy] = [Math.floor(Math.random() * (width - w + 1)), Math.floor(Math.random() * (height - h + 1))];
    const color = sample(colors, 1)[0];
    const shown = (i: number): Cell[] => (spec.tier === 1 && i === right ? hole
      : turned(PIECES[size][i], Math.floor(Math.random() * 4), spec.tier === 3 && Math.random() < 0.5));
    return {
      item: badge('fit', spec), answer: String(right),
      choices: shuffle([right, ...rest.slice(0, spec.choices - 1)]).map((i) => choice(String(i), blocks(shown(i), color))),
      board: { image: holed(width, height, hole.map(([x, y]): Cell => [x + dx, y + dy]), color) },
      ...said(spec.tier === 1
        ? t('Potongan mana yang pas menutup lubang?', 'Which piece fills the hole?')
        : t('Potongan boleh diputar. Mana yang pas menutup lubang?', 'Pieces may be turned. Which one fills the hole?')),
    };
  });
}

const GAMES: Game[] = [
  {
    id: 'logic-maze', mechanic: 'maze', mazes: (spec) => mazes(spec, badge('maze', spec)), from: '4-5', color: '#bfe8c9',
    covers: (item) => item.startsWith('lg-maze-'),
    title: t('Labirin Aturan', 'Rule Maze'), blurb: t('Seberangi dengan aturannya', 'Cross it by the rule'),
    art: art('<g fill="#fff"><rect x="12" y="10" width="24" height="22" rx="5"/><rect x="48" y="10" width="24" height="22" rx="5"/><rect x="48" y="34" width="24" height="22" rx="5"/><rect x="48" y="58" width="24" height="22" rx="5"/><rect x="84" y="58" width="24" height="22" rx="5" fill="#ffc93c"/></g><path d="M24 21h36v48h36" fill="none" stroke="#1f9d63"/>'),
  },
  {
    id: 'logic-square', mechanic: 'quiz', kind: 'think', questions: squares, from: '4-5', color: '#b7e3f4',
    covers: (item) => item.startsWith('lg-square-'),
    title: t('Kotak Angka', 'Number Square'), blurb: t('Tak boleh ada yang kembar', 'No twins in a row'),
    art: art('<rect x="24" y="8" width="72" height="72" rx="6" fill="#fff"/><path d="M60 8v72M24 44h72" fill="none"/><rect x="60" y="44" width="36" height="36" fill="#ffc93c"/>'),
  },
  {
    id: 'logic-fit', mechanic: 'quiz', kind: 'think', questions: fitting, from: '4-5', color: '#f7b7c3',
    covers: (item) => item.startsWith('lg-fit-'),
    title: t('Potongan Pas', 'Perfect Fit'), blurb: t('Tutup lubangnya', 'Fill the hole'),
    art: art('<path fill="#1667b7" d="M14 14h92v62H14z"/><path fill="#fff" d="M40 30h40v16H60v16H40z"/>'),
  },
  {
    id: 'logic-sort', mechanic: 'drag', missions: sorting, from: '4-5', color: '#c5b6f5',
    covers: (item) => item.startsWith('lg-sort-'),
    title: t('Rapikan Mainan', 'Tidy the Toys'), blurb: t('Seret sesuai aturannya', 'Drag by the rule'),
    art: art('<g fill="#fff"><rect x="8" y="46" width="48" height="36" rx="8"/><rect x="64" y="46" width="48" height="36" rx="8"/></g><circle cx="32" cy="64" r="10" fill="#e4475b"/><path fill="#1667b7" d="m88 54 11 20H77z"/><circle cx="50" cy="22" r="10" fill="#e4475b"/><path d="M50 34q-6 6-14 10" fill="none"/>'),
  },
  {
    id: 'logic-next', mechanic: 'quiz', questions: next, from: '4-5', color: '#ffc93c',
    covers: (item) => item.startsWith('lg-next-'),
    title: t('Jembatan Batu', 'Stepping Stones'), blurb: t('Apa berikutnya?', 'What comes next?'),
    art: art('<g fill="#fff"><circle cx="20" cy="50" r="13" fill="#e4475b"/><rect x="39" y="37" width="26" height="26" rx="4" fill="#8fd3f4"/><circle cx="86" cy="50" r="13" fill="#e4475b"/></g><path d="M105 62h10" fill="none"/>'),
  },
  {
    id: 'logic-odd', mechanic: 'quiz', kind: 'odd', questions: odd, from: '4-5', color: '#f7b7c3',
    covers: (item) => item.startsWith('lg-odd-'),
    title: t('Cari Penyusup', 'Find the Intruder'), blurb: t('Mana yang berbeda?', 'Which is different?'),
    art: art('<g fill="#8fd3f4"><circle cx="30" cy="30" r="14"/><circle cx="72" cy="30" r="14"/><circle cx="30" cy="66" r="14"/></g><path fill="#f4811f" d="m72 50 16 30H56z"/>'),
  },
  {
    id: 'logic-balance', mechanic: 'quiz', questions: balance, from: '4-5', color: '#a8dc8f',
    covers: (item) => item.startsWith('lg-balance-'),
    title: t('Pasar Timbangan', 'Scale Market'), blurb: t('Mana lebih berat?', 'Which weighs more?'),
    art: art('<path d="M22 30l76 16" fill="none"/><path fill="#c3cfdb" d="m60 38 14 40H46z"/><circle cx="22" cy="18" r="11" fill="#e4475b"/><rect x="88" y="26" width="20" height="20" fill="#ffc93c"/>'),
  },
  {
    id: 'logic-mirror', mechanic: 'quiz', questions: mirror, from: '4-5', color: '#8fd3f4',
    covers: (item) => item.startsWith('lg-mirror-'),
    title: t('Kunci Harta', 'Treasure Keys'), blurb: t('Cari bentuk yang pas', 'Find the shape that fits'),
    art: art('<path fill="#ffc93c" d="M18 22h20v24h18v20H18z"/><path fill="#fff" d="M102 22H82v24H64v20h38z"/><path d="M60 10v72" stroke-dasharray="8 8" fill="none"/>'),
  },
  {
    id: 'logic-line', mechanic: 'arrange', kind: 'line', questions: line, from: '4-5', color: '#ffd9a8',
    covers: (item) => item.startsWith('lg-line-'),
    title: t('Antre Kereta', 'Train Queue'), blurb: t('Susun antreannya', 'Put them in line'),
    art: art('<circle cx="24" cy="56" r="9" fill="#e4475b"/><circle cx="52" cy="50" r="15" fill="#ffc93c"/><circle cx="92" cy="44" r="21" fill="#22a05b"/><path d="M8 72h108" fill="none"/>'),
  },
];

const SKILLS: [Skill, string, string, Figure][] = [
  ['next', 'Pola', 'Patterns', { shape: 'circle', color: 'yellow' }],
  ['odd', 'Kelompok', 'Grouping', { shape: 'triangle', color: 'red' }],
  ['balance', 'Timbangan', 'Balancing', { shape: 'square', color: 'green' }],
  ['mirror', 'Bentuk', 'Shapes', { shape: 'diamond', color: 'blue' }],
  ['line', 'Urutan', 'Order', { shape: 'star', color: 'purple' }],
  ['sort', 'Memilah', 'Sorting', { shape: 'square', color: 'red' }],
  ['maze', 'Labirin', 'Mazes', { shape: 'diamond', color: 'green' }],
  ['square', 'Kotak angka', 'Number squares', { shape: 'square', color: 'blue' }],
  ['fit', 'Potongan pas', 'Fitting pieces', { shape: 'triangle', color: 'yellow' }],
];
const RANKS: [Tier, string, string, number][] = [[1, 'Pemula', 'Starter', 0.6], [2, 'Jagoan', 'Champion', 0.85], [3, 'Juara', 'Winner', 1.1]];

/** A badge for each skill at each rank. */
const BADGES: Item[] = SKILLS.flatMap(([skill, id, en, shape]) => RANKS.map(([tier, rank, rankEn, size]) => ({
  id: `lg-${skill}-${tier}`, group: skill, name: t(`${id}: ${rank}`, `${en}: ${rankEn}`), picture: figure({ ...shape, size }),
  about: t(`Lencana ${rank}`, `${rankEn} badge`), fact: t('Didapat dengan memecahkan teka-teki.', 'Earned by solving puzzles.'),
})));

export const LOGIC_WORLD: World = {
  id: 'logic', title: t('Dunia Teka-teki', 'Puzzle World'), color: '#ffd9a8',
  story: [
    t("Menara teka-teki punya banyak pintu terkunci. Kuncinya: berpikir!", "The puzzle tower has many locked doors. The key is thinking!"),
    t("Lantai pertama terbuka. Tangganya naik terus.", "The first floor is open. The stairs go on up."),
    t("Sudah tinggi sekali! Puncak menara terlihat.", "So high already! The top of the tower is in sight."),
    t("Kamu sampai di puncak menara. Juara teka-teki!", "You reached the top of the tower. Puzzle champion!"),
  ],
  art: art('<path fill="#fff" d="M30 26h20c-4-18 24-18 20 0h20v20c18-4 18 24 0 20v18H30V66c-18 4-18-24 0-20z"/>'),
  games: GAMES,
  groups: Object.fromEntries(SKILLS.map(([skill, id, en]) => [skill, t(id, en)])),
  items: BADGES,
};
