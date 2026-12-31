import { t, type Text } from '../../core/i18n';
import type { Glyph } from '../../core/mission';
import type { Choice, Pair, Pic, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { cluster } from '../logic/draw';
import { answerOf, COUNT_TO, makeNumbers, makeSums, wrongNumbers, type Sum } from './sums';
import { building, numberLines, sorting } from './hands';
import { lookTask, storyTask, type Task } from './tasks';
import { numberTrivia } from './trivia';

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

/** The sum as a child would hear it. */
const spoken = ({ a, b, op }: Sum): Text => {
  const word = { '+': t('tambah', 'plus'), '−': t('kurang', 'minus'), '×': t('kali', 'times') }[op];
  return t(`${a} ${word.id} ${b}`, `${a} ${word.en} ${b}`);
};

const question = ({ prompt, about, answer, choices, board }: Task): Question => ({
  item: itemFor(about), answer, choices, board, prompt,
  praise: t('Benar, misi selesai!', 'Right, mission complete!'), reveal: t(`Jawabannya ${answer}`, `The answer is ${answer}`),
});

/** Look and work it out: counting and comparing first, later clocks, floors and cakes. */
function looking(spec: LevelSpec): Question[] {
  const max = COUNT_TO[spec.band][spec.tier - 1];
  return Array.from({ length: spec.count }, () => {
    const thing = sample(THINGS, 1)[0];
    const counting = (): Task => {
      const n = 1 + Math.floor(Math.random() * max);
      return {
        prompt: t(`Ada berapa ${thing.name.id}?`, `How many ${thing.name.en}?`), about: n, check: String(n),
        answer: String(n), choices: choices(n, spec, max), board: { groups: [n], picture: thing.picture },
      };
    };
    return question(lookTask(spec, (n) => cluster({ shape: 'circle', color: 'red' }, n), counting));
  });
}

const told = (spec: LevelSpec): Question[] =>
  Array.from({ length: spec.count }, () => question(storyTask(spec, sample(THINGS, 1)[0].picture)));

const between = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));

/** A hunt's question: what to find, the number that answers it and the one it collects. */
function quarry(spec: LevelSpec): { text: string; answer: number; key: number } {
  const [a, b, c] = [between(2, 9), between(2, 9), between(2, 9)];
  if (spec.band === '6-7') {
    const [x, y] = [between(10, spec.tier === 1 ? 15 : 30), between(3, 15)];
    // A hidden number from the third level on.
    if (spec.tier > 1) return spec.deep ? { text: `${x} + ${y} − ${a}`, answer: x + y - a, key: a } : { text: `${x} + ▢ = ${x + y}`, answer: y, key: y };
    return { text: `${x} + ${y}`, answer: x + y, key: Math.min(x, y) };
  }
  if (spec.tier === 1) return Math.random() < 0.5 ? { text: `${a} × ${b}`, answer: a * b, key: a } : { text: `${a * b} ÷ ${a}`, answer: b, key: b };
  if (spec.tier === 2) return { text: `${a} × ${b} + ${c}`, answer: a * b + c, key: c };
  return Math.random() < 0.5 ? { text: `▢ × ${a} = ${a * b}`, answer: b, key: b } : { text: `${a * b} ÷ ${a} + ${c}`, answer: b + c, key: c };
}

/** Catching and flying: the youngest listen or add, older ones work something out first. */
function hunting(spec: LevelSpec, verb: Text): Question[] {
  if (spec.band === '4-5') {
    if (spec.tier === 1) {
      return makeNumbers(COUNT_TO[spec.band][0], spec.count).map((n) => ({
        ...asked(n, spec, 8), item: itemFor(n), prompt: t(`${verb.id} angka ${n}!`, `${verb.en} number ${n}!`),
      }));
    }
    return makeSums(spec.band, spec.tier, spec.count).map((sum) => ({
      ...asked(answerOf(sum), spec, 10), item: itemFor(Math.min(sum.a, sum.b)),
      prompt: t(`${verb.id} hasil ${spoken(sum).id}`, `${verb.en} ${spoken(sum).en}`),
    }));
  }
  return Array.from({ length: spec.count }, () => quarry(spec)).map(({ text, answer, key }) => ({
    ...asked(answer, spec, answer + 6), item: itemFor(key),
    prompt: t(`${verb.id}: ${text}`, `${verb.en}: ${text}`),
  }));
}

