import { timerFor, type Band } from '../core/session';
import { LEVEL_COUNT } from './ids';
import type { Game } from './types';

/** What a level adds, shown on the map and announced before play. */
export type Twist =
  | 'more' | 'new' | 'alike' | 'hide' | 'reverse' | 'swap' | 'shell' | 'boss'
  | 'preview' | 'noPreview' | 'pairs' | 'missSwap' | 'tries'
  | 'voice' | 'neighbours' | 'backwards' | 'threeLetters' | 'spare' | 'fourLetters' | 'peekWord'
  | 'orderMore' | 'orderNoNames' | 'lineMore' | 'lineBack' | 'twoStep' | 'bins' | 'blind' | 'faintGuide' | 'fromMemory' | 'rocks' | 'sprint' | 'regrow' | 'bigger' | 'orderBack'
  | 'two' | 'stones' | 'faster' | 'wind' | 'catchTwo' | 'clouds' | 'drift' | 'blindGates'
  | 'colours' | 'model' | 'stripes' | 'manyColours' | 'memory'
  | 'litThree' | 'litAll' | 'unlit' | 'noFlag' | 'small' | 'world';

export interface LevelSpec {
  level: number;
  /** Stage of study, for games chosen by stage; otherwise 0. */
  stage: number;
  /** Age the numbers are chosen for. */
  band: Band;
  twist?: Twist;
  /** Questions, memory pairs or flags to paint. */
  count: number;
  choices: number;
  boss: boolean;
  /** The last levels need two steps of thinking. */
  deep: boolean;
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
  /** Cards or gates keep moving while the player looks. */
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
  /** Things to find in each place explored. */
  finds: number;
  /** Rocks to jump between the answers on a running track. */
  rocks: number;
  /** Boards in a level, for games played a board at a time. */
  rounds: number;
  /** How the shape to trace is shown: clearly, faintly, or only for a moment. */
  guide: 'bold' | 'faint' | 'memory';
  /** The share of a shape that must be traced for it to count. */
  cover: number;
  /** Bins to drag into. */
  bins: number;
  /** Wrong paints offered next to the right ones. */
  decoys: number;
  /** Seconds the model flag stays visible: 0 never, Infinity always. */
  peek: number;
  seconds: number;
  /** Seconds for a falling thing to cross the board. */
  speed: number;
  /** How far one thing falls before the next appears, as a share of the board. */
  gap: number;
  /** Every nth falling thing is a stone to avoid; 0 means none. */
  stones: number;
  /** Falling things sway from side to side. */
  wind: boolean;
  /** Right catches needed for one question. */
  need: number;
  /** Basket width, 1 being normal. */
  basket: number;
  /** Clouds to dodge on the way to the gates. */
  clouds: number;
  /** Gates turn blank near the end. */
  gateHide: boolean;
  /** Only flags with three or more areas to paint. */
  threeParts: boolean;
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
/** Gates side by side. */
const GATES: Ladder = {
  '4-5': [2, 3, 3, 3, 3, 3, 3, 4],
  '6-7': [2, 3, 3, 3, 4, 4, 4, 4],
  '8-10': [2, 3, 3, 4, 4, 4, 4, 4],
};
/** Kinds of thing falling in a catching game. */
const FALLING: Ladder = {
  '4-5': [2, 2, 2, 3, 3, 3, 3, 4],
  '6-7': [2, 3, 3, 3, 4, 4, 4, 5],
  '8-10': [3, 3, 4, 4, 5, 5, 5, 6],
};
/** Catching takes longer per question, and the last levels ask for two of each. */
const CATCHES: Ladder = {
  '4-5': [3, 3, 4, 4, 4, 4, 4, 4],
  '6-7': [4, 4, 5, 5, 5, 5, 5, 5],
  '8-10': [4, 5, 5, 6, 6, 6, 6, 6],
};
const PAIRS = same([3, 4, 4, 4, 5, 5, 6, 8]);
/** Flags to paint. There are only so many in each tier, so these stay small. */
const PAINT_FLAGS: Ladder = {
  '4-5': [1, 2, 2, 2, 2, 3, 3, 4],
  '6-7': [1, 2, 3, 3, 3, 4, 4, 5],
  '8-10': [2, 2, 3, 3, 3, 4, 5, 6],
};
const SPEED: Ladder = {
  '4-5': [7, 7, 6.5, 6.5, 5.5, 5.5, 5.5, 5],
  '6-7': [6, 6, 5.5, 5.5, 4.5, 4.5, 4.5, 4],
  '8-10': [5, 5, 4.5, 4.5, 3.5, 3.5, 3.5, 3],
};
/** Animals on the board of a guessing game. */
const SUSPECTS: Ladder = {
  '4-5': [4, 6, 6, 8, 8, 8, 8, 9],
  '6-7': [4, 6, 6, 8, 8, 9, 9, 10],
  '8-10': [6, 8, 8, 10, 10, 10, 10, 12],
};
/** Wrong paints in the palette. */
const DECOYS: Ladder = {
  '4-5': [0, 1, 1, 2, 2, 3, 3, 4],
  '6-7': [0, 2, 2, 2, 2, 4, 4, 5],
  '8-10': [0, 2, 2, 3, 3, 4, 4, 5],
};
/** Seconds the model flag shows. */
const PEEK: Ladder = {
  '4-5': [Infinity, Infinity, Infinity, 8, 8, 8, 4, 3],
  '6-7': [Infinity, Infinity, Infinity, 6, 6, 6, 3, 2],
  '8-10': [Infinity, Infinity, Infinity, 4, 4, 4, 2, 0],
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
const CATCH: (Twist | undefined)[] = [undefined, 'two', 'new', 'stones', 'faster', 'wind', 'catchTwo', 'boss'];
const FLY: (Twist | undefined)[] = [undefined, 'more', 'new', 'clouds', 'faster', 'drift', 'blindGates', 'boss'];
const PAINT: (Twist | undefined)[] = [undefined, 'colours', 'new', 'model', 'stripes', 'manyColours', 'memory', 'boss'];
const MAP: (Twist | undefined)[] = [undefined, 'litThree', 'litAll', 'unlit', 'noFlag', 'small', 'world', 'boss'];

/** Building a word: letters in it, spare letters and seconds the word stays up. */
const BUILD: { twist?: Twist; letters: number; count: number; decoys: number; peek: number }[] = [
  // The word is written out only on the first two levels; after that it is heard.
  { letters: 2, count: 3, decoys: 0, peek: Infinity },
  { twist: 'threeLetters', letters: 3, count: 4, decoys: 0, peek: Infinity },
  { twist: 'peekWord', letters: 3, count: 4, decoys: 0, peek: 0 },
  { twist: 'spare', letters: 3, count: 4, decoys: 1, peek: 0 },
  { twist: 'more', letters: 3, count: 5, decoys: 2, peek: 0 },
  { twist: 'fourLetters', letters: 4, count: 5, decoys: 2, peek: 0 },
  { twist: 'more', letters: 4, count: 6, decoys: 3, peek: 0 },
  { twist: 'boss', letters: 4, count: 6, decoys: 4, peek: 0 },
];

/** Lining up planets: how many to place, per age. The right order is never shown first. */
const ORDER: Record<Band, number[]> = {
  '4-5': [2, 3, 3, 3, 4, 4, 5, 6],
  '6-7': [2, 3, 3, 4, 5, 5, 6, 7],
  '8-10': [3, 4, 4, 5, 6, 6, 7, 8],
};
const ORDER_TWIST: (Twist | undefined)[] = [undefined, 'orderMore', 'new', 'orderNoNames', 'orderMore', 'new', 'orderMore', 'boss'];
const ORDER_COUNT = [3, 3, 3, 4, 4, 4, 5, 5];

/** Lining up by size or from clues. */
const LINE = [2, 3, 3, 4, 4, 5, 5, 5];
const LINE_TWIST: (Twist | undefined)[] = [undefined, 'lineMore', 'new', 'lineMore', 'lineBack', 'lineMore', 'lineBack', 'boss'];

/** Dragging: pieces on the tray, bins to fill and missions in a level. */
const DRAG = {
  pieces: [4, 5, 6, 6, 7, 8, 8, 9],
  bins: [2, 2, 2, 3, 3, 3, 3, 4],
  count: [2, 2, 3, 3, 3, 4, 4, 4],
  twist: [undefined, 'more', 'new', 'bins', 'more', 'new', 'blind', 'boss'] as (Twist | undefined)[],
};

/** Mazes: squares along a side, and mazes in a level. */
const MAZE = {
  size: [3, 4, 4, 4, 5, 5, 5, 6],
  count: [1, 1, 2, 3, 3, 3, 4, 4],
  twist: [undefined, 'bigger', 'new', 'more', 'bigger', 'new', 'more', 'boss'] as (Twist | undefined)[],
};

/** Exploring: things in a place, how many to find, places in a level, and when bushes grow back. */
const EXPLORE = {
  things: [6, 6, 8, 8, 9, 9, 12, 12],
  finds: [2, 2, 3, 3, 3, 4, 4, 4],
  rounds: [1, 2, 2, 2, 3, 3, 3, 3],
  regrow: [Infinity, Infinity, Infinity, Infinity, 3000, 3000, 2200, 1600],
  twist: [undefined, 'more', 'new', 'alike', 'regrow', 'new', 'more', 'boss'] as (Twist | undefined)[],
};

/** Running: seconds to cross the board, answers on the track, and rocks to jump. */
const RUN = {
  speed: [3.4, 3.2, 3.0, 2.8, 2.6, 2.4, 2.2, 2.0],
  choices: [2, 3, 3, 3, 4, 4, 4, 4],
  count: [4, 4, 5, 5, 6, 6, 7, 8],
  rocks: [0, 0, 0, 1, 1, 1, 2, 2],
  twist: [undefined, 'more', 'new', 'rocks', 'more', 'new', 'sprint', 'boss'] as (Twist | undefined)[],
};

/** Joining with lines: pairs on a board, and boards in a level. */
const JOIN = {
  pairs: [3, 3, 4, 4, 4, 5, 6, 6],
  rounds: [1, 2, 2, 2, 3, 3, 3, 4],
  twist: [undefined, 'more', 'pairs', 'more', 'pairs', 'more', 'pairs', 'boss'] as (Twist | undefined)[],
};

/** Tracing: the guide fades, and at the end the shape is written from memory. */
const TRACE = {
  count: [3, 3, 4, 4, 5, 5, 5, 6],
  cover: [0.88, 0.89, 0.9, 0.91, 0.92, 0.93, 0.94, 0.95],
  guide: ['bold', 'bold', 'bold', 'faint', 'faint', 'faint', 'memory', 'memory'] as LevelSpec['guide'][],
  twist: [undefined, 'new', 'more', 'faintGuide', 'more', 'new', 'fromMemory', 'boss'] as (Twist | undefined)[],
};

/** Missions to think about: more answers, newer kinds, then two steps. */
const THINK: Record<Band, number[]> = {
  '4-5': [2, 3, 3, 3, 4, 4, 4, 5],
  '6-7': [2, 3, 3, 3, 4, 4, 4, 5],
  '8-10': [3, 4, 4, 4, 5, 5, 5, 6],
};
const THINK_TWIST: (Twist | undefined)[] = [undefined, 'more', 'new', 'alike', 'more', 'new', 'twoStep', 'boss'];

export function levelSpec(game: Pick<Game, 'mechanic' | 'kind' | 'stages'>, level: number, age: Band, stage = game.stages?.[0] ?? 0): LevelSpec {
  // Study stages are not split by age: everyone gets the same middle numbers and no timer.
  if (game.stages) return { ...aged({ ...game, stages: undefined }, level, '6-7'), stage, seconds: 0, tricky: false };
  return aged(game, level, age);
}

function aged(game: Pick<Game, 'mechanic' | 'kind' | 'stages'>, level: number, band: Band): LevelSpec {
  const i = level - 1;
  const look = LOOK[band];
  const boss = level === LEVEL_COUNT;
  const spec: LevelSpec = {
    level, stage: 0, band, boss, deep: level >= 7, count: QUESTIONS[band][i], choices: CARDS[band][i],
    tier: level <= 2 ? 1 : level <= 5 ? 2 : 3,
    lookalikes: level <= 3 ? 'avoid' : level >= 6 ? 'prefer' : 'any',
    names: false, hideAfter: 0, shuffles: 0, drift: false, reverse: false, preview: 0, missSwap: false, tries: 0,
    voiceOnly: false, backwards: false, places: 0, noFlag: false, small: false, world: false,
    finds: 0, rocks: 0, rounds: 1, guide: 'bold', cover: 0, bins: 0, decoys: 0, peek: 0, seconds: timerFor(band, level), speed: 0, tricky: false,
    gap: 0, stones: 0, wind: false, need: 1, basket: 1, clouds: 0, gateHide: false, threeParts: false,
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
  if (game.kind === 'order') {
    // The youngest are never asked to count backwards.
    const reverse = band !== '4-5' && level === 7;
    return {
      // The youngest never have names to read, so theirs are not taken away.
      ...spec, twist: reverse ? 'orderBack' : band === '4-5' && level === 4 ? undefined : ORDER_TWIST[i], reverse,
      names: band !== '4-5' && level <= 3,
      choices: ORDER[band][i], count: ORDER_COUNT[i], seconds: 0,
    };
  }
  if (game.mechanic === 'maze') {
    return { ...spec, twist: MAZE.twist[i], choices: MAZE.size[i], count: MAZE.count[i], lookalikes: similar, seconds: 0 };
  }
  if (game.mechanic === 'explore') {
    return {
      ...spec, twist: EXPLORE.twist[i], choices: EXPLORE.things[i], finds: EXPLORE.finds[i], rounds: EXPLORE.rounds[i],
      count: EXPLORE.finds[i] * EXPLORE.rounds[i], peek: EXPLORE.regrow[i], lookalikes: similar, seconds: 0,
    };
  }
  if (game.mechanic === 'run') {
    return {
      ...spec, twist: RUN.twist[i], choices: RUN.choices[i], count: RUN.count[i], rocks: RUN.rocks[i],
      speed: RUN.speed[i] + (band === '4-5' ? 0.6 : band === '6-7' ? 0.3 : 0), lookalikes: similar, seconds: 0,
    };
  }
  if (game.mechanic === 'join') {
    return { ...spec, twist: JOIN.twist[i], choices: JOIN.pairs[i], rounds: JOIN.rounds[i], count: JOIN.pairs[i] * JOIN.rounds[i], seconds: 0 };
  }
  if (game.mechanic === 'trace') {
    return { ...spec, twist: TRACE.twist[i], count: TRACE.count[i], guide: TRACE.guide[i], cover: TRACE.cover[i], seconds: 0 };
  }
  if (game.mechanic === 'drag') {
    return { ...spec, twist: DRAG.twist[i], choices: DRAG.pieces[i], bins: DRAG.bins[i], count: DRAG.count[i], lookalikes: similar, seconds: 0 };
  }
  if (game.kind === 'line') {
    return { ...spec, twist: LINE_TWIST[i], choices: LINE[i], count: ORDER_COUNT[i], reverse: level === 5 || level === 7, seconds: 0 };
  }
  if (game.mechanic === 'arrange') {
    const { twist, letters, count, decoys, peek } = BUILD[i];
    return { ...spec, twist, choices: letters, count, decoys, peek, seconds: 0 };
  }
  if (game.mechanic === 'painter') {
    return {
      ...spec, twist: PAINT[i], count: PAINT_FLAGS[band][i], lookalikes: 'any',
      decoys: DECOYS[band][i], peek: PEEK[band][i], threeParts: level >= 5, seconds: 0,
    };
  }
  // Falling and flying set their own pace; there is no answer timer on top.
  const moving = { ...spec, speed: SPEED[band][i], lookalikes: level >= 5 ? 'prefer' as const : 'avoid' as const, seconds: 0 };
  if (game.mechanic === 'catch') {
    return {
      ...moving, twist: CATCH[i], count: CATCHES[band][i], choices: FALLING[band][i],
      gap: level === 1 ? 0.95 : 0.45,
      stones: level >= 4 ? (band === '4-5' ? 4 : 3) : 0,
      wind: level >= 6, need: level >= 7 ? 2 : 1, basket: boss ? 0.75 : 1,
    };
  }
  // Four gates is as many as fit side by side on a phone.
  if (game.mechanic === 'fly') {
    return {
      ...moving, twist: FLY[i], choices: GATES[band][i],
      clouds: boss ? 2 : level >= 4 ? 1 : 0, drift: level >= 6, gateHide: level >= 7,
    };
  }
  // Hints take time to hear; a quick guess earns coins instead.
  if (game.mechanic === 'guess') {
    return {
      ...spec, twist: GUESS[i], choices: SUSPECTS[band][i], count: Math.min(spec.count, 8),
      lookalikes: level >= 6 ? 'prefer' : 'any', voiceOnly: level >= 5, backwards: level >= 7,
      tricky: band === '8-10' || (band === '6-7' && level >= 5), seconds: 0,
    };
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
  // Working something out takes as long as it takes: no timer and no hiding.
  if (game.kind === 'think') {
    return { ...spec, twist: THINK_TWIST[i], choices: THINK[band][i], lookalikes: similar, seconds: 0 };
  }
  // Finding the odd one needs at least two that agree, and time to think.
  if (game.kind === 'odd') {
    const hidden = level === 5 || level >= 7;
    return {
      ...spec, twist: TAP[i], choices: Math.min(CARDS[band][i] + 2, 6), lookalikes: similar, seconds: 0,
      hideAfter: hidden ? look.hide : 0, drift: level === 6, shuffles: level >= 7 ? look.swaps + (boss ? 1 : 0) : 0,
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
