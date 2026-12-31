import { t, type Text } from '../../core/i18n';
import type { Bin, Hunt, Mission } from '../../core/mission';
import type { Choice, Hint, Pair, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers, drawPairs, makeQuestions } from '../../core/round';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { ALSO_AT_HOME, ANIMALS, FOODS, HOMES, MIXED_EATERS, type Animal, type FoodId, type HomeId } from './data';
import { ANIMAL_TRIVIA } from './trivia';
import { wrongFoods, wrongHomes } from './rules';

/** The right choice plus as many wrong ones as the level asks for and fairness allows. */
function options<T>(right: T, wrong: T[], count: number): T[] {
  return shuffle([right, ...sample(wrong, count - 1)]);
}

const animalChoice = (a: Animal): Choice => ({ id: a.id, name: a.name, picture: a.picture });

const named = (a: Animal): Text => t(`Yang benar: ${a.name.id}`, `This is the ${a.name.en}`);

const coded = ANIMALS.map((animal) => ({ code: animal.id, tier: animal.tier, animal }));

/** The animals a level asks about. */
const asked = (spec: LevelSpec, from: Animal[] = ANIMALS): Animal[] => drawAnswers(from, spec.tier, spec.count);

const whichQuestions = (spec: LevelSpec): Question[] =>
  makeQuestions(coded.filter((c) => c.tier <= spec.tier), spec.choices, {
    answers: drawAnswers(coded, spec.tier, spec.count),
    avoidLookalikes: spec.lookalikes === 'avoid', preferLookalikes: spec.lookalikes === 'prefer',
  }).map(({ answer: { animal: a }, choices }) => ({
    item: a.id, answer: a.id, choices: choices.map((c) => animalChoice(c.animal)),
    prompt: t(`Mana ${a.name.id}?`, `Where is the ${a.name.en}?`), praise: a.name, reveal: named(a),
  }));

// Some eat almost everything on the list, so no food would be a fair wrong answer.
const hasMainFood = (id: string): boolean => !MIXED_EATERS.includes(id);

const foodQuestions = (spec: LevelSpec): Question[] =>
  asked(spec, ANIMALS.filter((a) => hasMainFood(a.id))).map((a) => ({
    item: a.id, answer: a.food, picture: a.picture,
    choices: options(a.food, wrongFoods(a, Object.keys(FOODS) as FoodId[]), spec.choices)
      .map((id) => ({ id, name: FOODS[id].name, picture: FOODS[id].picture })),
    prompt: t(`Tangkap makanan utama ${a.name.id}!`, `Catch what the ${a.name.en} mostly eats!`),
    praise: FOODS[a.food].name,
    reveal: t(`Makanan utama ${a.name.id}: ${FOODS[a.food].name.id}`, `The ${a.name.en} mostly eats ${FOODS[a.food].name.en}`),
  }));

const homeQuestions = (spec: LevelSpec): Question[] =>
  asked(spec).map((a) => ({
    item: a.id, answer: a.home, picture: a.picture,
    choices: options(a.home, wrongHomes(a, Object.keys(HOMES) as HomeId[]), spec.choices)
      .map((id) => ({ id, name: HOMES[id].name, picture: HOMES[id].picture })),
    prompt: t(`Antar ${a.name.id} pulang!`, `Fly the ${a.name.en} home!`),
    praise: HOMES[a.home].name,
    reveal: t(`Rumah ${a.name.id}: ${HOMES[a.home].name.id}`, `The ${a.name.en} lives in the ${HOMES[a.home].name.en}`),
  }));

type Trait = 'home' | 'food';

// Only two animals live on the ice, so their home would give them away. They start with the food.
const firstTrait = (a: Animal): Trait => (a.home === 'ice' ? 'food' : 'home');

/** Animals a child could also argue for after hearing where the answer lives. */
function confusable(a: Animal, other: Animal): boolean {
  if (a.home === 'sea') return other.home === 'ice';
  if (a.home === 'ice') return other.id === 'seal';
  return !!ALSO_AT_HOME[other.id]?.includes(a.home);
}

