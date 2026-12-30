import { t, type Text } from '../../core/i18n';
import type { Choice, Pair, Pic, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { answerOf, COUNT_TO, makeNumbers, makeSums, written, wrongNumbers, type Sum } from './sums';

const files = import.meta.glob(
  '/node_modules/openmoji/color/svg/{1F34E,1F34C,1F353,2B50,1F388,1F41F,1F697,1F33C,1F36A,26BD}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

const THINGS: { name: Text; picture: Pic }[] = [
  ['1F34E', 'apel', 'apples'], ['1F34C', 'pisang', 'bananas'], ['1F353', 'stroberi', 'strawberries'],
  ['2B50', 'bintang', 'stars'], ['1F388', 'balon', 'balloons'], ['1F41F', 'ikan', 'fish'], ['1F697', 'mobil', 'cars'],
  ['1F33C', 'bunga', 'flowers'], ['1F36A', 'kue', 'cookies'], ['26BD', 'bola', 'balls'],
].map(([code, id, en]) => ({ name: t(id, en), picture: { src: files[`/node_modules/openmoji/color/svg/${code}.svg`], w: 360, h: 360 } }));

/** Pictures are only drawn while there are few enough to count. */
const DRAWN = 12;

const NUMBERS = 20;
/** The passport collects the numbers 1 to 20; larger sums mark their smaller part. */
const itemFor = (n: number) => `num-${Math.min(NUMBERS, Math.max(1, n))}`;

const number = (n: number): Choice => ({ id: String(n), name: t(String(n), String(n)), big: true });
const said = (n: number): Text => t(String(n), String(n));

function choices(right: number, spec: LevelSpec, max: number): Choice[] {
  return shuffle([right, ...wrongNumbers(right, spec.choices - 1, spec.lookalikes, max)]).map(number);
}

const asked = (n: number, spec: LevelSpec, max: number) => ({
  answer: String(n), choices: choices(n, spec, max), praise: said(n), reveal: t(`Jawabannya ${n}`, `The answer is ${n}`),
});

/** Count the pictures and tap the number. */
function counting(spec: LevelSpec): Question[] {
  const max = COUNT_TO[spec.band][spec.tier - 1];
  return makeNumbers(max, spec.count).map((n) => {
    const thing = sample(THINGS, 1)[0];
    return {
      ...asked(n, spec, max), item: itemFor(n), board: { groups: [n], picture: thing.picture },
      prompt: t(`Ada berapa ${thing.name.id}?`, `How many ${thing.name.en}?`),
    };
  });
}

/** The sum as a child would hear it. */
const spoken = ({ a, b, op }: Sum): Text => {
  const word = { '+': t('tambah', 'plus'), '−': t('kurang', 'minus'), '×': t('kali', 'times') }[op];
  return t(`${a} ${word.id} ${b}`, `${a} ${word.en} ${b}`);
};

/** What is drawn above the answers: pictures while they can be counted, and the sum. */
function boardFor(sum: Sum): Question['board'] {
  const { a, b, op } = sum;
  const picture = sample(THINGS, 1)[0].picture;
  if (op === '+' && a + b <= DRAWN) return { groups: [a, b], picture, text: written(sum) };
  if (op === '−' && a <= DRAWN) return { groups: [a], crossed: b, picture, text: written(sum) };
  return { text: written(sum) };
}

const sumQuestions = (spec: LevelSpec): Question[] =>
  makeSums(spec.band, spec.tier, spec.count).map((sum) => ({
    ...asked(answerOf(sum), spec, 20), item: itemFor(Math.min(sum.a, sum.b)), board: boardFor(sum),
    prompt: t(`Berapa ${spoken(sum).id}?`, `What is ${spoken(sum).en}?`),
  }));

/** Catching and flying: the youngest listen for a number, older ones work out a sum first. */
function hunting(spec: LevelSpec, verb: Text): Question[] {
  if (spec.band === '4-5') {
    const max = COUNT_TO[spec.band][spec.tier - 1];
    return makeNumbers(max, spec.count).map((n) => ({
      ...asked(n, spec, max), item: itemFor(n), prompt: t(`${verb.id} angka ${n}!`, `${verb.en} number ${n}!`),
    }));
  }
  return makeSums(spec.band, spec.tier, spec.count).map((sum) => ({
    ...asked(answerOf(sum), spec, 20), item: itemFor(Math.min(sum.a, sum.b)),
    prompt: t(`${verb.id} hasil ${written(sum)}`, `${verb.en} ${written(sum)}`),
  }));
}

/** Early on a number pairs with that many dots; older players later pair a sum with its answer. */
function pairs(spec: LevelSpec): Pair[] {
  if (spec.band !== '4-5' && spec.level >= 3) {
    return makeSums(spec.band, spec.tier, spec.count).map((sum) => {
      const n = answerOf(sum);
      return { id: itemFor(Math.min(sum.a, sum.b)), key: written(sum), name: said(n), faces: [{ text: written(sum) }, { text: String(n) }] };
    });
  }
  // Dots can be told apart only up to about twelve.
  const max = Math.max(spec.count, Math.min(DRAWN, COUNT_TO[spec.band][spec.tier - 1]));
  return makeNumbers(max, spec.count).map((n) => ({ id: itemFor(n), name: said(n), faces: [{ text: String(n) }, { dots: n }] }));
}

const GAMES: Game[] = [
  {
    id: 'math-count', mechanic: 'quiz', questions: counting, from: '4-5', color: '#ffc93c',
    title: t('Hitung Benda', 'Count Them'), blurb: t('Ada berapa?', 'How many?'),
    art: art('<g fill="#e4475b"><circle cx="30" cy="50" r="17"/><circle cx="62" cy="50" r="17"/><circle cx="94" cy="50" r="17"/></g><path d="M30 33v-10m32 10V23m32 10V23" fill="none"/>'),
  },
  {
    id: 'math-sum', mechanic: 'quiz', questions: sumQuestions, from: '4-5', color: '#c5b6f5',
    title: t('Tambah & Kurang', 'Add and Take Away'), blurb: t('Hitung jawabannya', 'Work it out'),
    art: art('<rect x="12" y="18" width="42" height="54" rx="9" fill="#fff"/><path d="M33 33v24M21 45h24" fill="none"/><rect x="66" y="18" width="42" height="54" rx="9" fill="#ffc93c"/><path d="M75 45h24" fill="none"/>'),
  },
  {
    id: 'math-memory', mechanic: 'memory', pairs, from: '4-5', color: '#8fd3f4',
    title: t('Kartu Angka', 'Number Cards'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><g fill="#17324d"><circle cx="76" cy="34" r="4"/><circle cx="90" cy="46" r="4"/><circle cx="78" cy="58" r="4"/></g>'),
  },
  {
    id: 'math-catch', mechanic: 'catch', questions: (spec) => hunting(spec, t('Tangkap', 'Catch')), from: '4-5', color: '#ffd9a8',
    title: t('Tangkap Angka', 'Catch the Number'), blurb: t('Tangkap jawabannya', 'Catch the answer'),
    art: art('<circle cx="60" cy="24" r="17" fill="#fff"/><path d="M56 18l6-4v20" fill="none"/><path fill="#ffc93c" d="M24 52h72L84 82H36z"/>'),
  },
  {
    id: 'math-fly', mechanic: 'fly', questions: (spec) => hunting(spec, t('Terbang ke', 'Fly to')), from: '4-5', color: '#b5e3f0',
    title: t('Roket Angka', 'Number Rocket'), blurb: t('Terbang ke jawabannya', 'Fly to the answer'),
    art: art('<path fill="#fff" d="M60 8c18 14 20 36 14 54H46C40 44 42 22 60 8z"/><circle cx="60" cy="34" r="8" fill="#8fd3f4"/><path fill="#e4475b" d="m46 48-14 22h16zm28 0 14 22H72z"/><path fill="#f4811f" d="m50 66 10 18 10-18z"/>'),
  },
];

export const MATH_WORLD: World = {
  id: 'math', title: t('Dunia Angka', 'Number World'), color: '#c5b6f5',
  art: art('<g fill="#fff"><rect x="10" y="30" width="30" height="42" rx="7"/><rect x="45" y="14" width="30" height="42" rx="7" fill="#ffc93c"/><rect x="80" y="30" width="30" height="42" rx="7"/></g><path d="m21 45 5-4v20m27-30q14-6 12 4l-11 16h13m23-10q12-6 11 3t-9 7q11 0 10 8t-12 5" fill="none"/>'),
  games: GAMES,
  groups: { 1: t('1 sampai 10', '1 to 10'), 2: t('11 sampai 20', '11 to 20') },
  items: Array.from({ length: NUMBERS }, (_, i) => i + 1).map((n) => ({
    id: `num-${n}`, group: n <= 10 ? '1' : '2', name: t(`Angka ${n}`, `Number ${n}`), glyph: String(n),
    about: t(`Ini angka ${n}.`, `This is number ${n}.`),
    fact: n % 2 ? t(`${n} adalah bilangan ganjil.`, `${n} is an odd number.`) : t(`${n} adalah bilangan genap.`, `${n} is an even number.`),
  })),
};
