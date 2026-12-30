import type { Lang } from '../core/i18n';
import type { Band } from '../core/session';
import type { LevelSpec } from '../themes/levels';
import type { Game } from '../themes/types';

/** What a board can ask of the page around it. */
export interface GameHost {
  lang: Lang;
  band: Band;
  game: Game;
  spec: LevelSpec;
  /** Shows the instruction above the board and reads it aloud. */
  prompt(text: string, picture?: string, clip?: string, voice?: Lang): void;
  say(text: string, clip?: string, voice?: Lang): void;
  /** Returns the current streak. `bonus` adds coins. */
  right(bonus?: number): number;
  /** Takes a heart. False when none are left. */
  wrong(): boolean;
  stamp(code: string): void;
  /** Share of the answering time left, or null when there is no timer. */
  time(left: number | null): void;
  finish(): void;
}