/**
 * A board of suspects. At least two others fit the first hint, and where one
 * exists, another also fits the second, so the last clue has work to do.
 */
export function suspects(answer: Animal, spec: LevelSpec): Animal[] {
  const others = ANIMALS.filter((o) => o !== answer && !confusable(answer, o));
  const trait = firstTrait(answer);
  const twins = others.filter((o) => o.home === answer.home && o.food === answer.food);
  const alike = others.filter((o) => o[trait] === answer[trait] && !twins.includes(o));
  const hard = spec.lookalikes === 'prefer';
  const picked = sample(twins, hard ? twins.length : 1);
  picked.push(...sample(alike, Math.max(hard ? 3 : 0, 2 - picked.length)));
  // Where everything alike is a twin, a second twin makes up the three.
  if (picked.length < 2) picked.push(...sample(twins.filter((o) => !picked.includes(o)), 2 - picked.length));
  const rest = others.filter((o) => !picked.includes(o));
  return [...picked, ...sample(rest, spec.choices - 1 - picked.length)].slice(0, spec.choices - 1);
}

// What a child would call the food in a sentence.
const eats = (food: FoodId): Text => (food === 'plants' ? t('tumbuhan', 'plants') : t(FOODS[food].name.id.toLowerCase(), FOODS[food].name.en.toLowerCase()));

function hints(a: Animal, spec: LevelSpec): Hint[] {
  const home = HOMES[a.home];
  const where: Hint = { text: t(`Aku tinggal ${home.where.id}`, `I live ${home.where.en}`), picture: home.picture };
  const food: Hint = { text: t(`Makanan utamaku ${eats(a.food).id}`, `I mostly eat ${eats(a.food).en}`), picture: FOODS[a.food].picture };
  const [first, second] = firstTrait(a) === 'home' ? [where, food] : [food, where];
  const clue: Hint = { text: spec.tricky ? a.clues.tricky : a.clues.simple };
  // Backwards, the clue that is hardest to place alone comes first.
  const [opening, ...rest] = spec.backwards ? [clue, first, second] : [first, second, clue];
  return [{ ...opening, text: t(`${opening.text.id}. Siapa aku?`, `${opening.text.en}. Who am I?`) }, ...rest];
}

const guessQuestions = (spec: LevelSpec): Question[] =>
  asked(spec).map((a) => ({
    item: a.id, answer: a.id,
    choices: shuffle([a, ...suspects(a, spec)]).map(animalChoice),
    hints: hints(a, spec),
    prompt: t('Siapa aku?', 'Who am I?'), praise: a.name, reveal: named(a),
  }));

const pairs = (spec: LevelSpec): Pair[] =>
  drawPairs(coded.filter((c) => c.tier <= spec.tier), spec.count, spec.lookalikes === 'prefer')
    .map(({ animal: a }) => ({ id: a.id, name: a.name, picture: a.picture }));

/**
 * Animals to drag to where they belong. An animal is only used when no other
 * bin on the board could fairly be argued for.
 */
function sorted<K extends string>(
  spec: LevelSpec, keys: K[], own: (a: Animal) => K, wrong: (a: Animal, all: K[]) => K[],
  bin: (key: K) => Bin, prompt: Text, from: Animal[] = ANIMALS,
): Mission[] {
  return Array.from({ length: spec.count }, (): Mission => {
    for (let tries = 0; ; tries++) {
      const chosen = sample(keys, spec.bins);
      // After many tries the less familiar animals may join in.
      const fair = from.filter((a) => (tries > 30 || a.tier <= spec.tier) && chosen.includes(own(a))
        && chosen.every((k) => k === own(a) || wrong(a, chosen).includes(k)));
      if (!chosen.every((k) => fair.some((a) => own(a) === k))) continue;
      const first = chosen.map((k) => sample(fair.filter((a) => own(a) === k), 1)[0]);
      const rest = sample(fair.filter((a) => !first.includes(a)), Math.max(0, spec.choices - first.length));
      const animals = shuffle([...first, ...rest]);
      return {
        item: animals[0].id, prompt, bins: chosen.map(bin),
        pieces: animals.map((a) => ({ id: a.id, picture: a.picture, home: own(a) })),
        praise: t('Semua sudah di tempatnya!', 'Everyone is where they belong!'), reveal: t('Coba lagi ya', 'Have another go'),
      };
    }
  });
}

