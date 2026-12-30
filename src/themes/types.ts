import type { Pair, Pic, Question } from '../core/question';
import type { Text } from '../core/i18n';
import type { Band } from '../core/session';
import type { LevelSpec } from './levels';

export type Mechanic = 'quiz' | 'memory' | 'painter' | 'catch' | 'fly' | 'guess';

export interface Game {
  /** Unique across worlds; stars are saved under it. */
  id: string;
  mechanic: Mechanic;
  kind?: 'capital' | 'map';
  title: Text;
  blurb: Text;
  /** Youngest age band that can play; some games need reading. */
  from: Band;
  color: string;
  art: string;
  questions?: (spec: LevelSpec) => Question[];
  pairs?: (spec: LevelSpec) => Pair[];
  /** Limits which collection items this game can mark. */
  covers?: (item: string) => boolean;
}

/** Something to collect in the passport. */
export interface Item {
  id: string;
  group: string;
  name: Text;
  picture: Pic;
  /** A sentence about it, such as its capital or home. */
  about: Text;
  fact: Text;
}

export interface World {
  id: string;
  title: Text;
  color: string;
  art: string;
  games: Game[];
  items: Item[];
  /** Headings for the passport, in order. */
  groups: Record<string, Text>;
}
