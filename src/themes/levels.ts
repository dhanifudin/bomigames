import { timerFor, type Band } from '../core/session';
import { LEVEL_COUNT } from './ids';
import type { Game } from './types';

/** What a level adds, shown on the map and announced before play. */
export type Twist =
  | 'more' | 'new' | 'alike' | 'hide' | 'reverse' | 'swap' | 'shell' | 'boss'
  | 'preview' | 'noPreview' | 'pairs' | 'missSwap' | 'tries'
  | 'voice' | 'neighbours' | 'backwards'
  | 'litThree' | 'litAll' | 'unlit' | 'noFlag' | 'small' | 'world';

export interface LevelSpec {
  level: number;
  twist?: Twist;
  /** Questions, memory pairs or flags to paint. */
  count: number;
  choices: number;
  boss: boolean;
  /** Newest group of countries or animals in play: 1 familiar, 3 all. */
  tier: 1 | 2 | 3;
  /** Which distractors to favour among things that look alike. */
  lookalikes: 'avoid' | 'any' | 'prefer';
  /** Memory pairs a flag with a written name. */
  names: boolean;
  /** Seconds the answers show before turning face down; 0 keeps them up. */
  hideAfter: number;
  /** Times hidden cards trade places. */
  shuffles: number;
  /** Cards keep trading places while the player looks. */
  drift: boolean;
  /** Capital questions ask for the country instead. */
  reverse: boolean;
  /** Seconds all memory cards show at the start. */
  preview: number;
  /** A miss in memory makes two cards trade places. */
  missSwap: boolean;
  /** Pairs of cards that may be turned; 0 means no limit. */
  tries: number;
  /** Hints are heard and read, without pictures. */
  voiceOnly: boolean;
  /** The hardest hint comes first. */
  backwards: boolean;
  /** Countries lit on the map: a number of them, -1 the whole continent, 0 none. */
  places: number;
  /** The map question names the country without showing its flag. */
  noFlag: boolean;
  /** Ask for small countries. */
  small: boolean;
  /** Map shows the whole world instead of one continent. */
  world: boolean;
  /** Wrong paints offered next to the right ones. */
  decoys: number;
  /** Seconds the model flag stays visible: 0 never, Infinity always. */
  peek: number;
  seconds: number;
  /** Seconds for a falling thing to cross the board. */
  speed: number;
  /** A guessing game gives the harder last clue. */
  tricky: boolean;
}

export { LEVEL_COUNT };

/** One value per level, per age band. */
type Ladder = Record<Band, number[]>;

const same = (steps: number[]): Ladder => ({ '4-5': steps, '6-7': steps, '8-10': steps });

