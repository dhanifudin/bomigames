import { t, type Text } from '../../core/i18n';
import type { Glyph, Mission } from '../../core/mission';
import type { Choice, Face, Pair, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers, drawPairs } from '../../core/round';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import {
  ALIKE, byChar, HARAKAT, itemId, LETTERS, positions, shape, WORDS, type Harakat, type Letter, type Position,
} from './data';
import { baseLetter, QURAN_WORDS, TAJWID, VERSES, type QuranWord, type TajwidRule } from './quran';
import { nameClip, soundClip, wordClip } from './sounds';
import { letterTrivia } from './trivia';

const KEYS = Object.keys(HARAKAT) as Harakat[];

const alike = (a: Letter, b: Letter): boolean => ALIKE.some((g) => g.includes(a.id) && g.includes(b.id));

/** `count` other letters, with look-alikes kept away at first and brought in later. */
function others(right: Letter, pool: Letter[], count: number, spec: LevelSpec): Letter[] {
  const rest = pool.filter((l) => l !== right);
  const twins = rest.filter((l) => alike(l, right));
  const plain = rest.filter((l) => !alike(l, right));
  if (spec.lookalikes === 'avoid') return sample(plain, count);
  if (spec.lookalikes === 'any') return sample(rest, count);
  const picked = sample(twins, count);
  return [...picked, ...sample(plain, count - picked.length)];
}

/** Letters a level may show. */
const inPlay = (spec: LevelSpec) => LETTERS.filter((l) => l.tier <= spec.tier);
const asked = (spec: LevelSpec): Letter[] => drawAnswers(LETTERS, spec.tier, spec.count);

const named = (l: Letter): Text => t(`Ini ${l.name}`, `This is ${l.name}`);

const glyph = (id: string, text: string, name: string): Choice => ({ id, name: t(name, name), arabic: text });

/** Hear a letter and tap it. */
function hearName(spec: LevelSpec): Question[] {
  return asked(spec).map((l) => ({
    item: itemId(l), answer: l.id,
    choices: shuffle([l, ...others(l, inPlay(spec), spec.choices - 1, spec)]).map((c) => glyph(c.id, c.char, c.name)),
    prompt: t('Dengarkan, lalu ketuk hurufnya', 'Listen, then tap the letter'),
    clip: nameClip(l), praise: t(l.name, l.name), reveal: named(l),
  }));
}

/** Hear a letter with its vowel and tap it. Harder levels offer the same letter with another vowel. */
function hearSound(spec: LevelSpec): Question[] {
  return asked(spec).map((l) => {
    const vowel = sample(KEYS, 1)[0];
    const choice = (c: Letter, h: Harakat) => glyph(`${c.id}-${h}`, c.char + HARAKAT[h].mark, `${c.name} ${HARAKAT[h].name}`);
    const same = spec.lookalikes === 'avoid' ? []
      : sample(KEYS.filter((h) => h !== vowel), spec.lookalikes === 'prefer' ? 2 : 1).slice(0, spec.choices - 1);
    const rest = others(l, inPlay(spec), spec.choices - 1 - same.length, spec);
    return {
      item: itemId(l), answer: `${l.id}-${vowel}`,
      choices: shuffle([
        choice(l, vowel), ...same.map((h) => choice(l, h)),
        ...rest.map((c) => choice(c, spec.lookalikes === 'avoid' ? sample(KEYS, 1)[0] : vowel)),
      ]),
      prompt: t('Dengarkan, lalu ketuk yang sama', 'Listen, then tap what you hear'),
      clip: soundClip(l, vowel), praise: named(l), reveal: named(l),
    };
  });
}

const PLACE: Record<Position, Text> = {
  start: t('di awal kata', 'at the start of a word'),
  middle: t('di tengah kata', 'in the middle of a word'),
  end: t('di akhir kata', 'at the end of a word'),
};

/** See a letter on its own and tap how it looks inside a word. */
function findShape(spec: LevelSpec): Question[] {
  return asked(spec).map((l) => {
    const at = sample(positions(l), 1)[0];
    const pool = inPlay(spec).filter((c) => positions(c).includes(at));
    const choices = shuffle([l, ...others(l, pool, spec.choices - 1, spec)]);
    return {
      item: itemId(l), answer: l.id, arabic: l.char,
      choices: choices.map((c) => glyph(c.id, shape(c, at), c.name)),
      prompt: t(`Mana bentuknya ${PLACE[at].id}?`, `Which is its shape ${PLACE[at].en}?`),
      clip: nameClip(l), praise: t(l.name, l.name), reveal: named(l),
    };
  });
}