const homeMissions = (spec: LevelSpec): Mission[] => sorted(
  spec, Object.keys(HOMES) as HomeId[], (a) => a.home, wrongHomes,
  (home) => ({ id: home, label: HOMES[home].name, picture: HOMES[home].picture }),
  t('Hewan-hewan tersesat! Seret mereka pulang.', 'The animals are lost! Drag each one home.'),
);

const feedMissions = (spec: LevelSpec): Mission[] => sorted(
  spec, Object.keys(FOODS) as FoodId[], (a) => a.food, wrongFoods,
  (food) => ({ id: food, label: FOODS[food].name, picture: FOODS[food].picture }),
  t('Waktunya makan! Seret hewan ke makanannya.', 'Dinner time! Drag each animal to its food.'),
  ANIMALS.filter((a) => hasMainFood(a.id)),
);

/** Find every animal of one home among others that clearly live elsewhere. */
function hunts(spec: LevelSpec): Hunt[] {
  const homes = (Object.keys(HOMES) as HomeId[]).filter((h) => ANIMALS.filter((a) => a.home === h).length >= spec.finds);
  return Array.from({ length: spec.rounds }, (): Hunt => {
    const home = sample(homes, 1)[0];
    const wanted = sample(ANIMALS.filter((a) => a.home === home), spec.finds);
    // Nobody who could be argued to live there too.
    const rest = sample(ANIMALS.filter((a) => a.home !== home && wrongHomes(a, [home]).includes(home)), spec.choices - spec.finds);
    return {
      item: wanted[0].id,
      prompt: t(`Cari semua hewan yang tinggal ${HOMES[home].where.id}!`, `Find all the animals that live ${HOMES[home].where.en}!`),
      praise: t('Semua ketemu!', 'You found them all!'),
      reveal: t(`Bukan. Cari yang tinggal ${HOMES[home].where.id}.`, `Not that one. Look for those that live ${HOMES[home].where.en}.`),
      things: shuffle([...wanted, ...rest]).map((a) => ({ id: a.id, name: a.name, picture: a.picture, wanted: a.home === home })),
    };
  });
}