/** Numbers pair with dots at first; older children pair working with its answer. */
function pairs(spec: LevelSpec): Pair[] {
  if (spec.band !== '4-5') {
    const byAnswer = new Map<number, { text: string; answer: number; key: number }>();
    for (let tries = 0; byAnswer.size < spec.count && tries < 500; tries++) {
      const q = quarry({ ...spec, deep: false });
      byAnswer.set(q.answer, q);
    }
    return [...byAnswer.values()].map(({ text, answer, key }) =>
      ({ id: itemFor(key), key: text, name: said(answer), faces: [{ text }, { text: String(answer) }] }));
  }
  // Dots can be told apart only up to about twelve.
  const max = Math.max(spec.count, Math.min(DRAWN, COUNT_TO[spec.band][spec.tier - 1]));
  return makeNumbers(max, spec.count).map((n) => ({ id: itemFor(n), name: said(n), faces: [{ text: String(n) }, { dots: n }] }));
}

/** Numbers to write: the youngest trace what they hear, older children write the answer to a sum. */
function writing(spec: LevelSpec): Glyph[] {
  const done = (n: number) => t(`${n}! Tulisanmu bagus.`, `${n}! Nicely written.`);
  if (spec.band === '4-5') {
    const pool = [[1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]][spec.tier - 1];
    return sample(pool, spec.count).map((n) => ({
      item: itemFor(n), text: String(n), praise: done(n), prompt: t(`Tulis angka ${n}`, `Write the number ${n}`),
    }));
  }
  return makeSums(spec.band, spec.tier, spec.count).map((sum) => ({
    item: itemFor(Math.min(sum.a, sum.b)), text: String(answerOf(sum)), praise: done(answerOf(sum)),
    prompt: t(`Tulis hasil ${spoken(sum).id}`, `Write the answer to ${spoken(sum).en}`),
  }));
}