/** The first stage that reads words of the Quran. */
const WORD_STAGE = 4;

/** A stage's words, shortest first, in three groups like the letters. */
function wordPool(stage: number): (QuranWord & { tier: number })[] {
  const words = QURAN_WORDS.filter((w) => w.stage === stage).sort((a, b) => a.pieces.length - b.pieces.length);
  return words.map((w, i) => ({ ...w, tier: 1 + Math.floor((i * 3) / words.length) }));
}

const wordChoice = (w: QuranWord): Choice => ({ id: w.ref, name: t(w.text, w.text), arabic: w.text, sacred: true });

/** Other words for one level: unlike ones at first, then ones that start or run the same. */
function otherWords(right: QuranWord, pool: QuranWord[], count: number, spec: LevelSpec): QuranWord[] {
  const rest = pool.filter((w) => w.text !== right.text);
  const near = (w: QuranWord) => w.pieces[0][0] === right.pieces[0][0];
  if (spec.lookalikes === 'avoid') return sample(rest.filter((w) => !near(w)), count);
  if (spec.lookalikes === 'any') return sample(rest, count);
  const twins = sample(rest.filter(near), count);
  const length = sample(rest.filter((w) => !near(w) && w.pieces.length === right.pieces.length), count - twins.length);
  const picked = [...twins, ...length];
  return [...picked, ...sample(rest.filter((w) => !picked.includes(w)), count - picked.length)];
}

/** Hear a word of the Quran and tap it. */
function hearWord(spec: LevelSpec): Question[] {
  const pool = wordPool(spec.stage);
  return drawAnswers(pool, spec.tier, spec.count).map((w) => ({
    item: itemId(baseLetter(w.pieces[0])), answer: w.ref,
    choices: shuffle([w, ...otherWords(w, pool.filter((o) => o.tier <= spec.tier), spec.choices - 1, spec)]).map(wordChoice),
    prompt: t('Dengarkan, lalu ketuk katanya', 'Listen, then tap the word'),
    clip: wordClip(w.ref), praise: t(w.text, w.text), reveal: t(w.text, w.text),
  }));
}

function questions(spec: LevelSpec): Question[] {
  if (spec.stage >= WORD_STAGE) return hearWord(spec);
  if (spec.stage === 2) return hearSound(spec);
  if (spec.stage === 3) return findShape(spec);
  return hearName(spec);
}

/**
 * Early levels pair two cards that look the same and say their sound. Later ones
 * pair a letter with its sound, or in the shapes stage, with its joined shape.
 */
function pairs(spec: LevelSpec): Pair[] {
  if (spec.stage >= WORD_STAGE) return wordPairs(spec);
  const pool = inPlay(spec).map((letter) => ({ code: letter.id, letter }));
  // Look-alike groups are this world's own, so the drawing here only mixes them in by chance.
  const drawn = drawPairs(pool, spec.count, false);
  const letters = spec.lookalikes === 'prefer' ? gathered(inPlay(spec), spec.count) : drawn.map((d) => d.letter);
  return letters.map((l) => {
    const vowel = sample(KEYS, 1)[0];
    const text = spec.stage === 2 ? l.char + HARAKAT[vowel].mark : l.char;
    const other: Face = spec.stage === 3 ? { arabic: shape(l, sample(positions(l), 1)[0]) }
      : spec.level >= 4 ? { sound: true } : { arabic: text };
    return {
      id: itemId(l), name: t(l.name, l.name), faces: [{ arabic: text }, other],
      clip: spec.stage === 2 ? soundClip(l, vowel) : nameClip(l),
    };
  });
}

/** Two of the same word at first, later the word and its sound. */
function wordPairs(spec: LevelSpec): Pair[] {
  return drawAnswers(wordPool(spec.stage), spec.tier, spec.count).map((w) => ({
    // A memory pair is marked by its id, which names the first letter.
    id: itemId(baseLetter(w.pieces[0])), key: w.ref, name: t(w.text, w.text),
    faces: [{ arabic: w.text }, spec.level >= 4 ? { sound: true } : { arabic: w.text }], clip: wordClip(w.ref),
  }));
}

/** Whole look-alike groups first, so the board is full of near twins. */
function gathered(pool: Letter[], count: number): Letter[] {
  const groups = shuffle(ALIKE).map((g) => pool.filter((l) => g.includes(l.id))).filter((g) => g.length > 1);
  const picked = [...new Set(groups.flatMap((g) => sample(g, 2)))].slice(0, count);
  return shuffle([...picked, ...sample(pool.filter((l) => !picked.includes(l)), count - picked.length)]);
}

