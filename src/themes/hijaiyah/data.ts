/** The 28 letters, in the order of the alphabet. */
export interface Letter {
  id: string;
  char: string;
  name: string;
  /** 1 the first letters taught, 3 the last. */
  tier: 1 | 2 | 3;
  /** Whether it joins to the letter that follows it. */
  joins: boolean;
}

const letter = (id: string, char: string, name: string, tier: Letter['tier'], joins = true): Letter =>
  ({ id, char, name, tier, joins });

export const LETTERS: Letter[] = [
  letter('alif', 'ا', 'Alif', 1, false), letter('ba', 'ب', 'Ba', 1), letter('ta', 'ت', 'Ta', 1), letter('tsa', 'ث', 'Tsa', 1),
  letter('jim', 'ج', 'Jim', 1), letter('hha', 'ح', 'Ha', 1), letter('kho', 'خ', 'Kho', 1), letter('dal', 'د', 'Dal', 1, false),
  letter('dzal', 'ذ', 'Dzal', 1, false), letter('ro', 'ر', 'Ro', 1, false),
  letter('zai', 'ز', 'Zai', 2, false), letter('sin', 'س', 'Sin', 2), letter('syin', 'ش', 'Syin', 2), letter('shod', 'ص', 'Shod', 2),
  letter('dhod', 'ض', 'Dhod', 2), letter('tho', 'ط', 'Tho', 2), letter('zho', 'ظ', 'Zho', 2), letter('ain', 'ع', "'Ain", 2),
  letter('ghoin', 'غ', 'Ghoin', 2),
  letter('fa', 'ف', 'Fa', 3), letter('qof', 'ق', 'Qof', 3), letter('kaf', 'ك', 'Kaf', 3), letter('lam', 'ل', 'Lam', 3),
  letter('mim', 'م', 'Mim', 3), letter('nun', 'ن', 'Nun', 3), letter('wau', 'و', 'Wau', 3, false), letter('hah', 'ه', 'Ha besar', 3),
  letter('ya', 'ي', 'Ya', 3),
];

export const byId = (id: string): Letter => LETTERS.find((l) => l.id === id)!;
export const byChar = (char: string): Letter => LETTERS.find((l) => l.char === char)!;

/** Passport and mark names are shared with other worlds, so letters carry a prefix. */
export const itemId = (l: Letter): string => `hj-${l.id}`;

/** Shapes that differ only by dots or a small stroke. */
export const ALIKE: string[][] = [
  ['ba', 'ta', 'tsa', 'nun', 'ya'], ['jim', 'hha', 'kho'], ['dal', 'dzal'], ['ro', 'zai'], ['sin', 'syin'],
  ['shod', 'dhod'], ['tho', 'zho'], ['ain', 'ghoin'], ['fa', 'qof'],
];

export type Harakat = 'a' | 'i' | 'u';
export const HARAKAT: Record<Harakat, { mark: string; name: string }> = {
  a: { mark: '\u064E', name: 'fathah' },
  i: { mark: '\u0650', name: 'kasrah' },
  u: { mark: '\u064F', name: 'dhammah' },
};

export type Position = 'start' | 'middle' | 'end';

/** A stroke that stands for the neighbouring letters. */
const JOIN = '\u0640';

/** The positions that look different from the letter on its own. */
export const positions = (l: Letter): Position[] => (l.joins ? ['start', 'middle', 'end'] : ['end']);

export const shape = (l: Letter, at: Position): string =>
  `${at === 'start' ? '' : JOIN}${l.char}${at === 'end' ? '' : JOIN}`;

/** Everyday words without vowel marks, for building. All are letters taught here. */
export const WORDS: { text: string; meaning: { id: string; en: string } }[] = [
  ['يد', 'tangan', 'hand'], ['فم', 'mulut', 'mouth'], ['رب', 'Tuhan', 'Lord'], ['من', 'dari', 'from'],
  ['باب', 'pintu', 'door'], ['بيت', 'rumah', 'house'], ['ولد', 'anak', 'child'], ['نور', 'cahaya', 'light'],
  ['قلم', 'pena', 'pen'], ['علم', 'ilmu', 'knowledge'], ['شمس', 'matahari', 'sun'], ['قمر', 'bulan', 'moon'],
  ['جبل', 'gunung', 'mountain'], ['بحر', 'laut', 'sea'], ['سمك', 'ikan', 'fish'], ['لبن', 'susu', 'milk'],
  ['كتب', 'menulis', 'to write'], ['درس', 'pelajaran', 'lesson'], ['قلب', 'hati', 'heart'], ['صبر', 'sabar', 'patience'],
  ['عسل', 'madu', 'honey'], ['نجم', 'bintang', 'star'], ['حمد', 'pujian', 'praise'], ['خلق', 'ciptaan', 'creation'],
  ['كتاب', 'buku', 'book'], ['مسجد', 'masjid', 'mosque'], ['رسول', 'rasul', 'messenger'], ['جميل', 'indah', 'beautiful'],
  ['كبير', 'besar', 'big'], ['صغير', 'kecil', 'small'],
].map(([text, id, en]) => ({ text, meaning: { id, en } }));
