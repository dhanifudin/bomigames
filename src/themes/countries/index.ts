import { t, type Text } from '../../core/i18n';
import type { Choice, Pair, Pic, Question } from '../../core/question';
import { sample } from '../../core/random';
import { looksAlike, makeQuestions } from '../../core/round';
import { CONTINENTS, COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { FLAG_SHAPES } from '../../games/painter/shapes';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { art } from '../art';

export const flagPic = (code: string): Pic => ({ src: flagUrl(code), w: 480, h: 360 });

const flagChoice = (c: Country): Choice => ({ id: c.code, name: c.name, picture: flagPic(c.code) });

const rounds = (spec: LevelSpec) => makeQuestions(COUNTRIES, spec.choices, {
  length: spec.count, avoidLookalikes: spec.lookalikes === 'avoid', preferLookalikes: spec.lookalikes === 'prefer',
});

const named = (c: Country): Text => t(`Yang benar: ${c.name.id}`, `This is ${c.name.en}`);

const flagsAsking = (spec: LevelSpec, prompt: (name: Text) => Text): Question[] =>
  rounds(spec).map(({ answer, choices }) => ({
    item: answer.code, answer: answer.code, choices: choices.map(flagChoice),
    prompt: prompt(answer.name), praise: answer.name, reveal: named(answer),
  }));

const flagQuestions = (spec: LevelSpec) =>
  flagsAsking(spec, (n) => t(`Mana bendera ${n.id}?`, `Where is the flag of ${n.en}?`));

const catchQuestions = (spec: LevelSpec) =>
  flagsAsking(spec, (n) => t(`Tangkap bendera ${n.id}!`, `Catch the flag of ${n.en}!`));

const capitalsAsking = (spec: LevelSpec, prompt: (name: Text) => Text): Question[] =>
  rounds(spec).map(({ answer, choices }) => ({
    item: answer.code, answer: answer.code, choices: choices.map((c) => ({ id: c.code, name: c.capital })),
    picture: flagPic(answer.code), prompt: prompt(answer.name), praise: answer.capital,
    reveal: t(`Ibu kota ${answer.name.id} adalah ${answer.capital.id}`, `The capital of ${answer.name.en} is ${answer.capital.en}`),
  }));

const capitalQuestions = (spec: LevelSpec) =>
  capitalsAsking(spec, (n) => t(`Apa ibu kota ${n.id}?`, `What is the capital of ${n.en}?`));

const rocketQuestions = (spec: LevelSpec) =>
  capitalsAsking(spec, (n) => t(`Terbang ke ibu kota ${n.id}!`, `Fly to the capital of ${n.en}!`));

const mapQuestions = (spec: LevelSpec): Question[] =>
  sample(COUNTRIES, spec.count).map((c) => ({
    item: c.code, answer: c.code, choices: [], picture: flagPic(c.code),
    prompt: t(`Ketuk ${c.name.id} di peta`, `Tap ${c.name.en} on the map`), praise: c.name, reveal: named(c),
  }));

function flagPairs(spec: LevelSpec): Pair[] {
  const picked: Country[] = [];
  for (const c of sample(COUNTRIES, COUNTRIES.length)) {
    if (picked.length === spec.count) break;
    if (!picked.some((other) => looksAlike(other.code, c.code))) picked.push(c);
  }
  return picked.map((c) => ({ id: c.code, name: c.name, picture: flagPic(c.code) }));
}

const GAMES: Game[] = [
  {
    id: 'flag-match', mechanic: 'quiz', questions: flagQuestions, from: '4-5', color: '#ffc93c',
    title: t('Tebak Bendera', 'Flag Match'), blurb: t('Ketuk bendera yang benar', 'Tap the right flag'),
    art: art('<path d="M24 10v72"/><path fill="#e4475b" d="M24 14h72v22H24z"/><path fill="#fff" d="M24 36h72v22H24z"/>'),
  },
  {
    id: 'flag-memory', mechanic: 'memory', pairs: flagPairs, from: '4-5', color: '#8fd3f4',
    title: t('Kartu Kembar', 'Flag Memory'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><circle cx="83" cy="44" r="12" fill="#e4475b"/>'),
  },
  {
    id: 'flag-painter', mechanic: 'painter', covers: (code) => code in FLAG_SHAPES, from: '4-5', color: '#ffa8b4',
    title: t('Warnai Bendera', 'Flag Painter'), blurb: t('Warnai dengan warna yang tepat', 'Use the right colors'),
    art: art('<path fill="#fff" d="M12 24h70v48H12z"/><path fill="#1667b7" d="M12 24h23v48H12z"/><path fill="#8fd3f4" d="m70 60 30-48 12 8-30 48z"/><path fill="#e4475b" d="M70 60c-12 2-8 16-20 20 14 8 34 0 32-12z"/>'),
  },
  {
    id: 'map-explorer', mechanic: 'quiz', kind: 'map', questions: mapQuestions, from: '4-5', color: '#a8dc8f',
    title: t('Jelajah Peta', 'Map Explorer'), blurb: t('Temukan negara di peta', 'Find countries on the map'),
    art: art('<path fill="#fff" d="m10 20 33-10 34 10 33-10v60L77 80 43 70 10 80z"/><path d="M43 10v60M77 20v60" fill="none"/><path fill="#e4475b" d="M60 58S46 42 46 33a14 14 0 0 1 28 0c0 9-14 25-14 25z"/><circle cx="60" cy="33" r="4" fill="#fff"/>'),
  },
  {
    id: 'capital-quiz', mechanic: 'quiz', kind: 'capital', questions: capitalQuestions, from: '6-7', color: '#c5b6f5',
    title: t('Kuis Ibu Kota', 'Capital Quiz'), blurb: t('Apa ibu kotanya?', 'Name the capital'),
    art: art('<path fill="#fff" d="M20 80V44h20V30l20-20 20 20v14h20v36z"/><path fill="#e4475b" d="M60 10v-6h16v10H60"/><path fill="#8fd3f4" d="M52 80V62h16v18z"/><path d="M14 80h92" fill="none"/>'),
  },
  {
    id: 'flag-catch', mechanic: 'catch', questions: catchQuestions, from: '4-5', color: '#ffd9a8',
    title: t('Tangkap Bendera', 'Flag Catch'), blurb: t('Tangkap yang benar', 'Catch the right one'),
    art: art('<path fill="#e4475b" d="M40 8h40v24H40z"/><path fill="#ffc93c" d="M24 52h72L84 82H36z"/><path d="M60 38v8m-18-6v6m36-6v6" fill="none"/>'),
  },
  {
    id: 'capital-rocket', mechanic: 'fly', kind: 'capital', questions: rocketQuestions, from: '6-7', color: '#b5e3f0',
    title: t('Roket Ibu Kota', 'Capital Rocket'), blurb: t('Terbang ke jawaban benar', 'Fly into the right answer'),
    art: art('<g transform="rotate(35 60 45)"><path fill="#e4475b" d="M44 50 30 70h16zM76 50l14 20H74z"/><path fill="#fff" d="M60 6c22 16 20 46 14 62H46C40 52 38 22 60 6z"/><circle cx="60" cy="34" r="9" fill="#8fd3f4"/><path fill="#ffc93c" d="M50 70h20L60 88z"/></g>'),
  },
];

export const COUNTRY_WORLD: World = {
  id: 'countries', title: t('Dunia Negara', 'Country World'), color: '#ffc93c',
  art: art('<circle cx="60" cy="45" r="38" fill="#8fd3f4"/><path d="M22 45h76M60 7c-26 24-26 52 0 76 26-24 26-52 0-76" fill="none"/>'),
  games: GAMES,
  groups: CONTINENTS,
  items: COUNTRIES.map((c) => ({
    id: c.code, group: c.continent, name: c.name, picture: flagPic(c.code), fact: c.fact,
    about: t(`Ibu kota: ${c.capital.id}.`, `Capital: ${c.capital.en}.`),
  })),
};