/** Catching and flying: hear a letter, then get hold of it. */
function hunt(spec: LevelSpec): Question[] {
  return (spec.stage === 2 ? hearSound(spec) : hearName(spec)).map((q) => ({
    ...q,
    arabic: undefined,
    prompt: t('Tangkap huruf yang kamu dengar!', 'Catch the letter you hear!'),
  }));
}

const flyHunt = (spec: LevelSpec): Question[] =>
  hunt(spec).map((q) => ({ ...q, prompt: t('Terbang ke huruf yang kamu dengar!', 'Fly to the letter you hear!') }));

/** Words long enough for the level, shortest first on early levels. */
/** Put a word of the Quran back together from its letters and their marks. */
function arrangeWord(spec: LevelSpec): Question[] {
  const pool = wordPool(spec.stage);
  // The long words of stage 7 grow from five letters to seven.
  const letters = spec.stage === 7 ? [5, 5, 5, 5, 6, 6, 7, 7][spec.level - 1] : spec.choices;
  return sample(pool.filter((w) => w.pieces.length === letters), spec.count).map((w) => {
    const others = [...new Set(pool.flatMap((o) => o.pieces))].filter((p) => !w.pieces.includes(p));
    return {
      item: itemId(baseLetter(w.pieces[0])), answer: w.ref, arabic: w.text, pieces: w.pieces,
      choices: shuffle([...w.pieces, ...sample(others, spec.decoys)])
        .map((piece, i) => ({ id: `${i}`, name: t(piece, piece), arabic: piece, sacred: true })),
      prompt: t('Dengarkan, lalu susun katanya', 'Listen, then build the word'),
      clip: wordClip(w.ref), praise: t(w.text, w.text), reveal: t(w.text, w.text),
    };
  });
}

function arrange(spec: LevelSpec): Question[] {
  if (spec.stage >= WORD_STAGE) return arrangeWord(spec);
  const fits = WORDS.filter((w) => [...w.text].length === spec.choices);
  return sample(fits, spec.count).map((word) => {
    const pieces = [...word.text];
    const spare = sample(LETTERS.filter((l) => !pieces.includes(l.char)), spec.decoys).map((l) => l.char);
    return {
      item: itemId(byChar(pieces[0])), answer: word.text, arabic: word.text, pieces,
      choices: shuffle([...pieces, ...spare]).map((char, i) => glyph(`${i}`, char, byChar(char).name)),
      prompt: t(`Susun hurufnya: ${word.meaning.id}`, `Build the word: ${word.meaning.en}`),
      praise: word.meaning, reveal: word.meaning,
    };
  });
}

const STAGE_IDS = [1, 2, 3, 4, 5, 6, 7];

/** Read a word and join it to its recording: nothing is heard until a speaker is touched. */
function readPairs(spec: LevelSpec): Pair[] {
  return drawAnswers(wordPool(spec.stage), spec.tier, spec.count).map((w) => ({
    id: itemId(baseLetter(w.pieces[0])), key: w.ref, name: t(w.text, w.text),
    faces: [{ arabic: w.text }, { sound: true }], clip: wordClip(w.ref),
  }));
}

const firstLetter = (text: string): string => {
  const letter = [...text].find((c) => 'أإ'.includes(c) || LETTERS.some((l) => l.char === c));
  return itemId(letter ? baseLetter(letter) : LETTERS[0]);
};

/**
 * A short verse to put back in order, word by word. Nothing moves or is
 * timed, and a wrong place only shakes: the words are never marked wrong.
 */
function verses(spec: LevelSpec): Mission[] {
  // Shorter verses on the first levels.
  const longest = [3, 3, 4, 4, 5, 5, 6, 6][spec.level - 1];
  const pool = VERSES.filter((v) => v.words.length <= longest && v.words.length >= Math.min(3, longest) - 1);
  return sample(pool, spec.count).map((verse): Mission => ({
    item: firstLetter(verse.words[0].text), rtl: true, gentle: true,
    prompt: t('Dengarkan, lalu susun ayatnya dari kanan', 'Listen, then put the verse in order from the right'),
    clips: verse.words.map((w) => wordClip(w.ref)),
    bins: verse.words.map((w, i) => ({ id: `w${i}`, single: true, wants: w.text })),
    pieces: shuffle(verse.words).map((w, i) => ({ id: `p${i}`, arabic: w.text, clip: wordClip(w.ref) })),
    praise: t('Benar', 'Right'), reveal: t('Coba lagi ya', 'Have another go'),
  }));
}

