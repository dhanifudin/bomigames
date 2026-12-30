/** Games with words and pictures, written once for both language worlds. */
import { t, type Lang, type Text } from '../../core/i18n';
import type { Bin, Glyph, Hunt, Mission, Piece } from '../../core/mission';
import type { Pair, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers } from '../../core/round';
import type { LevelSpec } from '../levels';
import { tierOf, WORDS, type Kind, type Word } from './data';

export interface Tongue {
  lang: Lang;
  prefix: string;
  /** The same sentence in the language being learnt, whatever the page is set to. */
  say: (id: string, en: string) => Text;
}

export const TONGUES: Record<Lang, Tongue> = {
  id: { lang: 'id', prefix: 'kt', say: (id) => t(id, id) },
  en: { lang: 'en', prefix: 'en', say: (_, en) => t(en, en) },
};

const one = <T>(list: readonly T[]): T => sample(list, 1)[0];
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

export const itemOf = (tongue: Tongue, word: Word): string => `${tongue.prefix}-${word.en}`;
const tiered = (tongue: Tongue) => WORDS.map((word) => ({ word, tier: tierOf(word[tongue.lang]) }));
const asked = (tongue: Tongue, spec: LevelSpec, count = spec.count): Word[] =>
  drawAnswers(tiered(tongue), spec.tier, count).map((x) => x.word);
const upTo = (tongue: Tongue, spec: LevelSpec): Word[] => tiered(tongue).filter((x) => x.tier <= spec.tier).map((x) => x.word);

/** Picture on one side, written word on the other. */
export function pairs(tongue: Tongue, spec: LevelSpec): Pair[] {
  return asked(tongue, spec).map((word) => ({
    id: itemOf(tongue, word), name: t(word[tongue.lang], word[tongue.lang]), picture: word.picture,
  }));
}

/** The youngest hear a word and jump for its picture; readers see a picture and jump for its word. */
export function running(tongue: Tongue, spec: LevelSpec): Question[] {
  const reading = spec.band !== '4-5' && spec.level > 3;
  return asked(tongue, spec).map((word): Question => {
    const text = word[tongue.lang];
    // Words that begin alike are the ones to tell apart.
    const pool = upTo(tongue, spec).filter((w) => w !== word);
    const alike = pool.filter((w) => w[tongue.lang][0] === text[0]);
    const others = spec.lookalikes === 'avoid' ? sample(pool.filter((w) => !alike.includes(w)), spec.choices - 1)
      : [...sample(alike, spec.choices - 1), ...sample(pool.filter((w) => !alike.includes(w)), spec.choices - 1)].slice(0, spec.choices - 1);
    return {
      item: itemOf(tongue, word), answer: word.en,
      prompt: reading ? tongue.say('Mana tulisannya?', 'Which word is it?') : t(text, text),
      picture: reading ? word.picture : undefined,
      choices: shuffle([word, ...others]).map((w) => (reading
        ? { id: w.en, name: t(w[tongue.lang], w[tongue.lang]) }
        : { id: w.en, name: t(w[tongue.lang], w[tongue.lang]), picture: w.picture })),
      praise: t(text, text), reveal: t(text, text),
    };
  });
}

/** Spell the word for a picture: from syllables in Indonesian, from letters in English or for older children. */
export function building(tongue: Tongue, spec: LevelSpec): Mission[] {
  const bySyllable = tongue.lang === 'id' && spec.band !== '8-10';
  const longest = spec.band === '4-5' ? [3, 4, 5] : spec.band === '6-7' ? [4, 5, 6] : [5, 7, 9];
  const fits = (word: Word) => (bySyllable ? word.syllables.length <= (spec.band === '4-5' && spec.tier < 3 ? 2 : 4)
    : word[tongue.lang].length <= longest[spec.tier - 1]);
  const pool = shuffle(WORDS.filter(fits));
  return Array.from({ length: spec.count }, (_, n): Mission => {
    const word = pool[n % pool.length];
    const text = word[tongue.lang];
    const parts = bySyllable ? word.syllables : [...text];
    const spare = bySyllable
      ? sample([...new Set(WORDS.flatMap((w) => w.syllables))].filter((s) => !parts.includes(s)), Math.min(spec.tier + 1, 3))
      : sample([...ALPHABET].filter((c) => !parts.includes(c)), Math.min(spec.tier + 1, 3));
    const bins: Bin[] = parts.map((part, i) => ({ id: `s${i}`, single: true, wants: part }));
    const pieces: Piece[] = shuffle([...parts, ...spare]).map((part, i) => ({ id: `p${i}`, text: part }));
    return {
      item: itemOf(tongue, word), board: word.picture, bins, pieces,
      prompt: tongue.say(`Susun kata: ${text}`, `Spell the word: ${text}`),
      praise: t(text, text), reveal: t(text, text),
    };
  });
}

/** Letters first, then syllables and whole words. */
export function writing(tongue: Tongue, spec: LevelSpec): Glyph[] {
  const well = tongue.say('Tulisanmu bagus!', 'Nicely written!');
  const firstWith = (letter: string) => WORDS.find((w) => w[tongue.lang][0] === letter.toLowerCase()) ?? WORDS[0];
  if (spec.band === '4-5') {
    const letters = [[...'LITHEFAV'], [...ALPHABET.toUpperCase()], [...ALPHABET]][spec.tier - 1];
    return sample(letters, spec.count).map((letter) => ({
      item: itemOf(tongue, firstWith(letter)), text: letter, praise: well,
      prompt: tongue.say(`Tulis huruf ${letter}`, `Write the letter ${letter}`),
    }));
  }
  const most = spec.band === '6-7' ? [4, 5, 6] : [6, 7, 9];
  const pool = WORDS.filter((w) => w[tongue.lang].length <= most[spec.tier - 1]);
  return sample(pool, spec.count).map((word) => ({
    item: itemOf(tongue, word), text: word[tongue.lang], praise: well,
    prompt: tongue.say(`Tulis kata: ${word[tongue.lang]}`, `Write the word: ${word[tongue.lang]}`),
  }));
}

const KINDS: Record<Kind, Text> = {
  animal: t('hewan', 'animals'), food: t('makanan dan minuman', 'food and drink'), thing: t('benda', 'things'),
  nature: t('alam', 'things in nature'), body: t('bagian tubuh', 'parts of the body'),
};

/** Find everything of one kind, hearing each word as its bush is opened. */
export function hunts(tongue: Tongue, spec: LevelSpec): Hunt[] {
  return Array.from({ length: spec.rounds }, (): Hunt => {
    const kind = one((Object.keys(KINDS) as Kind[]).filter((k) => WORDS.filter((w) => w.kind === k).length >= spec.finds));
    const wanted = sample(WORDS.filter((w) => w.kind === kind), spec.finds);
    const rest = sample(WORDS.filter((w) => w.kind !== kind), spec.choices - spec.finds);
    const name = KINDS[kind][tongue.lang];
    return {
      item: itemOf(tongue, wanted[0]),
      prompt: tongue.say(`Cari semua ${name}!`, `Find all the ${name}!`),
      praise: tongue.say('Semua ketemu!', 'You found them all!'),
      reveal: tongue.say(`Bukan. Cari ${name}.`, `Not that one. Look for ${name}.`),
      things: shuffle([...wanted, ...rest]).map((w) => ({
        id: w.en, name: t(w[tongue.lang], w[tongue.lang]), picture: w.picture, wanted: w.kind === kind,
      })),
    };
  });
}
