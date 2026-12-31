import type { Harakat, Letter } from './data';

/** Recorded clips, built by scripts/hijaiyah-audio.py. */
export const soundClip = (l: Letter, h: Harakat): string => `/audio/hijaiyah/${l.id}-${h}.mp3`;
export const wordClip = (ref: string): string => `/audio/hijaiyah/kata-${ref}.mp3`;
/**
 * What is heard for a letter on its own: the letter with fathah (ba, ta, tsa, ro),
 * read the way it is taught in Indonesia. A recording of the Arabic names (baa', raa')
 * did not match the names written on screen.
 */
export const nameClip = (l: Letter): string => soundClip(l, 'a');
