import { FLAG_SHAPES } from '../games/painter/shapes';
import { canPlay, GAMES, type Game } from '../themes/countries/levels';
import type { Band } from './session';

/** Games that can put a mark on this country. Painter only has the simple flags. */
export const gamesFor = (code: string): Game[] => GAMES.filter((g) => g.id !== 'flag-painter' || code in FLAG_SHAPES);

/** Marks still needed for gold, counting only games this age can open. */
export const missingForGold = (marks: readonly string[], code: string, band: Band | null): Game[] =>
  gamesFor(code).filter((g) => canPlay(g, band ?? '8-10') && !marks.includes(g.id));

export const isGold = (marks: readonly string[], code: string, band: Band | null): boolean =>
  missingForGold(marks, code, band).length === 0;
