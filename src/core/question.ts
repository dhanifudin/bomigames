import type { Text } from './i18n';

export interface Pic { src: string; w: number; h: number }

export interface Choice {
  id: string;
  /** Shown as the text of the card when there is no picture. */
  name: Text;
  picture?: Pic;
  /** Arabic text drawn large on the card. */
  arabic?: string;
  /** The name is the whole card, written large: a number. */
  big?: boolean;
  /** Words of the Quran: never crossed through. */
  sacred?: boolean;
  /** Also write the name under the picture. */
  caption?: boolean;
}

/** One question, understood by every game type. */
export interface Hint { text: Text; picture?: Pic }

export interface Question {
  /** Collection item this question is about; right answers mark it. */
  item: string;
  prompt: Text;
  /** Shown with the prompt. */
  picture?: Pic;
  /** Arabic text shown with the prompt, or the word to build. */
  arabic?: string;
  /** Recording played as the question. */
  clip?: string;
  /** Drawn above the answers: groups of one picture, some crossed out, and a sum. */
  board?: { groups?: number[]; crossed?: number; picture?: Pic; text?: string; image?: Pic };
  /** Letters to tap in order, for a building game. */
  pieces?: string[];
  answer: string;
  choices: Choice[];
  /** The prompt is shown without the picture. */
  hidePicture?: boolean;
  /** Map countries (ISO numbers) lit for this question. */
  lit?: string[];
  /** Given one at a time in a guessing game. */
  hints?: Hint[];
  /** Read aloud after a right answer. */
  praise: Text;
  /** Read aloud after a wrong one. */
  reveal: Text;
}

/** A thing to pair up in a memory game. */
export interface Pair {
  id: string;
  /** Tells pairs apart when two share an id. */
  key?: string;
  name: Text;
  picture?: Pic;
  /** The two cards, when they differ from a picture and a name. */
  faces?: [Face, Face];
  /** Played when either card is turned. */
  clip?: string;
}

export interface Face { arabic?: string; sound?: boolean; text?: string; dots?: number }
