import { t } from '../../core/i18n';
import { art } from '../art';
import type { Game, World } from '../types';
import { tierOf, WORDS } from './data';
import { building, hunts, itemOf, pairs, running, TONGUES, writing, type Tongue } from './games';

const ART = {
  run: art('<path fill="#a8dc8f" d="M0 74h120v16H0z"/><circle cx="34" cy="56" r="16" fill="#ffc93c"/><circle cx="84" cy="24" r="17" fill="#fff"/><path d="M52 44q10-14 18-14M6 74h108" fill="none"/>'),
  build: art('<g fill="#fff"><rect x="8" y="46" width="32" height="34" rx="7"/><rect x="44" y="46" width="32" height="34" rx="7"/><rect x="80" y="46" width="32" height="34" rx="7" fill="#ffc93c"/></g><rect x="44" y="8" width="32" height="28" rx="7" fill="#8fd3f4"/><path d="M60 36v8" fill="none"/>'),
  join: art('<g fill="#fff"><rect x="10" y="12" width="30" height="26" rx="7"/><rect x="10" y="52" width="30" height="26" rx="7"/><rect x="80" y="12" width="30" height="26" rx="7" fill="#ffc93c"/><rect x="80" y="52" width="30" height="26" rx="7" fill="#ffc93c"/></g><path d="M40 25 80 65M40 65l40-40" fill="none"/>'),
  write: art('<rect x="14" y="14" width="64" height="64" rx="10" fill="#fff"/><path d="M30 66 46 26l16 40M36 52h20" fill="none"/><path fill="#ffc93c" d="m84 18 18 18-30 34-20 4 4-20z"/>'),
  explore: art('<g fill="#5fb760"><circle cx="30" cy="56" r="20"/><circle cx="60" cy="46" r="24"/><circle cx="90" cy="56" r="20"/></g><circle cx="60" cy="48" r="13" fill="#fff"/><path d="m70 58 12 12" fill="none"/>'),
};

function games(tongue: Tongue, id: string): Game[] {
  const voice = tongue.lang;
  const say = tongue.say;
  return [
    {
      id: `${id}-write`, mechanic: 'trace', voice, glyphs: (spec) => writing(tongue, spec), from: '4-5', color: '#ffd9a8', art: ART.write,
      title: say('Tulis Huruf', 'Write Letters'), blurb: say('Tulis dengan jarimu', 'Write with your finger'),
    },
    {
      id: `${id}-run`, mechanic: 'run', voice, questions: (spec) => running(tongue, spec), from: '4-5', color: '#c5e8b7', art: ART.run,
      title: say('Lari Kata', 'Word Run'), blurb: say('Lompat ke jawabannya', 'Jump for the answer'),
    },
    {
      id: `${id}-build`, mechanic: 'drag', voice, missions: (spec) => building(tongue, spec), from: '4-5', color: '#a8dc8f', art: ART.build,
      title: say('Susun Kata', 'Build a Word'), blurb: say('Seret sampai jadi kata', 'Drag to spell the word'),
    },
    {
      id: `${id}-join`, mechanic: 'join', voice, pairs: (spec) => pairs(tongue, spec), from: '6-7', color: '#b7e3f4', art: ART.join,
      title: say('Sambung Kata', 'Join Words'), blurb: say('Tarik garis ke tulisannya', 'Draw a line to the word'),
    },
    {
      id: `${id}-explore`, mechanic: 'explore', voice, hunts: (spec) => hunts(tongue, spec), from: '4-5', color: '#d7efb9', art: ART.explore,
      title: say('Cari di Semak', 'Bush Search'), blurb: say('Buka semak, cari yang cocok', 'Open the bushes and find them'),
    },
  ];
}

function world(tongue: Tongue, id: string, title: World['title'], color: string, picture: string): World {
  const other = tongue.lang === 'id' ? 'en' : 'id';
  return {
    id, title, color, art: picture, games: games(tongue, id),
    groups: { 1: t('Kata pendek', 'Short words'), 2: t('Kata sedang', 'Longer words'), 3: t('Kata panjang', 'Long words') },
    items: WORDS.map((word) => ({
      id: itemOf(tongue, word), group: String(tierOf(word[tongue.lang])), name: t(word[tongue.lang], word[tongue.lang]), picture: word.picture,
      about: tongue.lang === 'id'
        ? t(`Dieja: ${word.syllables.join('-')}.`, `In syllables: ${word.syllables.join('-')}.`)
        : t(`Artinya: ${word[other]}.`, `In Indonesian: ${word[other]}.`),
      fact: tongue.lang === 'id'
        ? t(`Bahasa Inggrisnya: ${word.en}.`, `In English: ${word.en}.`)
        : t(`Kata ini punya ${word.en.length} huruf.`, `This word has ${word.en.length} letters.`),
    })),
  };
}

export const BAHASA_WORLD: World = {
  ...world(TONGUES.id, 'bahasa', t('Dunia Kata', 'Word World'), '#ffd3a8',
    art('<rect x="14" y="14" width="92" height="62" rx="10" fill="#fff"/><path d="M30 62 42 30l12 32M35 50h14M66 30v32h10q10 0 10-9t-10-9H66m0-14h8q8 0 8 7t-8 7" fill="none"/>')),
  story: [
    t('Buku cerita Bomi kosong! Huruf-hurufnya terbang entah ke mana.', 'Bomi\'s storybook is empty! Its letters have flown away.'),
    t('Halaman pertama terisi lagi. Ayo kumpulkan kata lainnya!', 'The first page is filled again. Let\'s gather more words!'),
    t('Bukunya makin tebal. Ceritanya hampir lengkap.', 'The book is getting thicker. The story is nearly whole.'),
    t('Buku cerita penuh lagi. Kamu jago membaca!', 'The storybook is full again. You are a fine reader!'),
  ],
};

export const ENGLISH_WORLD: World = {
  ...world(TONGUES.en, 'english', t('Dunia Inggris', 'English World'), '#b9dcf7',
    art('<path fill="#fff" d="M14 16h72q10 0 10 10v28q0 10-10 10H50L30 80V64H24q-10 0-10-10z"/><path d="M30 34h40M30 46h28" fill="none"/><circle cx="96" cy="66" r="14" fill="#ffc93c"/>')),
  story: [
    t('Bomi punya teman baru dari jauh. Dia berbahasa Inggris!', 'Bomi has a new friend from far away, who speaks English!'),
    t('Kamu sudah bisa menyapa. Ayo belajar kata lain!', 'You can say hello now. Let\'s learn more words!'),
    t('Kalian mulai bisa mengobrol. Sedikit lagi!', 'You two can nearly have a chat. A little more!'),
    t('Sekarang kalian bisa bercerita bersama. Great job!', 'Now you can tell stories together. Great job!'),
  ],
};