const GAMES: Game[] = [
  {
    id: 'math-run', mechanic: 'run', questions: (spec) => hunting(spec, t('Lompat ke', 'Jump for')), from: '4-5', color: '#c5e8b7',
    title: t('Lari Angka', 'Number Run'), blurb: t('Lompat ke jawabannya', 'Jump for the answer'),
    art: art('<path fill="#a8dc8f" d="M0 74h120v16H0z"/><circle cx="34" cy="56" r="16" fill="#ffc93c"/><circle cx="84" cy="24" r="17" fill="#fff"/><path d="M52 44q10-14 18-14M6 74h108" fill="none"/>'),
  },
  {
    id: 'math-join', mechanic: 'join', pairs, from: '4-5', color: '#b7e3f4',
    title: t('Sambung Garis', 'Join the Dots'), blurb: t('Tarik garis ke pasangannya', 'Draw a line to its partner'),
    art: art('<g fill="#fff"><rect x="10" y="12" width="30" height="26" rx="7"/><rect x="10" y="52" width="30" height="26" rx="7"/><rect x="80" y="12" width="30" height="26" rx="7" fill="#ffc93c"/><rect x="80" y="52" width="30" height="26" rx="7" fill="#ffc93c"/></g><path d="M40 25 80 65M40 65l40-40" fill="none"/>'),
  },
  {
    id: 'math-write', mechanic: 'trace', glyphs: writing, from: '4-5', color: '#ffd9a8',
    title: t('Tulis Angka', 'Write Numbers'), blurb: t('Tulis dengan jarimu', 'Write with your finger'),
    art: art('<rect x="14" y="14" width="64" height="64" rx="10" fill="#fff"/><path d="M34 34q14-12 22 0-2 10-22 30h26" fill="none"/><path fill="#ffc93c" d="m84 18 18 18-30 34-20 4 4-20z"/>'),
  },
  {
    id: 'math-build', mechanic: 'drag', from: '4-5', color: '#a8dc8f',
    missions: (spec) => building(spec, THINGS.map((thing) => thing.picture), itemFor),
    title: t('Pasar Pas', 'Exact Market'), blurb: t('Seret sampai jumlahnya pas', 'Drag until it adds up'),
    art: art('<path fill="#ffc93c" d="M18 40h84L92 82H28z"/><g fill="#e4475b"><circle cx="44" cy="30" r="12"/><circle cx="68" cy="26" r="12"/></g><path d="M60 8v10m24 4-8 8" fill="none"/>'),
  },
  {
    id: 'math-line', mechanic: 'drag', from: '4-5', color: '#b7e3f4', missions: (spec) => numberLines(spec, itemFor),
    title: t('Garis Bilangan', 'Number Line'), blurb: t('Isi angka yang hilang', 'Fill in the missing numbers'),
    art: art('<path d="M8 40h104M20 30v20M50 30v20M80 30v20M106 30v20" fill="none"/><circle cx="50" cy="66" r="12" fill="#ffc93c"/><circle cx="80" cy="66" r="12" fill="#fff"/>'),
  },
  {
    id: 'math-sort', mechanic: 'drag', from: '4-5', color: '#f7b7c3', missions: (spec) => sorting(spec, itemFor),
    title: t('Pilah Angka', 'Number Sort'), blurb: t('Seret ke tempatnya', 'Drag each to its place'),
    art: art('<g fill="#fff"><rect x="10" y="44" width="44" height="36" rx="8"/><rect x="66" y="44" width="44" height="36" rx="8" fill="#ffc93c"/></g><circle cx="32" cy="22" r="11" fill="#8fd3f4"/><rect x="78" y="12" width="20" height="20" fill="#e4475b"/><path d="M32 34v8m56-10v10" fill="none"/>'),
  },
  {
    id: 'math-count', mechanic: 'quiz', kind: 'think', questions: looking, from: '4-5', color: '#ffc93c',
    title: t('Mata Jeli', 'Sharp Eyes'), blurb: t('Lihat, lalu pikirkan', 'Look, then think'),
    art: art('<g fill="#e4475b"><circle cx="30" cy="50" r="17"/><circle cx="62" cy="50" r="17"/><circle cx="94" cy="50" r="17"/></g><path d="M30 33v-10m32 10V23m32 10V23" fill="none"/>'),
  },
  {
    id: 'math-sum', mechanic: 'quiz', kind: 'think', questions: told, from: '4-5', color: '#c5b6f5',
    title: t('Misi Cerita', 'Story Missions'), blurb: t('Dengarkan ceritanya', 'Listen to the story'),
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
  story: [
    t("Kota Angka berantakan! Jembatan dan tokonya perlu dihitung ulang.", "Number Town is in a muddle! Its bridges and shops need counting again."),
    t("Toko pertama buka lagi. Warga kota bersorak!", "The first shop is open again. The town cheers!"),
    t("Jembatan besar hampir jadi. Hitung terus!", "The big bridge is nearly built. Keep counting!"),
    t("Kota Angka rapi kembali. Kamu pahlawannya!", "Number Town is in order again. You are its hero!"),
  ],
  art: art('<g fill="#fff"><rect x="10" y="30" width="30" height="42" rx="7"/><rect x="45" y="14" width="30" height="42" rx="7" fill="#ffc93c"/><rect x="80" y="30" width="30" height="42" rx="7"/></g><path d="m21 45 5-4v20m27-30q14-6 12 4l-11 16h13m23-10q12-6 11 3t-9 7q11 0 10 8t-12 5" fill="none"/>'),
  games: GAMES,
  groups: { 1: t('1 sampai 10', '1 to 10'), 2: t('11 sampai 20', '11 to 20') },
  items: Array.from({ length: NUMBERS }, (_, i) => i + 1).map((n) => ({
    id: `num-${n}`, group: n <= 10 ? '1' : '2', name: t(`Angka ${n}`, `Number ${n}`), glyph: String(n),
    about: t(`Ini angka ${n}.`, `This is number ${n}.`),
    fact: n % 2 ? t(`${n} adalah bilangan ganjil.`, `${n} is an odd number.`) : t(`${n} adalah bilangan genap.`, `${n} is an even number.`),
    trivia: numberTrivia(n),
  })),
};
