import type { Pair } from '../../core/question';
import { chime, playClip } from '../../core/audio';
import { UI } from '../../core/i18n';
import { shuffle } from '../../core/random';
import { BoardScene, SUN } from '../base';
import type { GameHost } from '../types';

interface Tile { pair: Pair; kind: 'picture' | 'name'; state: 'down' | 'up' | 'done' }

export default class Memory extends BoardScene {
  private pairs: Pair[];
  private tiles: Tile[];
  private open: number[] = [];
  /** Cards the player has already turned over. */
  private seen = new Set<number>();
  /** Every card shows, at the start of an easy level. */
  private previewing = false;
  private triesLeft = 0;
  private moved: number[] = [];

  constructor(host: GameHost) {
    super(host);
    this.pairs = host.game.pairs!(host.spec);
    this.tiles = shuffle(this.pairs.flatMap((pair): Tile[] => [
      { pair, kind: 'picture', state: 'down' },
      { pair, kind: host.spec.names || pair.faces ? 'name' : 'picture', state: 'down' },
    ]));
  }

  preload(): void {
    this.loadPics(this.pairs.flatMap((p) => (p.picture ? [p.picture] : [])));
  }

  create(): void {
    const { preview, tries } = this.host.spec;
    this.triesLeft = tries;
    this.previewing = preview > 0;
    this.start();
    if (preview) {
      this.after(preview * 1000, () => { this.previewing = false; this.redraw(); });
    }
    this.host.prompt(this.host.lang === 'id' ? 'Cari pasangan yang sama!' : 'Find the matching pairs!');
  }

  draw(): void {
    const n = this.tiles.length;
    // A level with limited tries counts them down above the cards.
    const top = this.host.spec.tries ? 34 * this.u : 0;
    if (top) this.label(this.w / 2, top / 2, `${UI.triesLeft[this.host.lang]}: ${this.triesLeft}`, 22 * this.u, this.w);
    const cells = this.grid(n, this.bestCols(n, this.w, this.h - top, 1.33), 0, top, this.w, this.h - top);
    this.tiles.forEach((tile, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.9, cell.h * 0.86 * 1.33);
      const height = width / 1.33;
      const down = tile.state === 'down' && !this.previewing;
      const card = this.card(`${i}`, cell.x, cell.y, width, height, {
        fill: down ? SUN : tile.kind === 'picture' && !tile.pair.faces ? 0xc3cfdb : 0xffffff,
        correct: false,
        onTap: down ? () => this.flip(i) : undefined,
      });
      if (down) {
        this.cardBack(card, height);
      } else if (tile.pair.faces) {
        const face = tile.pair.faces[tile.kind === 'picture' ? 0 : 1];
        card.add(face.arabic ? this.arabic(0, 0, face.arabic, height * 0.48, width * 0.9)
          : face.text ? this.label(0, 0, face.text, height * 0.4, width * 0.88)
            : face.dots ? this.dots(face.dots, width * 0.84, height * 0.84) : this.speaker(height * 0.6));
      } else if (tile.kind === 'picture') {
        card.add(this.picture(tile.pair.picture!.src, 0, 0, width * 0.86, height * 0.86));
      } else {
        card.add(this.label(0, 0, tile.pair.name[this.host.lang], height * 0.24, width * 0.86));
      }
      if (this.moved.includes(i)) this.glow(card);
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

  /** Two face-down cards trade places, and what was seen of them goes along. */
  private swap(): void {
    const down = this.tiles.map((t, i) => (t.state === 'down' ? i : -1)).filter((i) => i >= 0);
    if (down.length < 2) return;
    const [i, j] = shuffle(down);
    [this.tiles[i], this.tiles[j]] = [this.tiles[j], this.tiles[i]];
    const [si, sj] = [this.seen.has(i), this.seen.has(j)];
    this.seen[sj ? 'add' : 'delete'](i);
    this.seen[si ? 'add' : 'delete'](j);
    this.moved = [i, j];
    this.after(700, () => { this.moved = []; this.redraw(); });
  }

  /** Tile identities for browser tests. */
  peek(): string[] {
    return this.tiles.map((t) => t.pair.key ?? t.pair.id);
  }

  private flip(i: number): void {
    const tile = this.tiles[i];
    tile.state = 'up';
    this.open.push(i);
    const knownBefore = new Set(this.seen);
    this.seen.add(i);
    if (tile.pair.clip) playClip(tile.pair.clip);
    else chime('flip');
    this.redraw();
    if (this.open.length < 2) return;

    const [first, second] = this.open;
    const a = this.tiles[first];
    const b = this.tiles[second];
    this.open = [];
    if (this.host.spec.tries) this.triesLeft--;
    if (a.pair === b.pair) {
      a.state = b.state = 'done';
      const streak = this.host.right();
      this.redraw();
      this.celebrate(this.w / 2, this.h / 2, streak);
      this.host.say(a.pair.name[this.host.lang], a.pair.clip);
      this.host.stamp(a.pair.id);
      const solved = this.tiles.every((t) => t.state === 'done');
      if (solved || (this.host.spec.tries && !this.triesLeft)) this.after(1400, () => this.host.finish());
      return;
    }
    // Turning up a new card is exploring. It only costs a heart if the right card had been seen.
    const partner = this.tiles.findIndex((t, n) => n !== first && t.pair === a.pair);
    const alive = knownBefore.has(partner) ? this.host.wrong() : true;
    if (knownBefore.has(partner)) this.fail(this.w / 2, this.h / 2, 90 * this.u);
    const out = this.host.spec.tries > 0 && this.triesLeft === 0;
    this.after(1100, () => {
      if (!alive || out) return this.host.finish();
      a.state = b.state = 'down';
      if (this.host.spec.missSwap) this.swap();
      this.redraw();
    });
  }
}
