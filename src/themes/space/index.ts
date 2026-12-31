import { t, type Text } from '../../core/i18n';
import type { Mission } from '../../core/mission';
import type { Choice, Pair, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { drawAnswers, drawPairs, makeQuestions } from '../../core/round';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { BODIES, PLANETS, type Body } from './data';
import { SPACE_TRIVIA } from './trivia';

const SUN = BODIES.find((b) => b.id === 'sun')!.picture;

const coded = BODIES.map((b) => ({ code: b.id, tier: b.tier, b }));

const choice = (b: Body): Choice => ({ id: b.id, name: b.name, picture: b.picture });
const named = (b: Body): Text => t(`Yang benar: ${b.name.id}`, `This is ${b.name.en}`);

/** Which one is it: asked by name, and on harder levels by what is special about it. */
function which(spec: LevelSpec, verb?: Text): Question[] {
  const pool = coded.filter((c) => c.tier <= spec.tier);
  const byRiddle = spec.lookalikes === 'prefer';
  return makeQuestions(pool, spec.choices, {
    // There are only ten, so the longest levels ask about all of them.
    answers: drawAnswers(coded, spec.tier, Math.min(spec.count, pool.length)),
    avoidLookalikes: spec.lookalikes === 'avoid', preferLookalikes: byRiddle,
  }).map(({ answer: { b }, choices }) => ({
    item: b.id, answer: b.id, choices: choices.map((c) => choice(c.b)),
    prompt: byRiddle ? b.riddle
      : verb ? t(`${verb.id} ${b.name.id}!`, `${verb.en} ${b.name.en}!`) : t(`Mana ${b.name.id}?`, `Where is ${b.name.en}?`),
    praise: b.name, reveal: named(b),
  }));
}

function guess(spec: LevelSpec): Question[] {
  return drawAnswers(BODIES, spec.tier, Math.min(spec.count, BODIES.filter((b) => b.tier <= spec.tier).length)).map((b) => {
    // Backwards, the hint that settles it comes first.
    const [first, ...rest] = spec.backwards ? [b.hints[2], b.hints[0], b.hints[1]] : b.hints;
    const others = sample(BODIES.filter((o) => o !== b), spec.choices - 1);
    return {
      item: b.id, answer: b.id, choices: shuffle([b, ...others]).map(choice),
      hints: [t(`${first.id}. Siapa aku?`, `${first.en}. Who am I?`), ...rest].map((text) => ({ text })),
      prompt: t('Siapa aku?', 'Who am I?'), praise: b.name, reveal: named(b),
    };
  });
}

/** Line the planets up, counting outwards from the Sun or, late on, back towards it. */
function order(spec: LevelSpec): Question[] {
  // Nearby planets first; the far ones join later.
  const known = PLANETS.filter((p) => p.tier <= spec.tier);
  const pool = known.length >= spec.choices ? known : PLANETS;
  return Array.from({ length: spec.count }, () => {
    const set = sample(pool, spec.choices).sort((a, b) => a.order! - b.order!);
    if (spec.reverse) set.reverse();
    const pieces = set.map((p) => p.id);
    return {
      item: sample(pieces, 1)[0], answer: pieces.join(''), pieces,
      choices: shuffle(set).map(choice), board: { picture: SUN },
      prompt: spec.reverse
        ? t('Urutkan dari yang paling jauh dari Matahari', 'Put them in order, farthest from the Sun first')
        : t('Urutkan dari yang paling dekat Matahari', 'Put them in order, nearest the Sun first'),
      praise: t('Urutannya benar!', 'That is the right order!'),
      reveal: t(set.map((p) => p.name.id).join(', '), set.map((p) => p.name.en).join(', ')),
    };
  });
}

const pairs = (spec: LevelSpec): Pair[] =>
  drawPairs(coded.filter((c) => c.tier <= spec.tier), spec.count, spec.lookalikes === 'prefer')
    .map(({ b }) => ({ id: b.id, name: b.name, picture: b.picture }));

/**
 * Planets to drag into numbered places, counting out from the Sun. Early
 * levels use the nearest planets in a row; later ones any planets, so their
 * order has to be known and not just recited.
 */
function lineUp(spec: LevelSpec): Mission[] {
  const size = Math.min(PLANETS.length, spec.choices - 1);
  return Array.from({ length: spec.count }, (): Mission => {
    const chosen = spec.tier === 1 ? PLANETS.slice(0, size) : sample(PLANETS, size).sort((a, b) => a.order! - b.order!);
    return {
      item: chosen[0].id,
      prompt: t('Urutkan dari yang paling dekat Matahari!', 'Line them up, nearest the Sun first!'),
      bins: chosen.map((_, i) => ({ id: `n${i}`, single: true, label: t(String(i + 1), String(i + 1)) })),
      pieces: shuffle(chosen).map((p) => ({ id: p.id, picture: p.picture, home: `n${chosen.indexOf(p)}` })),
      praise: t(chosen.map((p) => p.name.id).join(', '), chosen.map((p) => p.name.en).join(', ')),
      reveal: t('Coba lagi ya', 'Have another go'),
    };
  });
}

const GAMES: Game[] = [
  {
    id: 'space-build', mechanic: 'drag', missions: lineUp, from: '4-5', color: '#ffd9a8',
    covers: (item) => PLANETS.some((p) => p.id === item),
    title: t('Tata Surya', 'Build the Solar System'), blurb: t('Seret planet ke tempatnya', 'Drag each planet to its place'),
    art: art('<circle cx="4" cy="45" r="24" fill="#ffc93c"/><circle cx="48" cy="45" r="9" fill="#3b9fe0"/><circle cx="96" cy="30" r="12" fill="#e4475b"/><g fill="none"><circle cx="76" cy="62" r="11" stroke-dasharray="5 5"/><path d="M96 44 82 56"/></g>'),
  },
  {
    id: 'space-match', mechanic: 'quiz', questions: (spec) => which(spec), from: '4-5', color: '#ffc93c',
    title: t('Tebak Planet', 'Planet Match'), blurb: t('Ketuk yang benar', 'Tap the right one'),
    art: art('<circle cx="60" cy="45" r="24" fill="#f4811f"/><path d="M22 58C10 70 48 68 76 54s32-30 22-32" fill="none"/>'),
  },
  {
    id: 'space-memory', mechanic: 'memory', pairs, from: '4-5', color: '#8fd3f4',
    title: t('Kartu Planet', 'Planet Memory'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><circle cx="83" cy="44" r="12" fill="#3b9fe0"/>'),
  },
  {
    id: 'space-guess', mechanic: 'guess', questions: guess, from: '4-5', color: '#f7b7c3',
    title: t('Planet Apa Aku?', 'Which Planet Am I?'), blurb: t('Tebak dari petunjuk', 'Guess from the hints'),
    art: art('<circle cx="60" cy="45" r="36" fill="#fff"/><path d="M48 34c0-18 28-16 25 1-2 10-13 9-13 20" fill="none"/><circle cx="60" cy="68" r="3" fill="#17324d"/>'),
  },
  {
    id: 'space-order', mechanic: 'arrange', kind: 'order', questions: order, from: '4-5', color: '#ffd9a8',
    covers: (item) => PLANETS.some((p) => p.id === item),
    title: t('Susun Planet', 'Planet Order'), blurb: t('Urutkan dari Matahari', 'Line them up from the Sun'),
    art: art('<circle cx="4" cy="45" r="24" fill="#ffc93c"/><circle cx="44" cy="45" r="8" fill="#a79c92"/><circle cx="68" cy="45" r="11" fill="#3b9fe0"/><circle cx="100" cy="45" r="15" fill="#d9643c"/>'),
  },
  {
    id: 'space-run', mechanic: 'run', questions: (spec) => which(spec, t('Lompat ke', 'Jump for')), from: '4-5', color: '#c5e8b7',
    title: t('Lari di Bulan', 'Moon Run'), blurb: t('Lompat ke planetnya', 'Jump for the planet'),
    art: art('<path fill="#a8dc8f" d="M0 74h120v16H0z"/><circle cx="34" cy="56" r="16" fill="#ffc93c"/><circle cx="84" cy="24" r="17" fill="#fff"/><path d="M52 44q10-14 18-14M6 74h108" fill="none"/>'),
  },
  {
    id: 'space-fly', mechanic: 'fly', questions: (spec) => which(spec, t('Terbang ke', 'Fly to')), from: '4-5', color: '#b5e3f0',
    title: t('Roket Planet', 'Planet Rocket'), blurb: t('Terbang ke planetnya', 'Fly to the planet'),
    art: art('<path fill="#fff" d="M60 8c18 14 20 36 14 54H46C40 44 42 22 60 8z"/><circle cx="60" cy="34" r="8" fill="#8fd3f4"/><path fill="#e4475b" d="m46 48-14 22h16zm28 0 14 22H72z"/><path fill="#f4811f" d="m50 66 10 18 10-18z"/>'),
  },
];

export const SPACE_WORLD: World = {
  id: 'space', title: t('Dunia Antariksa', 'Space World'), color: '#8fa8e8',
  story: [
    t("Roket Bomi siap meluncur. Tujuan: ujung tata surya!", "Bomi's rocket is ready. Next stop: the edge of the solar system!"),
    t("Bumi sudah jauh di belakang. Planet berikutnya menunggu.", "Earth is far behind. The next planet is waiting."),
    t("Kita melewati planet-planet raksasa!", "We are passing the giant planets!"),
    t("Misi selesai. Kamu astronaut hebat!", "Mission complete. You are a great astronaut!"),
  ],
  art: art('<circle cx="56" cy="46" r="24" fill="#ecd28a"/><path d="M18 60C6 72 44 70 72 56s32-30 22-32" fill="none"/><g fill="#fff"><circle cx="18" cy="18" r="3"/><circle cx="102" cy="68" r="4"/><circle cx="100" cy="12" r="2"/></g>'),
  games: GAMES,
  groups: {
    rocky: t('Planet batuan', 'Rocky planets'),
    giant: t('Planet raksasa', 'Giant planets'),
    other: t('Bintang dan bulan', 'Star and moon'),
  },
  items: BODIES.map((b) => ({
    id: b.id, group: b.group, name: b.name, picture: b.picture, fact: b.fact, trivia: SPACE_TRIVIA[b.id],
    about: b.order
      ? t(`Planet ke-${b.order} dari Matahari.`, `Planet number ${b.order} from the Sun.`)
      : b.hints[1],
  })),
};
