export type Band = '4-5' | '6-7' | '8-10';
export const BANDS: Band[] = ['4-5', '6-7', '8-10'];

/** Levels 1-3 are safe; later ones can be lost. */
export function heartsFor(band: Band, level: number): number {
  if (band === '8-10') return level <= 5 ? 3 : 2;
  return level <= 3 ? 5 : 3;
}

/** Seconds to answer one question, or 0 for no timer. */
export function timerFor(band: Band, level: number): number {
  if (band === '6-7') return level >= 4 ? 15 : 0;
  if (band === '8-10') return level >= 4 ? 10 : 0;
  return 0;
}

const COMBO_AT = 3;

/** Hearts, streak, coins and progress through one level. */
export class Session {
  hearts: number;
  combo = 0;
  coins = 0;
  lost = 0;
  solved = 0;

  constructor(readonly maxHearts: number, readonly goal: number) {
    this.hearts = maxHearts;
  }

  get multiplier(): number { return this.combo >= COMBO_AT ? 2 : 1; }
  get dead(): boolean { return this.hearts <= 0; }
  get won(): boolean { return !this.dead && this.solved >= this.goal; }
  /** 3 for no heart lost, 2 for one, 1 for passing. 0 if not passed. */
  get stars(): number { return this.won ? Math.max(1, 3 - this.lost) : 0; }

  right(bonus = 0): void {
    if (this.dead) return;
    this.combo++;
    this.coins += this.multiplier + bonus;
    this.solved++;
  }

  wrong(): void {
    if (this.dead) return;
    this.combo = 0;
    this.lost++;
    this.hearts--;
  }
}
