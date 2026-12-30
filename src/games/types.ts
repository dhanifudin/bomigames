import type * as Phaser from 'phaser';
import type { Lang, Text } from '../core/i18n';
import type { Level } from '../core/round';

export interface Result { stamps: string[] }

export interface GameHost {
  lang: Lang;
  level: Level;
  /** Shows the instruction above the board and reads it aloud. */
  prompt(text: string, picture?: string): void;
  say(text: string): void;
  onComplete(result: Result): void;
}

export interface GameDefinition {
  id: string;
  title: Text;
  blurb: Text;
  minAge: number;
  color: string;
  art: string;
  load(): Promise<new (host: GameHost) => Phaser.Scene>;
}
