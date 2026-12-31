import type { Lang } from '../core/i18n';
import type { Glyph, Hunt, Maze, Mission } from '../core/mission';
import type { Pair, Pic, Question } from '../core/question';
import type { Text } from '../core/i18n';
import type { Band } from '../core/session';
import type { LevelSpec } from './levels';

export type Mechanic = 'quiz' | 'memory' | 'painter' | 'catch' | 'fly' | 'guess' | 'arrange' | 'drag' | 'trace' | 'join' | 'run' | 'explore' | 'maze';

export interface Game {
  /** Unique across worlds; stars are saved under it. */
  id: string;
  mechanic: Mechanic;
  kind?: 'capital' | 'map' | 'order' | 'odd' | 'line' | 'think';
  title: Text;
  blurb: Text;
  /** Set for games chosen by stage of study rather than by age. */
  stages?: number[];
  /** Youngest age band that can play; some games need reading. */
  from: Band;
  color: string;
  art: string;
  questions?: (spec: LevelSpec) => Question[];
  pairs?: (spec: LevelSpec) => Pair[];
  /** Things to do by hand, for the games that are not questions. */
  missions?: (spec: LevelSpec) => Mission[];
  /** The language this game speaks, when it is not the language of the page. */
  voice?: Lang;
  /** Fields to cross by a rule. */
  mazes?: (spec: LevelSpec) => Maze[];
  /** Places to search. */
  hunts?: (spec: LevelSpec) => Hunt[];
  /** Shapes to trace. */
  glyphs?: (spec: LevelSpec) => Glyph[];
  /** Limits which collection items this game can mark. */
  covers?: (item: string) => boolean;
}

/** Something to collect in the passport. */
export interface Item {
  id: string;
  group: string;
  name: Text;
  picture?: Pic;
  /** Shown in place of a picture. */
  glyph?: string;
  /** A sentence about it, such as its capital or home. */
  about: Text;
  fact: Text;
  /** More to know, shown in the stamp gallery after the fact. */
  trivia?: Text[];
}

export interface Stage { id: number; title: Text; about: Text }

export interface World {
  /** The tale told along the adventure path, a line for each stretch of the way. */
  story?: Text[];
  /** A world with stages asks for one instead of an age. */
  stages?: Stage[];
  id: string;
  title: Text;
  color: string;
  art: string;
  games: Game[];
  items: Item[];
  /** Headings for the passport, in order. */
  groups: Record<string, Text>;
}
