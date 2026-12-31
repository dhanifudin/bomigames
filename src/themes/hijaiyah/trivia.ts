import { t, type Text } from '../../core/i18n';
import { ALIKE, LETTERS, WORDS, byId, shape, type Letter } from './data';

type Dots = [count: 0 | 1 | 2 | 3, place: 'above' | 'below' | 'none'];

/** The dots of each letter as it stands alone. */
export const DOTS: Record<string, Dots> = {
  alif: [0, 'none'], ba: [1, 'below'], ta: [2, 'above'], tsa: [3, 'above'], jim: [1, 'below'], hha: [0, 'none'], kho: [1, 'above'],
  dal: [0, 'none'], dzal: [1, 'above'], ro: [0, 'none'], zai: [1, 'above'], sin: [0, 'none'], syin: [3, 'above'], shod: [0, 'none'],
  dhod: [1, 'above'], tho: [0, 'none'], zho: [1, 'above'], ain: [0, 'none'], ghoin: [1, 'above'], fa: [1, 'above'], qof: [2, 'above'],
  kaf: [0, 'none'], lam: [0, 'none'], mim: [0, 'none'], nun: [1, 'above'], wau: [0, 'none'], hah: [0, 'none'], ya: [2, 'below'],
};

const COUNT = { id: ['', 'satu', 'dua', 'tiga'], en: ['', 'one dot', 'two dots', 'three dots'] };

function dots(l: Letter): Text {
  const [count, place] = DOTS[l.id];
  if (!count) return t('Huruf ini tidak punya titik.', 'This letter has no dots.');
  return t(
    `Titiknya ${COUNT.id[count]}, di ${place === 'above' ? 'atas' : 'bawah'}.`,
    `It has ${COUNT.en[count]}, ${place === 'above' ? 'above' : 'below'}.`,
  );
}

const list = (names: string[], and: string): string =>
  (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`);

/** More to know about a letter: its place and dots, its lookalikes, its joined shapes, and a word it is in. */
export function letterTrivia(l: Letter): Text[] {
  const place = LETTERS.indexOf(l) + 1;
  const lines: Text[] = [
    t(`Huruf ke-${place} dari ${LETTERS.length} huruf hijaiyah. ${dots(l).id}`, `Letter ${place} of the ${LETTERS.length} Hijaiyah letters. ${dots(l).en}`),
  ];
  const alike = ALIKE.find((group) => group.includes(l.id))?.filter((id) => id !== l.id).map((id) => byId(id).name);
  if (alike) lines.push(t(`Bentuknya mirip ${list(alike, 'dan')}. Perhatikan titiknya!`, `It looks like ${list(alike, 'and')}. Watch the dots!`));
  lines.push(l.joins
    ? t(`Di awal kata ${shape(l, 'start')}, di tengah ${shape(l, 'middle')}, di akhir ${shape(l, 'end')}.`,
      `At the start of a word ${shape(l, 'start')}, in the middle ${shape(l, 'middle')}, at the end ${shape(l, 'end')}.`)
    : t(`Sesudah huruf lain bentuknya ${shape(l, 'end')}.`, `After another letter it looks like ${shape(l, 'end')}.`));
  // A word that starts with the letter shows it best; failing that, one that has it.
  const word = WORDS.find((w) => w.text.startsWith(l.char)) ?? WORDS.find((w) => w.text.includes(l.char));
  if (word) lines.push(t(`Ada di kata ${word.text}, artinya ${word.meaning.id}.`, `It is in the word ${word.text}, which means ${word.meaning.en}.`));
  return lines;
}
