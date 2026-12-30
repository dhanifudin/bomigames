import { timerFor, type Band } from '../core/session';
import { LEVEL_COUNT } from './ids';
import type { Game } from './types';

export interface LevelSpec {
  level: number;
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
const SPEED: Ladder = {
  '4-5': [7, 6.5, 6.5, 6, 6, 5.5, 5.5, 5],
  '6-7': [6, 5.5, 5, 5, 4.5, 4.5, 4, 4],
  '8-10': [5, 4.5, 4, 4, 3.5, 3.5, 3, 3],
};
/** Animals on the board of a guessing game. */
const SUSPECTS: Ladder = {
  '4-5': [6, 6, 6, 6, 6, 8, 8, 9],
  '6-7': [6, 6, 8, 8, 9, 9, 10, 10],
  '8-10': [8, 8, 9, 9, 10, 10, 12, 12],
};
const DECOYS = [1, 1, 2, 2, 2, 3, 3, 3];
const PEEK: Ladder = {
  '4-5': Array<number>(LEVEL_COUNT).fill(Infinity),
  '6-7': [Infinity, Infinity, 6, 5, 4, 4, 3, 3],
  '8-10': [4, 3, 3, 0, 0, 0, 0, 0],
};

export function levelSpec(game: Pick<Game, 'mechanic' | 'kind'>, level: number, band: Band): LevelSpec {
  const i = level - 1;
  const spec: LevelSpec = {
    level, count: QUESTIONS[band][i], choices: FLAG_CHOICES[band][i],
    boss: level === LEVEL_COUNT, lookalikes: level <= 3 ? 'avoid' : level >= 6 ? 'prefer' : 'any',
    names: false, highlight: false, world: false, decoys: 0, peek: 0, seconds: timerFor(band, level), speed: SPEED[band][i], tricky: false,
  };
  if (game.mechanic === 'memory') return { ...spec, count: PAIRS[band][i], names: band === '8-10' && level >= 5, seconds: 0 };
  if (game.mechanic === 'painter') return { ...spec, count: PAINT_FLAGS[band][i], decoys: DECOYS[i], peek: PEEK[band][i], seconds: 0 };
  // Hints take time to hear; a quick guess earns coins instead.
  if (game.mechanic === 'guess') {
    return {
      ...spec, choices: SUSPECTS[band][i], count: Math.min(spec.count, 8),
      tricky: band === '8-10' || (band === '6-7' && level >= 5), seconds: 0,
    };
  }
  // Falling things set their own pace; there is no answer timer on top.
  if (game.mechanic === 'catch') return { ...spec, seconds: 0 };
  // Four gates is as many as fit side by side on a phone.
  if (game.mechanic === 'fly') {
    const choices = game.kind === 'capital' ? CAPITAL_CHOICES[band][i] : FLAG_CHOICES[band][i];
    return { ...spec, choices: Math.min(choices, 4), seconds: 0 };
  }
  if (game.kind === 'capital') return { ...spec, choices: CAPITAL_CHOICES[band][i] };
  if (game.kind === 'map') {
    return {
      ...spec,
      highlight: band === '4-5' || level <= (band === '6-7' ? 5 : 2),
      world: band === '8-10' && level >= 6,
      // Finding a place takes longer than picking a card.
      seconds: spec.seconds && spec.seconds + 5,
    };
  }
  return spec;
}
