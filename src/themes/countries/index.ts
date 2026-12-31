import { t, type Text } from '../../core/i18n';
import type { Bin, Hunt, Mission } from '../../core/mission';
import type { Choice, Pair, Pic, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers, drawPairs, makeQuestions } from '../../core/round';
import { CONTINENTS, COUNTRIES, OFF_MAP, TWO_CONTINENTS, type Continent, type Country } from '../../data/countries';
import { COUNTRY_TRIVIA } from '../../data/country-trivia';
import { flagUrl } from '../../data/flags';
import { FLAG_SHAPES } from '../../games/painter/shapes';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { art } from '../art';

export const flagPic = (code: string): Pic => ({ src: flagUrl(code), w: 480, h: 360 });

const flagChoice = (c: Country): Choice => ({ id: c.code, name: c.name, picture: flagPic(c.code) });

/** Countries a level may show: the familiar ones first. */
const inPlay = (spec: LevelSpec) => COUNTRIES.filter((c) => c.tier <= spec.tier);

const rounds = (spec: LevelSpec) => makeQuestions(inPlay(spec), spec.choices, {
  answers: drawAnswers(COUNTRIES, spec.tier, spec.count),
  avoidLookalikes: spec.lookalikes === 'avoid', preferLookalikes: spec.lookalikes === 'prefer',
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

const capitalQuestions = (spec: LevelSpec): Question[] => (spec.reverse
  ? rounds(spec).map(({ answer, choices }) => ({
    item: answer.code, answer: answer.code, choices: choices.map(flagChoice),
    prompt: t(`${answer.capital.id} ibu kota negara mana?`, `${answer.capital.en} is the capital of which country?`),
    praise: answer.name, reveal: named(answer),
  }))
  : capitalsAsking(spec, (n) => t(`Apa ibu kota ${n.id}?`, `What is the capital of ${n.en}?`)));

const rocketQuestions = (spec: LevelSpec) =>
  capitalsAsking(spec, (n) => t(`Terbang ke ibu kota ${n.id}!`, `Fly to the capital of ${n.en}!`));

/** Turkey and Russia lie on two continents, so they are never asked about by continent. */
const placed = (spec: LevelSpec) => inPlay(spec).filter((c) => !TWO_CONTINENTS.includes(c.code));
const where = (c: Continent): Text => t(`di ${CONTINENTS[c].id}`, `in ${CONTINENTS[c].en}`);

/** Flags to drag onto their continents. */
function continents(spec: LevelSpec): Mission[] {
  return Array.from({ length: spec.count }, (): Mission => {
    const pool = placed(spec);
    const homes = sample([...new Set(pool.map((c) => c.continent))], spec.bins);
    const fits = pool.filter((c) => homes.includes(c.continent));
    const first = homes.map((home) => sample(fits.filter((c) => c.continent === home), 1)[0]);
    const chosen = shuffle([...first, ...sample(fits.filter((c) => !first.includes(c)), Math.max(0, spec.choices - first.length))]);
    return {
      item: chosen[0].code,
      prompt: t('Bendera ini dari benua mana? Seret ke tempatnya!', 'Which continent is each flag from? Drag it there!'),
      bins: homes.map((home): Bin => ({ id: home, label: CONTINENTS[home] })),
      pieces: chosen.map((c) => ({ id: c.code, picture: flagPic(c.code), home: c.continent })),
      praise: t('Semua sudah di benuanya!', 'Every flag is on its continent!'), reveal: t('Coba lagi ya', 'Have another go'),
    };
  });
}

/** Each flag joined to its capital city. */
const capitalPairs = (spec: LevelSpec): Pair[] => drawAnswers(COUNTRIES, spec.tier, spec.count)
  .map((c) => ({ id: c.code, name: c.capital, picture: flagPic(c.code) }));

/** Open the bushes and pick every flag of one continent. */
function hunts(spec: LevelSpec): Hunt[] {
  const all = COUNTRIES.filter((c) => !TWO_CONTINENTS.includes(c.code));
  const homes = (Object.keys(CONTINENTS) as Continent[]).filter((h) => all.filter((c) => c.continent === h).length >= spec.finds);
  return Array.from({ length: spec.rounds }, (): Hunt => {
    const home = sample(homes, 1)[0];
    const wanted = sample(all.filter((c) => c.continent === home), spec.finds);
    const rest = sample(all.filter((c) => c.continent !== home), spec.choices - spec.finds);
    return {
      item: wanted[0].code,
      prompt: t(`Cari semua bendera negara ${where(home).id}!`, `Find all the flags of countries ${where(home).en}!`),
      praise: t('Semua ketemu!', 'You found them all!'),
      reveal: t(`Bukan. Cari negara ${where(home).id}.`, `Not that one. Look for countries ${where(home).en}.`),
      things: shuffle([...wanted, ...rest]).map((c) => ({ id: c.code, name: c.name, picture: flagPic(c.code), wanted: c.continent === home })),
    };
  });
}

/** Countries that can be tapped on the map of the world. */
const MAPPED = COUNTRIES.filter((c) => !OFF_MAP.includes(c.code));

/** Countries that are hard to hit on a map. */
const SMALL = ['nl', 'gb', 'kr', 'my', 'th', 'nz', 'de', 'it', 'eg', 'ng', 'ph', 'vn', 'ae', 'pt', 'ch', 'gr', 'gh', 'cu'];

/** Which countries are lit up to help find this one. */
function lit(goal: Country, places: number): string[] {
  const near = MAPPED.filter((c) => c.continent === goal.continent);
  if (places < 0) return near.map((c) => c.numeric);
  if (!places) return [];
  return [goal, ...sample(near.filter((c) => c !== goal), places - 1)].map((c) => c.numeric);
}

const mapQuestions = (spec: LevelSpec): Question[] => {
  const small = sample(MAPPED.filter((c) => SMALL.includes(c.code)), spec.count);
  // The longest levels need more countries than there are small ones.
  const asked = spec.small
    ? [...small, ...sample(MAPPED.filter((c) => !SMALL.includes(c.code)), spec.count - small.length)]
    : drawAnswers(MAPPED, spec.tier, spec.count);
  return asked.map((c) => ({
    item: c.code, answer: c.code, choices: [], picture: flagPic(c.code), hidePicture: spec.noFlag, lit: lit(c, spec.places),
    prompt: t(`Ketuk ${c.name.id} di peta`, `Tap ${c.name.en} on the map`), praise: c.name, reveal: named(c),
  }));
};

const flagPairs = (spec: LevelSpec): Pair[] =>
  drawPairs(inPlay(spec), spec.count, spec.lookalikes === 'prefer')
    .map((c) => ({ id: c.code, name: c.name, picture: flagPic(c.code) }));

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
    id: 'map-explorer', mechanic: 'quiz', kind: 'map', questions: mapQuestions, covers: (code) => !OFF_MAP.includes(code), from: '4-5', color: '#a8dc8f',
    title: t('Jelajah Peta', 'Map Explorer'), blurb: t('Temukan negara di peta', 'Find countries on the map'),
    art: art('<path fill="#fff" d="m10 20 33-10 34 10 33-10v60L77 80 43 70 10 80z"/><path d="M43 10v60M77 20v60" fill="none"/><path fill="#e4475b" d="M60 58S46 42 46 33a14 14 0 0 1 28 0c0 9-14 25-14 25z"/><circle cx="60" cy="33" r="4" fill="#fff"/>'),
  },
  {
    id: 'capital-quiz', mechanic: 'quiz', kind: 'capital', questions: capitalQuestions, from: '6-7', color: '#c5b6f5',
    title: t('Kuis Ibu Kota', 'Capital Quiz'), blurb: t('Apa ibu kotanya?', 'Name the capital'),
    art: art('<path fill="#fff" d="M20 80V44h20V30l20-20 20 20v14h20v36z"/><path fill="#e4475b" d="M60 10v-6h16v10H60"/><path fill="#8fd3f4" d="M52 80V62h16v18z"/><path d="M14 80h92" fill="none"/>'),
  },
  {
    id: 'flag-continent', mechanic: 'drag', missions: continents, covers: (code) => !TWO_CONTINENTS.includes(code), from: '6-7', color: '#a8dc8f',
    title: t('Benua Bendera', 'Flags by Continent'), blurb: t('Seret ke benuanya', 'Drag each to its continent'),
    art: art('<g fill="#fff"><rect x="8" y="46" width="48" height="36" rx="8"/><rect x="64" y="46" width="48" height="36" rx="8"/></g><path fill="#e4475b" d="M44 8h32v12H44z"/><path fill="#fff" d="M44 20h32v12H44z"/><path d="M60 32v10" fill="none"/>'),
  },
  {
    id: 'flag-explore', mechanic: 'explore', hunts, covers: (code) => !TWO_CONTINENTS.includes(code), from: '6-7', color: '#d7efb9',
    title: t('Cari Bendera', 'Flag Search'), blurb: t('Buka semak, cari benuanya', 'Open the bushes, find the continent'),
    art: art('<g fill="#5fb760"><circle cx="30" cy="56" r="20"/><circle cx="60" cy="46" r="24"/><circle cx="90" cy="56" r="20"/></g><circle cx="60" cy="48" r="13" fill="#fff"/><path d="m70 58 12 12" fill="none"/>'),
  },
  {
    id: 'capital-join', mechanic: 'join', pairs: capitalPairs, from: '6-7', color: '#b7e3f4',
    title: t('Sambung Ibu Kota', 'Join the Capitals'), blurb: t('Tarik garis ke ibu kotanya', 'Draw a line to the capital'),
    art: art('<g fill="#fff"><rect x="10" y="12" width="30" height="26" rx="7"/><rect x="10" y="52" width="30" height="26" rx="7"/><rect x="80" y="12" width="30" height="26" rx="7" fill="#ffc93c"/><rect x="80" y="52" width="30" height="26" rx="7" fill="#ffc93c"/></g><path d="M40 25 80 65M40 65l40-40" fill="none"/>'),
  },
  {
    id: 'flag-run', mechanic: 'run', questions: catchQuestions, from: '4-5', color: '#c5e8b7',
    title: t('Lari Bendera', 'Flag Run'), blurb: t('Lompat ke bendera yang benar', 'Jump for the right flag'),
    art: art('<path fill="#a8dc8f" d="M0 74h120v16H0z"/><circle cx="34" cy="56" r="16" fill="#ffc93c"/><circle cx="84" cy="24" r="17" fill="#fff"/><path d="M52 44q10-14 18-14M6 74h108" fill="none"/>'),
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
  story: [
    t("Bomi mau keliling dunia. Paspor siap, ayo berangkat!", "Bomi is off around the world. Passport ready, let's go!"),
    t("Benua pertama sudah dijelajahi. Lanjut naik pesawat!", "The first continent is explored. Back on the plane!"),
    t("Sudah setengah dunia! Paspormu penuh cap.", "Half the world already! Your passport is full of stamps."),
    t("Kamu sudah keliling dunia. Selamat, penjelajah!", "You have been around the world. Well done, explorer!"),
  ],
  art: art('<circle cx="60" cy="45" r="38" fill="#8fd3f4"/><path d="M22 45h76M60 7c-26 24-26 52 0 76 26-24 26-52 0-76" fill="none"/>'),
  games: GAMES,
  groups: CONTINENTS,
  items: COUNTRIES.map((c) => ({
    id: c.code, group: c.continent, name: c.name, picture: flagPic(c.code), fact: c.fact, trivia: COUNTRY_TRIVIA[c.code],
    about: t(`Ibu kota: ${c.capital.id}.`, `Capital: ${c.capital.en}.`),
  })),
};
