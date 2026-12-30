import { t, type Text } from '../../core/i18n';
import type { Choice, Face, Pair, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers, drawPairs } from '../../core/round';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import {
  ALIKE, byChar, HARAKAT, itemId, LETTERS, positions, shape, WORDS, type Harakat, type Letter, type Position,
} from './data';
import { nameClip, soundClip } from './sounds';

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

function questions(spec: LevelSpec): Question[] {
  if (spec.stage === 2) return hearSound(spec);
  if (spec.stage === 3) return findShape(spec);
  return hearName(spec);
}

/**
 * Early levels pair two cards that look the same and say their sound. Later ones
 * pair a letter with its sound, or in the shapes stage, with its joined shape.
 */
function pairs(spec: LevelSpec): Pair[] {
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
function arrange(spec: LevelSpec): Question[] {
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

const STAGE_IDS = [1, 2, 3];

const GAMES: Game[] = [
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
    id: 'hijaiyah-arrange', mechanic: 'arrange', questions: arrange, stages: [3], from: '4-5', color: '#f7b7c3',
    covers: (item) => LETTERS.some((l) => itemId(l) === item && WORDS.some((w) => w.text.startsWith(l.char))),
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
  ],
  groups: { 1: t('Alif sampai Ro', 'Alif to Ro'), 2: t('Zai sampai Ghoin', 'Zai to Ghoin'), 3: t('Fa sampai Ya', 'Fa to Ya') },
  items: LETTERS.map((l) => ({
    id: itemId(l), group: String(l.tier), name: t(l.name, l.name), glyph: l.char,
    about: t(`Huruf ${l.name}.`, `The letter ${l.name}.`),
    fact: l.joins ? t('Bisa disambung ke huruf sesudahnya.', 'It joins to the letter after it.')
      : t('Tidak disambung ke huruf sesudahnya.', 'It does not join to the letter after it.'),
  })),
};
