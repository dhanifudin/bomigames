import { sample, shuffle, type Rng } from './random';

export const ROUND_LENGTH = 5;

export interface Item { code: string }

/** Flags and animals that are easy to mix up: kept apart at first, put together later. */
const LOOKALIKES: string[][] = [['au', 'nz'], ['it', 'mx', 'ng'], ['fr', 'nl', 'gb'], ['de', 'eg'], ['in', 'eg'],
  ['id', 'sg'], ['ru', 'nl', 'fr'], ['pe', 'ca'], ['pk', 'dz'], ['cl', 'cu', 'us'], ['co', 'de'], ['gh', 'ke'], ['ae', 'it'], ['se', 'gr'],
  ['tiger', 'lion', 'leopard', 'cat'], ['dog', 'wolf', 'fox'], ['cow', 'buffalo', 'bison'], ['goat', 'sheep', 'deer'], ['horse', 'donkey'],
  ['chicken', 'turkey', 'peacock'], ['owl', 'eagle', 'parrot'], ['octopus', 'squid', 'jellyfish'], ['monkey', 'gorilla', 'sloth'], ['rabbit', 'squirrel', 'hedgehog'], ['monkey', 'orangutan'], ['bear', 'panda', 'polarbear', 'koala'], ['whale', 'dolphin', 'shark'],
  ['uranus', 'neptune'], ['mercury', 'moon'], ['venus', 'jupiter'],
  ['cow', 'sheep', 'horse'], ['chicken', 'duck', 'penguin'], ['zebra', 'horse', 'giraffe']];

export const looksAlike = (a: string, b: string): boolean =>
  LOOKALIKES.some((group) => a !== b && group.includes(a) && group.includes(b));

export interface Question<T extends Item> { answer: T; choices: T[] }

/** What a level asks about: things up to its tier, with at least half from the newest. */
export function drawAnswers<T extends { tier: number }>(all: readonly T[], tier: number, length: number, rng: Rng = Math.random): T[] {
  const newest = sample(all.filter((x) => x.tier === tier), Math.ceil(length / 2), rng);
  const rest = all.filter((x) => x.tier <= tier && !newest.includes(x));
  return shuffle([...newest, ...sample(rest, length - newest.length, rng)], rng);
}

export function makeQuestions<T extends Item>(
  pool: readonly T[],
  choiceCount: number,
  { length = ROUND_LENGTH, answers = undefined as readonly T[] | undefined, avoidLookalikes = false, preferLookalikes = false, rng = Math.random as Rng } = {},
): Question<T>[] {
  return (answers ?? sample(pool, length, rng)).map((answer) => {
    const choices = [answer];
    let others = shuffle(pool, rng);
    if (preferLookalikes) {
      others = [...others].sort((a, b) => Number(looksAlike(answer.code, b.code)) - Number(looksAlike(answer.code, a.code)));
    }
    for (const other of others) {
      if (choices.length >= choiceCount) break;
      if (other.code === answer.code) continue;
      if (avoidLookalikes && choices.some((c) => looksAlike(c.code, other.code))) continue;
      choices.push(other);
    }
    return { answer, choices: shuffle(choices, rng) };
  });
}

/** Things for a memory board: lookalikes either kept apart or gathered together. */
export function drawPairs<T extends Item>(pool: readonly T[], count: number, similar: boolean, rng: Rng = Math.random): T[] {
  const picked: T[] = [];
  const add = (item: T) => { if (picked.length < count && !picked.includes(item)) picked.push(item); };
  for (const item of shuffle(pool, rng)) {
    if (picked.length === count) break;
    const twins = pool.filter((other) => looksAlike(item.code, other.code));
    if (similar) {
      if (twins.length && picked.length + 2 <= count) { add(item); add(shuffle(twins, rng)[0]); }
    } else if (!picked.some((other) => looksAlike(other.code, item.code))) add(item);
  }
  // Not enough of one sort: fill up with anything.
  for (const item of shuffle(pool, rng)) add(item);
  return shuffle(picked, rng);
}
