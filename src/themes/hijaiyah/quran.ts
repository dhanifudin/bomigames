import { byChar, type Letter } from './data';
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

export const QURAN_WORDS: QuranWord[] = source.words;

/** The taught letter a written one stands for; alif also carries the hamza. */
export const baseLetter = (piece: string): Letter => byChar('أإ'.includes(piece[0]) ? 'ا' : piece[0]);
