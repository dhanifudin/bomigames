import { BANDS, type Band } from '../core/session';
import { ANIMAL_WORLD } from './animals';
import { COUNTRY_WORLD } from './countries';
import { HIJAIYAH_WORLD } from './hijaiyah';
import { MATH_WORLD } from './math';
import { SPACE_WORLD } from './space';
import { LOGIC_WORLD } from './logic';
import type { Game, Item, World } from './types';

export const WORLDS: World[] = [COUNTRY_WORLD, ANIMAL_WORLD, HIJAIYAH_WORLD, MATH_WORLD, SPACE_WORLD, LOGIC_WORLD];
export const GAMES: Game[] = WORLDS.flatMap((w) => w.games);
export const ITEMS: Item[] = WORLDS.flatMap((w) => w.items);

export const findWorld = (id: string): World | undefined => WORLDS.find((w) => w.id === id);
export const findGame = (id: string): Game | undefined => GAMES.find((g) => g.id === id);
export const worldOfGame = (game: Game): World => WORLDS.find((w) => w.games.includes(game))!;
export const worldOfItem = (id: string): World | undefined => WORLDS.find((w) => w.items.some((i) => i.id === id));

export const canPlay = (game: Game, band: Band): boolean => BANDS.indexOf(band) >= BANDS.indexOf(game.from);
