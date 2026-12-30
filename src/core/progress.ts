import { GAMES } from '../themes';
import type { Lang } from './i18n';
import { BANDS, type Band } from './session';

export interface Save {
  stamps: string[];
  /** Games that have marked each country. */
  marks: Record<string, string[]>;
  lang: Lang;
  sound: boolean;
  band: Band | null;
  /** Stage of study chosen for worlds that have stages. */
  stage: number | null;
  coins: number;
  /** Best stars per level, keyed "theme:number". */
  stars: Record<string, number>;
}

// The key stays the same so stamps from the first version carry over.
const KEY = 'bomigames.v1';
const fresh = (): Save => ({ stamps: [], marks: {}, lang: 'id', sound: true, band: null, stage: null, coins: 0, stars: {} });

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const defaultStore = (): Store | undefined => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

function readMarks(raw: unknown): Save['marks'] {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).flatMap(([code, list]) => {
    const games = Array.isArray(list) ? GAMES.map((g) => g.id).filter((id) => list.includes(id)) : [];
    return games.length ? [[code, games]] : [];
  }));
}

export function load(store: Store | undefined = defaultStore()): Save {
  try {
    const raw = JSON.parse(store?.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return fresh();
    const stars = raw.stars && typeof raw.stars === 'object' ? Object.entries(raw.stars) : [];
    return {
      stamps: Array.isArray(raw.stamps) ? [...new Set<string>(raw.stamps.filter((s: unknown) => typeof s === 'string'))] : [],
      marks: readMarks(raw.marks),
      lang: raw.lang === 'en' ? 'en' : 'id',
      sound: raw.sound !== false,
      band: BANDS.includes(raw.band) ? raw.band : null,
      stage: Number.isInteger(raw.stage) && raw.stage >= 1 && raw.stage <= 6 ? raw.stage : null,
      coins: Number.isInteger(raw.coins) && raw.coins > 0 ? raw.coins : 0,
      stars: Object.fromEntries(stars.filter(([, v]) => v === 1 || v === 2 || v === 3)) as Record<string, number>,
    };
  } catch {
    return fresh();
  }
}

export function save(data: Save, store: Store | undefined = defaultStore()): void {
  try { store?.setItem(KEY, JSON.stringify(data)); } catch { /* private mode or full storage */ }
}

/** Marks countries for one game and returns those that did not have its mark yet. */
export function addMarks(game: string, codes: readonly string[], store: Store | undefined = defaultStore()): string[] {
  const data = load(store);
  const added = [...new Set(codes)].filter((c) => !data.marks[c]?.includes(game));
  if (!added.length) return added;
  const marks = { ...data.marks };
  for (const code of added) marks[code] = [...(marks[code] ?? []), game];
  save({ ...data, marks, stamps: [...new Set([...data.stamps, ...added])] }, store);
  return added;
}

export function finishLevel(key: string, stars: number, coins: number, store: Store | undefined = defaultStore()): void {
  const data = load(store);
  const best = Math.max(data.stars[key] ?? 0, stars);
  save({ ...data, coins: data.coins + coins, stars: best ? { ...data.stars, [key]: best } : data.stars }, store);
}

/** Where a game's stars are saved: each stage of study has its own set. */
export const track = (game: { id: string; stages?: number[] }, stage: number | null): string =>
  (game.stages ? `${game.id}.s${stage}` : game.id);

export const unlocked = (stars: Record<string, number>, theme: string, level: number): boolean =>
  level === 1 || (stars[`${theme}:${level - 1}`] ?? 0) > 0;