const GAMES: Game[] = [
  {
    id: 'animal-explore', mechanic: 'explore', hunts, from: '4-5', color: '#d7efb9',
    title: t('Jelajah Alam', 'Wild Search'), blurb: t('Buka semak, cari hewannya', 'Open the bushes and find them'),
    art: art('<g fill="#5fb760"><circle cx="30" cy="56" r="20"/><circle cx="60" cy="46" r="24"/><circle cx="90" cy="56" r="20"/></g><circle cx="60" cy="48" r="13" fill="#fff"/><path d="m70 58 12 12" fill="none"/>'),
  },
  {
    id: 'animal-home', mechanic: 'drag', missions: homeMissions, from: '4-5', color: '#a8dc8f',
    title: t('Antar Pulang', 'Take Them Home'), blurb: t('Seret ke rumahnya', 'Drag each one home'),
    art: art('<path fill="#fff" d="M24 46 60 16l36 30v36H24z"/><path fill="#ffc93c" d="M50 56h20v26H50z"/><path d="M14 50 60 12l46 38" fill="none"/>'),
  },
  {
    id: 'animal-feed', mechanic: 'drag', missions: feedMissions, covers: hasMainFood, from: '4-5', color: '#ffd9a8',
    title: t('Waktunya Makan', 'Dinner Time'), blurb: t('Seret ke makanannya', 'Drag each to its food'),
    art: art('<ellipse cx="60" cy="62" rx="44" ry="18" fill="#fff"/><path fill="#f4811f" d="M40 58 76 40l8 10-36 18z"/><path fill="#22a05b" d="M76 40q10-16 22-10-6 14-14 20z"/>'),
  },
  {
    id: 'animal-match', mechanic: 'quiz', questions: whichQuestions, from: '4-5', color: '#ffc93c',
    title: t('Tebak Hewan', 'Animal Match'), blurb: t('Ketuk hewan yang benar', 'Tap the right animal'),
    art: art('<g fill="#e4475b"><ellipse cx="60" cy="60" rx="24" ry="20"/><circle cx="28" cy="40" r="10"/><circle cx="46" cy="20" r="10"/><circle cx="74" cy="20" r="10"/><circle cx="92" cy="40" r="10"/></g>'),
  },
  {
    id: 'animal-memory', mechanic: 'memory', pairs, from: '4-5', color: '#8fd3f4',
    title: t('Kartu Hewan', 'Animal Memory'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><circle cx="83" cy="44" r="12" fill="#a8dc8f"/>'),
  },
  {
    id: 'animal-guess', mechanic: 'guess', questions: guessQuestions, from: '4-5', color: '#f7b7c3',
    title: t('Siapa Aku?', 'Who Am I?'), blurb: t('Tebak dari petunjuk', 'Guess from the hints'),
    art: art('<circle cx="60" cy="45" r="36" fill="#fff"/><path d="M48 34c0-18 28-16 25 1-2 10-13 9-13 20" fill="none"/><circle cx="60" cy="68" r="3" fill="#17324d"/>'),
  },
  {
    id: 'animal-catch', mechanic: 'catch', questions: foodQuestions, covers: hasMainFood, from: '4-5', color: '#ffd9a8',
    title: t('Beri Makan', 'Feed Time'), blurb: t('Tangkap makanannya', 'Catch the food'),
    art: art('<path fill="#a8dc8f" d="M62 10c22 0 30 14 26 30-22 4-32-8-26-30z"/><path fill="#ffc93c" d="M24 52h72L84 82H36z"/><path d="M36 14v18m-12-6v12" fill="none"/>'),
  },
  {
    id: 'animal-fly', mechanic: 'fly', questions: homeQuestions, from: '4-5', color: '#b5e3f0',
    title: t('Terbang Pulang', 'Fly Home'), blurb: t('Antar ke rumahnya', 'Take them home'),
    art: art('<circle cx="60" cy="34" r="28" fill="#fff"/><path fill="#ffc93c" d="M46 68h28l-4 16H50z"/><path d="m40 54 10 14m30-14L70 68" fill="none"/><circle cx="50" cy="32" r="3"/><circle cx="70" cy="32" r="3"/><path d="M50 44q10 8 20 0" fill="none"/>'),
  },
];

export const ANIMAL_WORLD: World = {
  id: 'animals', title: t('Dunia Hewan', 'Animal World'), color: '#a8dc8f',
  story: [
    t("Hewan-hewan tersesat dari rumahnya. Antar mereka pulang!", "The animals have wandered from home. Take them back!"),
    t("Beberapa hewan sudah pulang. Yang lain masih menunggu.", "Some animals are home. Others are still waiting."),
    t("Hutan mulai ramai lagi!", "The forest is getting lively again!"),
    t("Semua hewan sudah di rumah. Terima kasih, penjaga hutan!", "Every animal is home. Thank you, forest keeper!"),
  ],
  art: art('<g fill="#1f5c56"><ellipse cx="60" cy="60" rx="24" ry="20"/><circle cx="28" cy="40" r="10"/><circle cx="46" cy="20" r="10"/><circle cx="74" cy="20" r="10"/><circle cx="92" cy="40" r="10"/></g>'),
  games: GAMES,
  groups: Object.fromEntries(Object.entries(HOMES).map(([id, home]) => [id, home.name])),
  items: ANIMALS.map((a) => ({
    id: a.id, group: a.home, name: a.name, picture: a.picture, fact: a.fact, trivia: ANIMAL_TRIVIA[a.id],
    about: t(`Rumahnya: ${HOMES[a.home].name.id}.`, `Home: ${HOMES[a.home].name.en}.`),
  })),
};
