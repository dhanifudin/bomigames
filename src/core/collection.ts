import { canPlay, worldOfItem } from '../themes';
import type { Game } from '../themes/types';
import type { Band } from './session';

/** Games of the item's world that can put a mark on it. */
export const gamesFor = (item: string): Game[] =>
  worldOfItem(item)?.games.filter((g) => g.covers?.(item) ?? true) ?? [];

/** Marks still needed for gold, counting only games this age can open. */
export const missingForGold = (marks: readonly string[], item: string, band: Band | null): Game[] =>
  gamesFor(item).filter((g) => canPlay(g, band ?? '8-10') && !marks.includes(g.id));

export const isGold = (marks: readonly string[], item: string, band: Band | null): boolean =>
  gamesFor(item).length > 0 && missingForGold(marks, item, band).length === 0;
