import { t, type Text } from '../../core/i18n';
import { BANDS, timerFor, type Band } from '../../core/session';

export type GameId = 'flag-match' | 'flag-memory' | 'flag-painter' | 'map-explorer' | 'capital-quiz';

export interface Game {
  id: GameId;
  title: Text;
  blurb: Text;
  /** Youngest age band that can play; capitals need reading. */
  from: Band;
  color: string;
  art: string;
}

const art = (body: string) =>
  `<svg viewBox="0 0 120 90" aria-hidden="true" stroke="#17324d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const GAMES: Game[] = [
  {
    id: 'flag-match', from: '4-5', color: '#ffc93c',
    title: t('Tebak Bendera', 'Flag Match'), blurb: t('Ketuk bendera yang benar', 'Tap the right flag'),
    art: art('<path d="M24 10v72"/><path fill="#e4475b" d="M24 14h72v22H24z"/><path fill="#fff" d="M24 36h72v22H24z"/>'),
  },
  {
    id: 'flag-memory', from: '4-5', color: '#8fd3f4',
    title: t('Kartu Kembar', 'Flag Memory'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: art('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><circle cx="83" cy="44" r="12" fill="#e4475b"/>'),
  },
  {
    id: 'flag-painter', from: '4-5', color: '#ffa8b4',
    title: t('Warnai Bendera', 'Flag Painter'), blurb: t('Warnai dengan warna yang tepat', 'Use the right colors'),
    art: art('<path fill="#fff" d="M12 24h70v48H12z"/><path fill="#1667b7" d="M12 24h23v48H12z"/><path fill="#8fd3f4" d="m70 60 30-48 12 8-30 48z"/><path fill="#e4475b" d="M70 60c-12 2-8 16-20 20 14 8 34 0 32-12z"/>'),
  },
  {
    id: 'map-explorer', from: '4-5', color: '#a8dc8f',
    title: t('Jelajah Peta', 'Map Explorer'), blurb: t('Temukan negara di peta', 'Find countries on the map'),
    art: art('<path fill="#fff" d="m10 20 33-10 34 10 33-10v60L77 80 43 70 10 80z"/><path d="M43 10v60M77 20v60" fill="none"/><path fill="#e4475b" d="M60 58S46 42 46 33a14 14 0 0 1 28 0c0 9-14 25-14 25z"/><circle cx="60" cy="33" r="4" fill="#fff"/>'),
  },
  {
    id: 'capital-quiz', from: '6-7', color: '#c5b6f5',
    title: t('Kuis Ibu Kota', 'Capital Quiz'), blurb: t('Apa ibu kotanya?', 'Name the capital'),
    art: art('<path fill="#fff" d="M20 80V44h20V30l20-20 20 20v14h20v36z"/><path fill="#e4475b" d="M60 10v-6h16v10H60"/><path fill="#8fd3f4" d="M52 80V62h16v18z"/><path d="M14 80h92" fill="none"/>'),
  },
];

export const canPlay = (game: Game, band: Band): boolean => BANDS.indexOf(band) >= BANDS.indexOf(game.from);

export interface LevelSpec {
  game: GameId;
  level: number;
  mechanic: 'quiz' | 'memory' | 'painter';
  kind: 'flag' | 'capital' | 'map';
  /** Questions, memory pairs or flags to paint. */
  count: number;
  choices: number;
  boss: boolean;
  /** Which distractors to favour among flags that look alike. */
  lookalikes: 'avoid' | 'any' | 'prefer';
  /** Memory pairs a flag with a written name. */
  names: boolean;
  /** Map shows which countries are candidates. */
  highlight: boolean;
  /** Map shows the whole world instead of one continent. */
  world: boolean;
  /** Wrong paints offered next to the right ones. */
  decoys: number;
  /** Seconds the model flag stays visible: 0 never, Infinity always. */
  peek: number;
  seconds: number;
}

export const LEVEL_COUNT = 8;

/** One value per level, per age band. */
type Ladder = Record<Band, number[]>;

const same = (steps: number[]): Ladder => ({ '4-5': steps, '6-7': steps, '8-10': steps });

const QUESTIONS: Ladder = {
  '4-5': [4, 5, 5, 6, 6, 7, 7, 8],
  '6-7': [5, 5, 6, 6, 7, 7, 8, 10],
  '8-10': [5, 6, 6, 7, 8, 9, 10, 12],
};
const FLAG_CHOICES: Ladder = {
  '4-5': [2, 2, 2, 3, 3, 3, 4, 4],
  '6-7': [2, 3, 3, 4, 4, 5, 5, 6],
  '8-10': [3, 4, 4, 5, 5, 6, 6, 6],
};
const CAPITAL_CHOICES: Ladder = {
  '4-5': [2, 2, 3, 3, 3, 4, 4, 4],
  '6-7': [2, 2, 3, 3, 3, 4, 4, 4],
  '8-10': [2, 3, 3, 4, 4, 5, 5, 5],
};
const PAIRS = same([3, 3, 4, 4, 5, 6, 7, 8]);
const PAINT_FLAGS: Ladder = {
  '4-5': [1, 2, 2, 3, 3, 4, 4, 5],
  '6-7': [2, 2, 3, 3, 4, 4, 5, 6],
  '8-10': [2, 3, 4, 5, 5, 6, 7, 8],
};
const DECOYS = [1, 1, 2, 2, 2, 3, 3, 3];
const PEEK: Ladder = {
  '4-5': Array<number>(LEVEL_COUNT).fill(Infinity),
  '6-7': [Infinity, Infinity, 6, 5, 4, 4, 3, 3],
  '8-10': [4, 3, 3, 0, 0, 0, 0, 0],
};

export function levelSpec(game: GameId, level: number, band: Band): LevelSpec {
  const i = level - 1;
  const spec: LevelSpec = {
    game, level, mechanic: 'quiz', kind: 'flag', count: QUESTIONS[band][i], choices: FLAG_CHOICES[band][i],
    boss: level === LEVEL_COUNT, lookalikes: level <= 3 ? 'avoid' : level >= 6 ? 'prefer' : 'any',
    names: false, highlight: false, world: false, decoys: 0, peek: 0, seconds: timerFor(band, level),
  };
  switch (game) {
    case 'flag-memory':
      return { ...spec, mechanic: 'memory', count: PAIRS[band][i], names: band === '8-10' && level >= 5, seconds: 0 };
    case 'flag-painter':
      return { ...spec, mechanic: 'painter', count: PAINT_FLAGS[band][i], decoys: DECOYS[i], peek: PEEK[band][i], seconds: 0 };
    case 'map-explorer':
      return {
        ...spec, kind: 'map',
        highlight: band === '4-5' || level <= (band === '6-7' ? 5 : 2),
        world: band === '8-10' && level >= 6,
        // Finding a place takes longer than picking a card.
        seconds: spec.seconds && spec.seconds + 5,
      };
    case 'capital-quiz':
      return { ...spec, kind: 'capital', choices: CAPITAL_CHOICES[band][i] };
    default:
      return spec;
  }
}
