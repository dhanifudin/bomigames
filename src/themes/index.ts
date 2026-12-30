import { BANDS, type Band } from '../core/session';
import { ANIMAL_WORLD } from './animals';
import { COUNTRY_WORLD } from './countries';
import { HIJAIYAH_WORLD } from './hijaiyah';
import { MATH_WORLD } from './math';
import { SPACE_WORLD } from './space';
import { LOGIC_WORLD } from './logic';
import { SCIENCE_WORLD } from './science';
import { BAHASA_WORLD, ENGLISH_WORLD } from './words';
import { LEVEL_COUNT } from './ids';
import type { Game, Item, Mechanic, World } from './types';

export const WORLDS: World[] = [COUNTRY_WORLD, ANIMAL_WORLD, HIJAIYAH_WORLD, MATH_WORLD, SPACE_WORLD, LOGIC_WORLD, SCIENCE_WORLD, BAHASA_WORLD, ENGLISH_WORLD];
export const GAMES: Game[] = WORLDS.flatMap((w) => w.games);
export const ITEMS: Item[] = WORLDS.flatMap((w) => w.items);

export const findWorld = (id: string): World | undefined => WORLDS.find((w) => w.id === id);
export const findGame = (id: string): Game | undefined => GAMES.find((g) => g.id === id);
export const worldOfGame = (game: Game): World => WORLDS.find((w) => w.games.includes(game))!;
export const worldOfItem = (id: string): World | undefined => WORLDS.find((w) => w.items.some((i) => i.id === id));

export const canPlay = (game: Game, band: Band): boolean => BANDS.indexOf(band) >= BANDS.indexOf(game.from);

/** Kinds of play done by hand. Games of these kinds make up a world's adventure. */
/** In the order a path brings them in: calm hands-on games first, the running game last. */
const HANDS: Mechanic[] = ['drag', 'explore', 'trace', 'join', 'maze', 'run'];
export const isAdventure = (game: Game): boolean => HANDS.includes(game.mechanic);

export interface Step { game: Game; level: number }

/** A world's adventure: the first level of each of its hands-on games, then the second, and so on. */
export function pathOf(world: World, stage?: number | null): Step[] {
  const games = world.games.filter((g) => isAdventure(g) && (!g.stages || g.stages.includes(stage ?? g.stages[0])))
    .sort((a, b) => HANDS.indexOf(a.mechanic) - HANDS.indexOf(b.mechanic));
  return Array.from({ length: LEVEL_COUNT }, (_, i) => games.map((game) => ({ game, level: i + 1 }))).flat();
}

/** Where an adventure goes after a step, if anywhere. */
export function stepAfter(game: Game, level: number, stage?: number | null): Step | undefined {
  const path = pathOf(worldOfGame(game), stage);
  const at = path.findIndex((s) => s.game === game && s.level === level);
  return at < 0 ? undefined : path[at + 1];
}