const RULES: Record<TajwidRule, { name: Text; hint: Text }> = {
  ghunnah: { name: t('Ghunnah', 'Ghunnah'), hint: t('Ghunnah: nun atau mim bertasydid, dengungnya ditahan.', 'Ghunnah: a doubled nun or mim, hummed and held.') },
  qalqalah: { name: t('Qalqalah', 'Qalqalah'), hint: t('Qalqalah: qaf, tha, ba, jim, atau dal yang mati, dibaca memantul.', 'Qalqalah: qaf, tha, ba, jim or dal with sukun, read with a bounce.') },
  izhar: { name: t('Izhar', 'Izhar'), hint: t('Izhar: nun mati bertemu huruf tenggorokan, dibaca jelas.', 'Izhar: nun with sukun before a throat letter, read clearly.') },
  ikhfa: { name: t('Ikhfa', 'Ikhfa'), hint: t('Ikhfa: nun mati bertemu huruf ikhfa, dibaca samar dan berdengung.', 'Ikhfa: nun with sukun before an ikhfa letter, read softly with a hum.') },
  iqlab: { name: t('Iqlab', 'Iqlab'), hint: t('Iqlab: nun mati bertemu ba, bunyinya menjadi mim.', 'Iqlab: nun with sukun before ba, which turns into the sound of mim.') },
};

/** Listen to each word and put it under the rule of tajwid it shows. */
function tajwid(spec: LevelSpec): Mission[] {
  // Two rules that sound very different come first; the rules of nun join later.
  const open: TajwidRule[] = (['ghunnah', 'qalqalah', 'izhar', 'ikhfa', 'iqlab'] as TajwidRule[]).slice(0, spec.tier + 2);
  return Array.from({ length: spec.count }, (): Mission => {
    const rules = sample(open.filter((r) => TAJWID.some((w) => w.rule === r)), spec.bins);
    const first = rules.map((r) => sample(TAJWID.filter((w) => w.rule === r), 1)[0]);
    const rest = sample(TAJWID.filter((w) => rules.includes(w.rule) && !first.includes(w)), Math.max(0, spec.choices - first.length));
    const words = shuffle([...first, ...rest]);
    return {
      item: firstLetter(words[0].text), gentle: true,
      prompt: t('Ketuk untuk mendengar, lalu seret ke hukum tajwidnya', 'Touch a word to hear it, then drag it to its rule'),
      bins: rules.map((r) => ({ id: r, label: RULES[r].name })),
      pieces: words.map((w) => ({ id: w.ref, arabic: w.text, clip: wordClip(w.ref), home: w.rule, hint: RULES[w.rule].hint })),
      praise: t('Benar semua', 'All correct'), reveal: t('Coba lagi ya', 'Have another go'),
    };
  });
}

/**
 * Shapes to trace: the letter alone, with a vowel, as it joins, then everyday
 * words. Verses are never traced over.
 */
function tracing(spec: LevelSpec): Glyph[] {
  const well = (name: string) => t(`${name}. Tulisanmu bagus!`, `${name}. Nicely written!`);
  if (spec.stage >= 4) {
    const length = [[2, 3], [3, 3], [3, 4]][Math.min(spec.stage, 6) - 4];
    const fits = WORDS.filter((w) => [...w.text].length >= length[0] && [...w.text].length <= length[1]);
    return sample(fits, spec.count).map((word) => ({
      item: itemId(byChar([...word.text][0])), text: word.text, arabic: true, praise: word.meaning,
      prompt: t(`Tulis kata: ${word.meaning.id}`, `Write the word: ${word.meaning.en}`),
    }));
  }
  return asked(spec).map((l): Glyph => {
    if (spec.stage === 2) {
      const vowel = sample(KEYS, 1)[0];
      return {
        item: itemId(l), text: l.char + HARAKAT[vowel].mark, arabic: true, clip: soundClip(l, vowel), praise: well(l.name),
        prompt: t(`Tulis ${l.name} dengan ${HARAKAT[vowel].name}`, `Write ${l.name} with ${HARAKAT[vowel].name}`),
      };
    }
    if (spec.stage === 3) {
      const at = sample(positions(l), 1)[0];
      const where = { start: t('di awal', 'at the start'), middle: t('di tengah', 'in the middle'), end: t('di akhir', 'at the end') }[at];
      return {
        item: itemId(l), text: shape(l, at), arabic: true, clip: nameClip(l), praise: well(l.name),
        prompt: t(`Tulis ${l.name} ${where.id}`, `Write ${l.name} ${where.en}`),
      };
    }
    return {
      item: itemId(l), text: l.char, arabic: true, clip: nameClip(l), praise: well(l.name),
      prompt: t(`Tulis huruf ${l.name}`, `Write the letter ${l.name}`),
    };
  });
}

