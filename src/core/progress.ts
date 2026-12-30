import type { Lang } from './i18n';

export interface Save { stamps: string[]; lang: Lang; sound: boolean }

const KEY = 'bomigames.v1';
const fresh = (): Save => ({ stamps: [], lang: 'id', sound: true });

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const defaultStore = (): Store | undefined => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

export function load(store: Store | undefined = defaultStore()): Save {
  try {
    const raw = JSON.parse(store?.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return fresh();
    return {
      stamps: Array.isArray(raw.stamps) ? [...new Set<string>(raw.stamps.filter((s: unknown) => typeof s === 'string'))] : [],
      lang: raw.lang === 'en' ? 'en' : 'id',
      sound: raw.sound !== false,
    };
  } catch {
    return fresh();
  }
}

export function save(data: Save, store: Store | undefined = defaultStore()): void {
  try { store?.setItem(KEY, JSON.stringify(data)); } catch { /* private mode or full storage */ }
}

/** Saves stamps and returns only the ones that are new. */
export function addStamps(codes: readonly string[], store: Store | undefined = defaultStore()): string[] {
  const data = load(store);
  const added = [...new Set(codes)].filter((c) => !data.stamps.includes(c));
  if (added.length) save({ ...data, stamps: [...data.stamps, ...added] }, store);
  return added;
}
