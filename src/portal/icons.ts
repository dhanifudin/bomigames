const svg = (body: string, box = '0 0 24 24') =>
  `<svg viewBox="${box}" aria-hidden="true" stroke="#17324d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const HEART = svg('<path fill="#e4475b" d="M12 21C5 15 2 11.5 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3.500-3 7-10 13z"/>');
export const HEART_LOST = svg('<path fill="#fff" d="M12 21C5 15 2 11.5 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 3.500-3 7-10 13z"/><path fill="none" d="m12 7-2 4 4 3-2 5"/>');
export const STAR = svg('<path fill="#ffc93c" d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.500 5.800 21l1.400-7L2 9.300l7-.8z"/>');
export const STAR_EMPTY = svg('<path fill="#fff" d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.500 5.800 21l1.400-7L2 9.300l7-.8z"/>');
export const COIN = svg('<circle cx="12" cy="12" r="10" fill="#ffc93c"/><circle cx="12" cy="12" r="5" fill="none"/>');
export const LOCK = svg('<path fill="none" d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5" y="11" width="14" height="10" rx="2" fill="#c3cfdb"/>');
export const BACK = svg('<path fill="none" stroke-width="3" d="m14 5-7 7 7 7"/>');
export const SPEAKER = svg('<path fill="#17324d" d="M3 9v6h4l5 5V4L7 9z"/><path fill="none" d="M16 8.500a5 5 0 0 1 0 7M18.500 6a9 9 0 0 1 0 12"/>');
export const GLOBE = svg('<circle cx="12" cy="12" r="10" fill="#8fd3f4"/><path fill="none" d="M2 12h20M12 2c-7 6-7 14 0 20 7-6 7-14 0-20"/>');
