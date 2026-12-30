import type { Harakat, Letter } from './data';

/** Recorded clips, built by scripts/hijaiyah-audio.py. */
export const nameClip = (l: Letter): string => `/audio/hijaiyah/nama-${l.id}.mp3`;
export const soundClip = (l: Letter, h: Harakat): string => `/audio/hijaiyah/${l.id}-${h}.mp3`;
