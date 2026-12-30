import type { Pair } from '../../core/question';
import { chime } from '../../core/audio';
import { shuffle } from '../../core/random';
import { BoardScene, INK, SUN } from '../base';
import type { GameHost } from '../types';

interface Tile { pair: Pair; kind: 'picture' | 'name'; state: 'down' | 'up' | 'done' }

export default class Memory extends BoardScene {
  private pairs: Pair[];
  private tiles: Tile[];
  private open: number[] = [];
  /** Cards the player has already turned over. */
  private seen = new Set<number>();

  constructor(host: GameHost) {
    super(host);
    this.pairs = host.game.pairs!(host.spec);
    this.tiles = shuffle(this.pairs.flatMap((pair): Tile[] => [
      { pair, kind: 'picture', state: 'down' },
      { pair, kind: host.spec.names ? 'name' : 'picture', state: 'down' },
    ]));
  }

  preload(): void {
    this.loadPics(this.pairs.map((p) => p.picture));
  }

  create(): void {
    this.start();
    this.host.prompt(this.host.lang === 'id' ? 'Cari pasangan yang sama!' : 'Find the matching pairs!');
  }

  draw(): void {
    const n = this.tiles.length;
    // Try every column count and keep the one that gives the biggest cards.
    const size = (cols: number) => Math.min(this.w / cols, (this.h / Math.ceil(n / cols)) * 1.33);
    const cols = Array.from({ length: n }, (_, i) => i + 1).reduce((best, c) => (size(c) > size(best) ? c : best));
    const cells = this.grid(n, cols, 0, 0, this.w, this.h);
    this.tiles.forEach((tile, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.9, cell.h * 0.86 * 1.33);
      const height = width / 1.33;
      const down = tile.state === 'down';
      const card = this.card(`${i}`, cell.x, cell.y, width, height, {
        fill: down ? SUN : tile.kind === 'picture' ? 0xc3cfdb : 0xffffff,
        correct: false,
        onTap: down ? () => this.flip(i) : undefined,
      });
      if (down) {
        const g = this.add.graphics();
        g.lineStyle(3 * this.u, INK, 1).strokeCircle(0, 0, height * 0.28)
          .strokeEllipse(0, 0, height * 0.28, height * 0.56)
          .lineBetween(-height * 0.28, 0, height * 0.28, 0);
        card.add(g);
      } else if (tile.kind === 'picture') {
        card.add(this.picture(tile.pair.picture.src, 0, 0, width * 0.86, height * 0.86));
      } else {
        card.add(this.label(0, 0, tile.pair.name[this.host.lang], height * 0.24, width * 0.86));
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
    return this.tiles.map((t) => t.pair.id);
  }

  private flip(i: number): void {
    const tile = this.tiles[i];
    tile.state = 'up';
    this.open.push(i);
    const knownBefore = new Set(this.seen);
    this.seen.add(i);
    chime('flip');
    this.redraw();
    if (this.open.length < 2) return;

    const [first, second] = this.open;
    const a = this.tiles[first];
    const b = this.tiles[second];
    this.open = [];
    if (a.pair.id === b.pair.id) {
      a.state = b.state = 'done';
      const streak = this.host.right();
      this.redraw();
      this.celebrate(this.w / 2, this.h / 2, streak);
      this.host.say(a.pair.name[this.host.lang]);
      this.host.stamp(a.pair.id);
      if (this.tiles.every((t) => t.state === 'done')) this.after(1400, () => this.host.finish());
      return;
    }
    // Turning up a new card is exploring. It only costs a heart if the right card had been seen.
    const partner = this.tiles.findIndex((t, n) => n !== first && t.pair.id === a.pair.id);
    const alive = knownBefore.has(partner) ? this.host.wrong() : true;
    if (knownBefore.has(partner)) this.fail(this.w / 2, this.h / 2, 90 * this.u);
    this.after(1100, () => {
      if (!alive) return this.host.finish();
      a.state = b.state = 'down';
      this.redraw();
    });
  }
}
