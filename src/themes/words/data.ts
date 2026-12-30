/** Everyday words with a picture, in Indonesian and English. Shared by both language worlds. */
import type { Pic } from '../../core/question';

const files = import.meta.glob(
  '/node_modules/openmoji/color/svg/{1F408,1F415,1F41F,1F426,1F404,1F414,1F418,1F40E,1F986,1F34E,1F34C,1F95B,1F35E,1F95A,1F4D6,26BD,1F697,1F3E0,1F452,1F45F,1FA91,1F6AA,1F511,2602,1F6B2,26F5,270F,1F337,1F333,2600,1F319,2B50,26F0,1F327,1F525,1F441,270B,1F9B7,1F9B6}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

export type Kind = 'animal' | 'food' | 'thing' | 'nature' | 'body';

export interface Word {
  /** The English word, which is also its id. */
  en: string;
  id: string;
  /** The Indonesian word in syllables. */
  syllables: string[];
  kind: Kind;
  picture: Pic;
}

export const WORDS: Word[] = ([
  ['1F408', 'ku-cing', 'cat', 'animal'], ['1F415', 'an-jing', 'dog', 'animal'], ['1F41F', 'i-kan', 'fish', 'animal'],
  ['1F426', 'bu-rung', 'bird', 'animal'], ['1F404', 'sa-pi', 'cow', 'animal'], ['1F414', 'a-yam', 'chicken', 'animal'],
  ['1F418', 'ga-jah', 'elephant', 'animal'], ['1F40E', 'ku-da', 'horse', 'animal'], ['1F986', 'be-bek', 'duck', 'animal'],
  ['1F34E', 'a-pel', 'apple', 'food'], ['1F34C', 'pi-sang', 'banana', 'food'], ['1F95B', 'su-su', 'milk', 'food'],
  ['1F35E', 'ro-ti', 'bread', 'food'], ['1F95A', 'te-lur', 'egg', 'food'],
  ['1F4D6', 'bu-ku', 'book', 'thing'], ['26BD', 'bo-la', 'ball', 'thing'], ['1F697', 'mo-bil', 'car', 'thing'],
  ['1F3E0', 'ru-mah', 'house', 'thing'], ['1F452', 'to-pi', 'hat', 'thing'], ['1F45F', 'se-pa-tu', 'shoe', 'thing'],
  ['1FA91', 'kur-si', 'chair', 'thing'], ['1F6AA', 'pin-tu', 'door', 'thing'], ['1F511', 'kun-ci', 'key', 'thing'],
  ['2602', 'pa-yung', 'umbrella', 'thing'], ['1F6B2', 'se-pe-da', 'bicycle', 'thing'], ['26F5', 'pe-ra-hu', 'boat', 'thing'],
  ['270F', 'pen-sil', 'pencil', 'thing'],
  ['1F337', 'bu-nga', 'flower', 'nature'], ['1F333', 'po-hon', 'tree', 'nature'], ['2600', 'ma-ta-ha-ri', 'sun', 'nature'],
  ['1F319', 'bu-lan', 'moon', 'nature'], ['2B50', 'bin-tang', 'star', 'nature'], ['26F0', 'gu-nung', 'mountain', 'nature'],
  ['1F327', 'hu-jan', 'rain', 'nature'], ['1F525', 'a-pi', 'fire', 'nature'],
  ['1F441', 'ma-ta', 'eye', 'body'], ['270B', 'ta-ngan', 'hand', 'body'], ['1F9B7', 'gi-gi', 'tooth', 'body'], ['1F9B6', 'ka-ki', 'foot', 'body'],
] as [string, string, string, Kind][]).map(([code, split, en, kind]) => ({
  en, id: split.replaceAll('-', ''), syllables: split.split('-'), kind,
  picture: { src: files[`/node_modules/openmoji/color/svg/${code}.svg`], w: 360, h: 360 },
}));

/** Short words come first: 1 up to four letters, 2 up to six, 3 longer. */
export const tierOf = (word: string): 1 | 2 | 3 => (word.length <= 4 ? 1 : word.length <= 6 ? 2 : 3);
