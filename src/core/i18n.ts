export type Lang = 'id' | 'en';
export type Text = Record<Lang, string>;

export const t = (id: string, en: string): Text => ({ id, en });

export const UI = {
  tagline: t('Main dan kumpulkan cap negara!', 'Play and collect country stamps!'),
  passport: t('Paspor', 'Passport'),
  home: t('Beranda', 'Home'),
  soon: t('Segera hadir', 'Coming soon'),
  age: t('tahun', 'years'),
  easy: t('Mudah', 'Easy'),
  medium: t('Sedang', 'Medium'),
  hard: t('Sulit', 'Hard'),
  pickLevel: t('Pilih tingkat', 'Pick a level'),
  soundOn: t('Suara nyala', 'Sound on'),
  soundOff: t('Suara mati', 'Sound off'),
  switchLang: t('English', 'Bahasa Indonesia'),
  hear: t('Dengar lagi', 'Hear it again'),
  wellDone: t('Hebat!', 'Well done!'),
  newStamps: t('Cap baru di paspormu', 'New stamps in your passport'),
  noStamps: t('Main lagi untuk dapat cap baru', 'Play again to earn new stamps'),
  again: t('Main lagi', 'Play again'),
  capital: t('Ibu kota', 'Capital'),
  locked: t('Belum dikumpulkan', 'Not collected yet'),
  collected: t('cap terkumpul', 'stamps collected'),
  noSpeech: t('Browser ini tidak bisa bersuara. Buka di Chrome atau Safari.', 'This browser cannot speak. Open the page in Chrome or Safari.'),
  noVoice: t('Suara Bahasa Indonesia belum terpasang di perangkat ini.', 'This device has no English voice installed.'),
  loading: t('Sebentar ya...', 'One moment...'),
  loadError: t('Permainan gagal dimuat. Muat ulang halaman.', 'The game could not load. Reload the page.'),
};
