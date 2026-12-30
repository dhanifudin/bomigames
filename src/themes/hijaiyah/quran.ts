import { byChar, type Letter } from './data';
import more from './more.json';
import source from './words.json';

/** A word of the Quran, text copied unchanged from Tanzil (tanzil.net, CC BY 3.0). */
export interface QuranWord {
  /** Surah, verse and word number. */
  ref: string;
  /** 4 long vowels and tanwin, 5 sukun, 6 tasydid. */
  stage: number;
  text: string;
  /** Each letter with its marks. */
  pieces: string[];
}

/** Stages 4 to 6 from the first list; the longer words of stage 7 from the second. */
export const QURAN_WORDS: QuranWord[] = [...source.words, ...more.long];

/** A short verse, word by word, each with the number of its recording. */
export interface Verse { ref: string; words: { ref: string; text: string }[] }
export const VERSES: Verse[] = more.verses;

export type TajwidRule = 'ghunnah' | 'qalqalah' | 'izhar' | 'ikhfa' | 'iqlab';
/** Words that show exactly one rule of tajwid, found by scripts/hijaiyah-more.py. */
export const TAJWID = more.tajwid as { ref: string; rule: TajwidRule; text: string }[];

/** The taught letter a written one stands for; alif also carries the hamza. */
export const baseLetter = (piece: string): Letter => byChar('أإ'.includes(piece[0]) ? 'ا' : piece[0]);
