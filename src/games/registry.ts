import { t, type Text } from '../core/i18n';
import type { GameDefinition } from './types';

const icon = (body: string) =>
  `<svg viewBox="0 0 120 90" aria-hidden="true" stroke="#17324d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const GAMES: GameDefinition[] = [
  {
    id: 'flag-match', minAge: 4, color: '#ffc93c',
    title: t('Tebak Bendera', 'Flag Match'), blurb: t('Ketuk bendera yang benar', 'Tap the right flag'),
    art: icon('<path d="M24 10v72"/><path fill="#e4475b" d="M24 14h72v22H24z"/><path fill="#fff" d="M24 36h72v22H24z"/>'),
    load: () => import('./flag-match/scene').then((m) => m.default),
  },
  {
    id: 'flag-memory', minAge: 4, color: '#8fd3f4',
    title: t('Kartu Kembar', 'Flag Memory'), blurb: t('Cari pasangannya', 'Find the pairs'),
    art: icon('<rect x="14" y="18" width="46" height="60" rx="8" fill="#ffc93c" transform="rotate(-9 37 48)"/><rect x="60" y="14" width="46" height="60" rx="8" fill="#fff" transform="rotate(8 83 44)"/><circle cx="83" cy="44" r="12" fill="#e4475b"/>'),
    load: () => import('./flag-memory/scene').then((m) => m.default),
  },
  {
    id: 'flag-painter', minAge: 4, color: '#ffa8b4',
    title: t('Warnai Bendera', 'Flag Painter'), blurb: t('Warnai dengan warna yang tepat', 'Use the right colors'),
    art: icon('<path fill="#fff" d="M12 24h70v48H12z"/><path fill="#1667b7" d="M12 24h23v48H12z"/><path fill="#8fd3f4" d="m70 60 30-48 12 8-30 48z"/><path fill="#e4475b" d="M70 60c-12 2-8 16-20 20 14 8 34 0 32-12z"/>'),
    load: () => import('./flag-painter/scene').then((m) => m.default),
  },
  {
    id: 'map-explorer', minAge: 7, color: '#a8dc8f',
    title: t('Jelajah Peta', 'Map Explorer'), blurb: t('Temukan negara di peta', 'Find countries on the map'),
    art: icon('<path fill="#fff" d="m10 20 33-10 34 10 33-10v60L77 80 43 70 10 80z"/><path d="M43 10v60M77 20v60" fill="none"/><path fill="#e4475b" d="M60 58S46 42 46 33a14 14 0 0 1 28 0c0 9-14 25-14 25z"/><circle cx="60" cy="33" r="4" fill="#fff"/>'),
    load: () => import('./map-explorer/scene').then((m) => m.default),
  },
  {
    id: 'capital-rocket', minAge: 8, color: '#c5b6f5',
    title: t('Roket Ibu Kota', 'Capital Rocket'), blurb: t('Isi bahan bakar lalu meluncur', 'Fuel up and launch'),
    art: icon('<g transform="rotate(35 60 45)"><path fill="#e4475b" d="M44 50 30 70h16zM76 50l14 20H74z"/><path fill="#fff" d="M60 6c22 16 20 46 14 62H46C40 52 38 22 60 6z"/><circle cx="60" cy="34" r="9" fill="#8fd3f4"/><path fill="#ffc93c" d="M50 70h20L60 88z"/></g>'),
    load: () => import('./capital-rocket/scene').then((m) => m.default),
  },
];

export const COMING_SOON: Text[] = [
  t('Rumah Hewan', 'Animal Home'),
  t('Kemas Koperku', 'Pack My Suitcase'),
  t('Detektif Bangunan', 'Landmark Detective'),
];