const QUESTIONS: Ladder = {
  '4-5': [4, 5, 5, 6, 6, 7, 7, 8],
  '6-7': [5, 5, 6, 6, 7, 7, 8, 10],
  '8-10': [5, 6, 6, 7, 8, 9, 10, 12],
};
/** Answer cards in the tap games. */
const CARDS: Ladder = {
  '4-5': [2, 3, 3, 3, 3, 3, 3, 4],
  '6-7': [2, 3, 3, 4, 4, 4, 4, 5],
  '8-10': [3, 4, 4, 5, 5, 5, 6, 6],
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
const PAIRS = same([3, 4, 4, 4, 5, 5, 6, 8]);
const PAINT_FLAGS: Ladder = {
  '4-5': [1, 2, 2, 3, 3, 4, 4, 5],
  '6-7': [2, 2, 3, 3, 4, 4, 5, 6],
  '8-10': [2, 3, 4, 5, 5, 6, 7, 8],
};
const SPEED: Ladder = {
  '4-5': [7, 6.5, 6.5, 6, 6, 5.5, 5.5, 5],
  '6-7': [6, 5.5, 5, 5, 4.5, 4.5, 4, 4],
  '8-10': [5, 4.5, 4, 4, 3.5, 3.5, 3, 3],
};
/** Animals on the board of a guessing game. */
const SUSPECTS: Ladder = {
  '4-5': [4, 6, 6, 8, 8, 8, 8, 9],
  '6-7': [4, 6, 6, 8, 8, 9, 9, 10],
  '8-10': [6, 8, 8, 10, 10, 10, 10, 12],
};
const DECOYS = [1, 1, 2, 2, 2, 3, 3, 3];
const PEEK: Ladder = {
  '4-5': Array<number>(LEVEL_COUNT).fill(Infinity),
  '6-7': [Infinity, Infinity, 6, 5, 4, 4, 3, 3],
  '8-10': [4, 3, 3, 0, 0, 0, 0, 0],
};

/** How long younger and older players get to look. */
const LOOK: Record<Band, { hide: number; preview: [number, number]; swaps: number; tries: number }> = {
  '4-5': { hide: 5, preview: [5, 3], swaps: 1, tries: 3 },
  '6-7': { hide: 4, preview: [4, 2.5], swaps: 2, tries: 2.5 },
  '8-10': { hide: 3, preview: [3, 2], swaps: 3, tries: 2 },
};

// One new thing per level: learn it, then combine it.
const TAP: (Twist | undefined)[] = [undefined, 'more', 'new', 'alike', 'hide', 'swap', 'shell', 'boss'];
const MEMORY: Twist[] = ['preview', 'pairs', 'noPreview', 'alike', 'pairs', 'missSwap', 'tries', 'boss'];
const GUESS: (Twist | undefined)[] = [undefined, 'more', 'new', 'more', 'voice', 'neighbours', 'backwards', 'boss'];
const MAP: (Twist | undefined)[] = [undefined, 'litThree', 'litAll', 'unlit', 'noFlag', 'small', 'world', 'boss'];

export function levelSpec(game: Pick<Game, 'mechanic' | 'kind'>, level: number, band: Band): LevelSpec {
  const i = level - 1;
  const look = LOOK[band];
  const boss = level === LEVEL_COUNT;
  const spec: LevelSpec = {
    level, boss, count: QUESTIONS[band][i], choices: FLAG_CHOICES[band][i],
    tier: level <= 2 ? 1 : level <= 5 ? 2 : 3,
    lookalikes: level <= 3 ? 'avoid' : level >= 6 ? 'prefer' : 'any',
    names: false, hideAfter: 0, shuffles: 0, drift: false, reverse: false, preview: 0, missSwap: false, tries: 0,
    voiceOnly: false, backwards: false, places: 0, noFlag: false, small: false, world: false,
    decoys: 0, peek: 0, seconds: timerFor(band, level), speed: SPEED[band][i], tricky: false,
    twist: boss ? 'boss' : undefined,
  };
  const similar = level >= 4 ? 'prefer' : 'avoid';

  if (game.mechanic === 'memory') {
    const count = PAIRS[band][i];
    return {
      ...spec, twist: MEMORY[i], count, lookalikes: similar, names: band === '8-10' && level >= 5,
      preview: level <= 2 ? look.preview[i] : 0, missSwap: level >= 6,
      tries: level >= 7 ? Math.ceil(count * look.tries) : 0, seconds: 0,
    };
  }
  if (game.mechanic === 'painter') return { ...spec, count: PAINT_FLAGS[band][i], decoys: DECOYS[i], peek: PEEK[band][i], seconds: 0 };
  // Falling things set their own pace; there is no answer timer on top.
  if (game.mechanic === 'catch') return { ...spec, seconds: 0 };
  // Hints take time to hear; a quick guess earns coins instead.
  if (game.mechanic === 'guess') {
    return {
      ...spec, twist: GUESS[i], choices: SUSPECTS[band][i], count: Math.min(spec.count, 8),
      lookalikes: level >= 6 ? 'prefer' : 'any', voiceOnly: level >= 5, backwards: level >= 7,
      tricky: band === '8-10' || (band === '6-7' && level >= 5), seconds: 0,
    };
  }
  // Four gates is as many as fit side by side on a phone.
  if (game.mechanic === 'fly') {
    const choices = game.kind === 'capital' ? CAPITAL_CHOICES[band][i] : FLAG_CHOICES[band][i];
    return { ...spec, choices: Math.min(choices, 4), seconds: 0 };
  }
  if (game.kind === 'map') {
    return {
      ...spec, twist: MAP[i],
      places: level === 1 ? 2 : level === 2 ? 3 : level === 3 ? -1 : 0,
      noFlag: level >= 5,
      small: level === 6 || boss,
      world: level >= 7,
      // Finding a place takes longer than picking a card.
      seconds: spec.seconds && spec.seconds + 5,
    };
  }
  const reverse = game.kind === 'capital' && level === 5;
  const hidden = (level === 5 && !reverse) || level >= 7;
  return {
    ...spec, twist: reverse ? 'reverse' : TAP[i], choices: CARDS[band][i], lookalikes: similar, reverse,
    hideAfter: hidden ? look.hide : 0,
    drift: level === 6,
    shuffles: level >= 7 ? look.swaps + (boss ? 1 : 0) : 0,
  };
}
