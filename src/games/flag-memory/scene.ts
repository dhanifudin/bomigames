import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { chime } from '../../core/audio';
import { looksAlike } from '../../core/round';
import { shuffle } from '../../core/random';
import { BoardScene, INK, SUN } from '../base';
import type { GameHost } from '../types';

const PAIRS = { easy: 3, medium: 6, hard: 6 };

interface Tile { country: Country; kind: 'flag' | 'name'; state: 'down' | 'up' | 'done' }

export default class FlagMemory extends BoardScene {
  private countries: Country[] = [];
  private tiles: Tile[];
  private open: number[] = [];

  constructor(host: GameHost) {
    super(host);
    for (const c of shuffle(COUNTRIES)) {
      if (this.countries.length === PAIRS[host.level]) break;
      if (!this.countries.some((other) => looksAlike(other.code, c.code))) this.countries.push(c);
    }
    this.tiles = shuffle(this.countries.flatMap((country): Tile[] => [
      { country, kind: 'flag', state: 'down' },
      { country, kind: host.level === 'hard' ? 'name' : 'flag', state: 'down' },
    ]));
  }

  preload(): void {
    for (const c of this.countries) this.load.svg(c.code, flagUrl(c.code), { width: 480, height: 360 });
  }

  create(): void {
    this.start();
    this.host.prompt(this.host.lang === 'id' ? 'Cari pasangan yang sama!' : 'Find the matching pairs!');
  }

  draw(): void {
    const n = this.tiles.length;
    const wide = this.w > this.h;
    const cols = n === 6 ? (wide ? 3 : 2) : wide ? 4 : 3;
    const cells = this.grid(n, cols, 0, 0, this.w, this.h);
    this.tiles.forEach((tile, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.9, cell.h * 0.86 * 1.33);
      const height = width / 1.33;
      const down = tile.state === 'down';
      const card = this.card(`${i}`, cell.x, cell.y, width, height, {
        fill: down ? SUN : tile.kind === 'flag' ? 0xc3cfdb : 0xffffff,
        correct: false,
        onTap: down ? () => this.flip(i) : undefined,
      });
      card.setName(tile.country.code);
      if (down) {
        const g = this.add.graphics();
        g.lineStyle(3 * this.u, INK, 1).strokeCircle(0, 0, height * 0.28)
          .strokeEllipse(0, 0, height * 0.28, height * 0.56)
          .lineBetween(-height * 0.28, 0, height * 0.28, 0);
        card.add(g);
      } else if (tile.kind === 'flag') {
        card.add(this.picture(tile.country.code, 0, 0, width * 0.86, height * 0.86));
      } else {
        card.add(this.label(0, 0, tile.country.name[this.host.lang], height * 0.24, width * 0.86));
      }
      if (tile.state === 'done') this.tickSilently(cell.x + width / 2 - 14 * this.u, cell.y - height / 2 + 14 * this.u);
    });
  }

  private tickSilently(x: number, y: number): void {
    const s = 26 * this.u;
    const g = this.add.graphics({ x, y });
    g.fillStyle(0x1f9d63, 1).fillCircle(0, 0, s / 2);
    g.lineStyle(s * 0.12, 0xffffff, 1).beginPath()
      .moveTo(-s * 0.24, 0).lineTo(-s * 0.06, s * 0.18).lineTo(s * 0.25, -s * 0.16).strokePath();
  }

  /** Tile identities for browser tests. */
  peek(): string[] {
    return this.tiles.map((t) => t.country.code);
  }

  private flip(i: number): void {
    const tile = this.tiles[i];
    tile.state = 'up';
    this.open.push(i);
    chime('flip');
    this.redraw();
    if (this.open.length < 2) return;

    const [a, b] = this.open.map((n) => this.tiles[n]);
    this.open = [];
    const match = a.country.code === b.country.code;
    if (match) {
      a.state = b.state = 'done';
      chime('good');
      this.host.say(a.country.name[this.host.lang]);
      this.redraw();
      if (this.tiles.every((t) => t.state === 'done')) {
        this.after(1200, () => this.host.onComplete({ stamps: this.countries.map((c) => c.code) }));
      }
    } else {
      this.after(1100, () => { a.state = b.state = 'down'; this.redraw(); });
    }
  }
}