const GAMES: Game[] = [
  {
    id: 'hijaiyah-verse', mechanic: 'drag', missions: verses, stages: [8], from: '4-5', color: '#a8dc8f',
    title: t('Susun Ayat', 'Build the Verse'), blurb: t('Urutkan kata-katanya', 'Put the words in order'),
    art: art('<g fill="#fff"><rect x="8" y="46" width="32" height="34" rx="7"/><rect x="44" y="46" width="32" height="34" rx="7"/><rect x="80" y="46" width="32" height="34" rx="7" fill="#ffc93c"/></g><rect x="44" y="8" width="32" height="28" rx="7" fill="#8fd3f4"/><path d="M60 36v8" fill="none"/>'),
  },
  {
    id: 'hijaiyah-tajwid', mechanic: 'drag', missions: tajwid, stages: [9], from: '4-5', color: '#f7b7c3',
    title: t('Pilah Tajwid', 'Sort by Tajwid'), blurb: t('Dengar, lalu seret ke hukumnya', 'Listen, then drag to its rule'),
    art: art('<g fill="#fff"><rect x="8" y="46" width="48" height="36" rx="8"/><rect x="64" y="46" width="48" height="36" rx="8"/></g><path fill="#ffc93c" d="M46 12h14l14-10v36L60 28H46z"/>'),
  },
  {
    id: 'hijaiyah-read', mechanic: 'join', pairs: readPairs, stages: [4, 5, 6, 7], from: '4-5', color: '#b7e3f4',
    title: t('Baca & Pilih', 'Read and Pick'), blurb: t('Baca, lalu tarik garis ke suaranya', 'Read, then draw a line to its sound'),
    art: art('<g fill="#fff"><rect x="10" y="12" width="30" height="26" rx="7"/><rect x="10" y="52" width="30" height="26" rx="7"/></g><path fill="#ffc93c" d="M80 20h8l10-8v26l-10-8h-8zM80 60h8l10-8v26l-10-8h-8z"/><path d="M40 25 78 65M40 65l38-40" fill="none"/>'),
  },
  {
    id: 'hijaiyah-write', mechanic: 'trace', glyphs: tracing, stages: [1, 2, 3, 4, 5, 6], from: '4-5', color: '#ffd9a8',
    title: t('Tulis Huruf', 'Write Letters'), blurb: t('Tulis dengan jarimu', 'Write with your finger'),
    art: art('<rect x="14" y="14" width="64" height="64" rx="10" fill="#fff"/><path d="M28 44q4 18 18 16 14-2 12-16" fill="none"/><circle cx="46" cy="70" r="3.5" fill="#17324d"/><path fill="#ffc93c" d="m84 18 18 18-30 34-20 4 4-20z"/>'),
  },
  {
    id: 'hijaiyah-match', mechanic: 'quiz', questions, stages: STAGE_IDS, from: '4-5', color: '#c5e8b7',
    title: t('Dengar & Pilih', 'Listen and Pick'), blurb: t('Dengar, lalu ketuk', 'Listen, then tap'),
    art: art('<path fill="#ffc93c" d="M26 34h14l18-16v54L40 56H26z"/><path d="M70 32q10 13 0 26M82 22q20 23 0 46" fill="none"/>'),
  },
  {
    id: 'hijaiyah-memory', mechanic: 'memory', pairs, stages: STAGE_IDS, from: '4-5', color: '#8fd3f4',
    title: t('Kartu Huruf', 'Letter Cards'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><path d="M70 42q4 14 16 12 12-2 10-12" fill="none"/><circle cx="84" cy="64" r="3" fill="#17324d"/>'),
  },
  {
    id: 'hijaiyah-catch', mechanic: 'catch', questions: hunt, stages: [1, 2], from: '4-5', color: '#ffd9a8',
    title: t('Tangkap Huruf', 'Catch the Letter'), blurb: t('Tangkap yang kamu dengar', 'Catch what you hear'),
    art: art('<path fill="#fff" d="M42 8h36v32H42z"/><path fill="#ffc93c" d="M24 52h72L84 82H36z"/><path d="M50 22q4 10 14 6" fill="none"/>'),
  },
  {
    id: 'hijaiyah-fly', mechanic: 'fly', questions: flyHunt, stages: [1, 2], from: '4-5', color: '#b5e3f0',
    title: t('Terbang Huruf', 'Letter Flight'), blurb: t('Terbang ke hurufnya', 'Fly to the letter'),
    art: art('<circle cx="60" cy="34" r="28" fill="#fff"/><path fill="#ffc93c" d="M46 68h28l-4 16H50z"/><path d="m40 54 10 14m30-14L70 68" fill="none"/><path d="M46 30q4 16 18 14t10-14" fill="none"/>'),
  },
  {
    id: 'hijaiyah-arrange', mechanic: 'arrange', questions: arrange, stages: [3, 4, 5, 6, 7], from: '4-5', color: '#f7b7c3',
    covers: (item) => LETTERS.some((l) => itemId(l) === item
      && (WORDS.some((w) => w.text.startsWith(l.char)) || QURAN_WORDS.some((w) => baseLetter(w.pieces[0]) === l))),
    title: t('Susun Huruf', 'Build a Word'), blurb: t('Ketuk dari kanan ke kiri', 'Tap from right to left'),
    art: art('<g fill="#fff"><rect x="8" y="26" width="32" height="38" rx="6"/><rect x="44" y="26" width="32" height="38" rx="6"/><rect x="80" y="26" width="32" height="38" rx="6" fill="#ffc93c"/></g><path d="M98 76H30m10-8-10 8 10 8" fill="none"/>'),
  },
];

export const HIJAIYAH_WORLD: World = {
  id: 'hijaiyah', title: t('Dunia Hijaiyah', 'Hijaiyah World'), color: '#c5e8b7',
  art: art('<path fill="#1f5c56" d="M22 74V44q0-30 38-30t38 30v30z"/><path fill="#fff" d="M46 74V52q0-16 14-16t14 16v22z"/>'),
  games: GAMES,
  stages: [
    { id: 1, title: t('Jilid 1: Huruf', 'Stage 1: Letters'), about: t('Kenali 28 huruf', 'Know the 28 letters') },
    { id: 2, title: t('Jilid 2: Harakat', 'Stage 2: Vowels'), about: t('Fathah, kasrah, dhammah', 'Fathah, kasrah, dhammah') },
    { id: 3, title: t('Jilid 3: Sambung', 'Stage 3: Joining'), about: t('Di awal, tengah, akhir', 'Start, middle, end') },
    { id: 4, title: t('Jilid 4: Mad & Tanwin', 'Stage 4: Long vowels'), about: t('Bacaan panjang dan tanwin', 'Long vowels and tanwin') },
    { id: 5, title: t('Jilid 5: Sukun', 'Stage 5: Sukun'), about: t('Huruf mati', 'Letters without a vowel') },
    { id: 6, title: t('Jilid 6: Tasydid', 'Stage 6: Tasydid'), about: t('Huruf ganda', 'Doubled letters') },
    { id: 7, title: t('Jilid 7: Kata panjang', 'Stage 7: Long words'), about: t('Kata lima sampai tujuh huruf', 'Words of five to seven letters') },
    { id: 8, title: t('Jilid 8: Ayat pendek', 'Stage 8: Short verses'), about: t('Susun ayat surah pendek', 'Verses of the short surahs') },
    { id: 9, title: t('Jilid 9: Tajwid', 'Stage 9: Tajwid'), about: t('Ghunnah, qalqalah, hukum nun mati', 'Ghunnah, qalqalah, rules of nun') },
  ],
  groups: { 1: t('Alif sampai Ro', 'Alif to Ro'), 2: t('Zai sampai Ghoin', 'Zai to Ghoin'), 3: t('Fa sampai Ya', 'Fa to Ya') },
  items: LETTERS.map((l) => ({
    id: itemId(l), group: String(l.tier), name: t(l.name, l.name), glyph: l.char,
    about: t(`Huruf ${l.name}.`, `The letter ${l.name}.`),
    fact: l.joins ? t('Bisa disambung ke huruf sesudahnya.', 'It joins to the letter after it.')
      : t('Tidak disambung ke huruf sesudahnya.', 'It does not join to the letter after it.'),
    trivia: letterTrivia(l),
  })),
};
