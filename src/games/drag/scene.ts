import type * as Phaser from 'phaser';
import { chime, playClip, playClips } from '../../core/audio';
import { complete, solve, total, written, type Bin, type Mission, type Piece } from '../../core/mission';
import type { Pic } from '../../core/question';
import { BoardScene, GOOD, INK, SUN, WHITE, type Card } from '../base';
import type { GameHost } from '../types';

interface Box { x: number; y: number; w: number; h: number }

/**
 * Drag pieces into bins: sort them where they belong, or fill a bin until it
 * holds exactly its target. A wrong drop costs a heart and the piece goes back.
 */
export default class Drag extends BoardScene {
  private queue: Mission[];
  /** Which bin each placed piece is in. */
  private placed = new Map<string, string>();
  private held?: { piece: Piece; card: Card; from: { x: number; y: number } };
  private boxes = new Map<string, Box>();
  private spots = new Map<string, { x: number; y: number }>();
  private done = false;

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.missions!(host.spec);
  }

  private get mission(): Mission { return this.queue[0]; }

  preload(): void {
    this.loadPics(this.queue.flatMap((m) => [m.board, ...m.pieces.map((p) => p.picture), ...m.bins.map((b) => b.picture)])
      .filter((p): p is Pic => !!p));
  }

  create(): void {
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.held?.card.setPosition(p.x, p.y));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p.x, p.y));
    this.input.on('pointerupoutside', () => this.drop(-1, -1));
    this.start();
    this.ask();
  }

  private ask(): void {
    this.placed.clear();
    this.done = false;
    const { prompt, clip, clips } = this.mission;
    this.host.prompt(prompt[this.host.lang], undefined, clip);
    if (clips) playClips(clips);
    this.redraw();
  }

  private lift(piece: Piece, card: Card): void {
    if (this.done) return;
    this.held = { piece, card, from: { x: card.x, y: card.y } };
    card.setDepth(10).setScale(1.12);
    if (piece.clip) playClip(piece.clip);
    else chime('flip');
  }

  private drop(x: number, y: number): void {
    const held = this.held;
    if (!held) return;
    this.held = undefined;
    const { piece } = held;
    const bin = this.mission.bins.find((b) => {
      const box = this.boxes.get(b.id)!;
      return Math.abs(x - box.x) <= box.w / 2 && Math.abs(y - box.y) <= box.h / 2;
    });
    // Let go anywhere else and the piece goes back to the tray.
    if (!bin) {
      this.placed.delete(piece.id);
      return this.redraw();
    }
    if (this.placed.get(piece.id) === bin.id) return this.redraw();
    const taken = bin.single && [...this.placed.values()].includes(bin.id);
    if (taken) return this.redraw();
    if (!this.fits(piece, bin)) return this.miss(held.card, held.from, piece);
    this.placed.set(piece.id, bin.id);
    chime('good');
    if (!complete(this.mission, this.placed)) return this.redraw();
    this.win(bin);
  }

  /** A piece fits its own bin, or a bin with a target that it does not overfill. */
  private fits(piece: Piece, bin: Bin): boolean {
    if (bin.wants !== undefined) return !piece.home && written(piece) === bin.wants;
    if (bin.target === undefined) return piece.home === bin.id;
    if (piece.home) return false;
    const without = new Map(this.placed);
    without.delete(piece.id);
    return total(this.mission, without, bin.id) + (piece.value ?? 0) <= bin.target;
  }

  private miss(card: Card, from: { x: number; y: number }, piece: Piece): void {
    this.tweens.add({ targets: card, x: from.x, y: from.y, scale: 1, duration: 260, ease: 'Back.easeOut' });
    if (piece.hint) this.host.say(piece.hint[this.host.lang]);
    if (this.mission.gentle) {
      chime('bad');
      this.cameras.main.shake(160, 0.005);
      return;
    }
    const alive = this.host.wrong();
    this.fail(card.x, card.y, 70 * this.u);
    if (!alive) {
      this.host.say(this.mission.reveal[this.host.lang]);
      this.after(1600, () => this.host.finish());
    }
  }

  private win(last: Bin): void {
    this.done = true;
    const streak = this.host.right();
    this.host.stamp(this.mission.item);
    this.redraw();
    const box = this.boxes.get(last.id)!;
    this.celebrate(box.x, box.y, streak);
    if (this.mission.clips) playClips(this.mission.clips);
    else this.host.say(this.mission.praise[this.host.lang]);
    this.after(this.mission.clips ? 1400 + this.mission.clips.length * 900 : 1400, () => {
      if (this.queue.length === 1) return this.host.finish();
      this.queue.shift();
      this.ask();
    });
  }

  draw(): void {
    const { bins, pieces, board, blind } = this.mission;
    const wide = this.w > this.h * 1.3;
    const boardH = board ? this.h * (wide ? 0.3 : 0.2) : 0;
    if (board) this.picture(board.src, this.w / 2, boardH / 2, this.w * 0.94, boardH * 0.92);

    // Bins above, the tray of loose pieces below.
    const binsH = (this.h - boardH) * (wide ? 0.5 : 0.46);
    // Slots that spell something stay in one row, in reading order.
    const row = wide || bins.every((b) => b.wants !== undefined);
    const binCols = row ? bins.length : this.bestCols(bins.length, this.w, binsH, 1.3);
    const binCells = this.grid(bins.length, binCols, 0, boardH, this.w, binsH);
    if (this.mission.rtl) binCells.reverse();
    this.boxes.clear();
    bins.forEach((bin, i) => {
      const cell = binCells[i];
      const box = { x: cell.x, y: cell.y, w: Math.min(cell.w * 0.94, 300 * this.u), h: cell.h * 0.92 };
      this.boxes.set(bin.id, box);
      this.drawBin(bin, box, !!blind);
    });

    const loose = pieces.filter((p) => !this.placed.has(p.id));
    const trayTop = boardH + binsH;
    const trayH = this.h - trayTop;
    this.add.graphics().fillStyle(WHITE, 0.55).fillRoundedRect(4 * this.u, trayTop + 2 * this.u, this.w - 8 * this.u, trayH - 6 * this.u, 18 * this.u);
    // The tray keeps one place per piece, so pieces do not jump about as others leave.
    const cols = this.bestCols(pieces.length, this.w, trayH, 1);
    const cells = this.grid(pieces.length, cols, 0, trayTop, this.w, trayH);
    this.spots.clear();
    pieces.forEach((piece, i) => {
      if (!loose.includes(piece)) return;
      const size = Math.min(cells[i].w * 0.86, cells[i].h * 0.86, 104 * this.u);
      this.spots.set(piece.id, { x: cells[i].x, y: cells[i].y });
      this.drawPiece(piece, cells[i].x, cells[i].y, size);
    });
  }

  private drawBin(bin: Bin, box: Box, blind: boolean): void {
    const inside = this.mission.pieces.filter((p) => this.placed.get(p.id) === bin.id);
    const sum = total(this.mission, this.placed, bin.id);
    const full = bin.target !== undefined && sum === bin.target;
    const g = this.add.graphics();
    const r = 20 * this.u;
    g.fillStyle(full ? 0xd8f3e3 : 0xfff3cf, 1).fillRoundedRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h, r);
    g.lineStyle(4 * this.u, full ? GOOD : INK, 1).strokeRoundedRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h, r);

    // The heading: a picture, a name, or the amount to reach.
    // A slot has no heading: the piece that belongs there fills it.
    const headH = bin.wants !== undefined ? 0 : Math.min(box.h * 0.36, 64 * this.u);
    const headY = box.y - box.h / 2 + headH / 2 + 4 * this.u;
    const name = bin.label?.[this.host.lang];
    const goal = bin.target === undefined ? '' : bin.targetText ?? String(bin.target);
    const words = [name, goal].filter(Boolean).join('  ');
    // The picture sits at the left edge and the words take the rest; alone, it is centred.
    const side = words && bin.picture ? headH : 0;
    if (bin.picture) this.picture(bin.picture.src, words ? box.x - box.w / 2 + side / 2 + 6 * this.u : box.x, headY, words ? side * 0.9 : box.w * 0.8, headH * 0.92);
    if (words) this.label(box.x + side / 2, headY, words, headH * (goal ? 0.62 : 0.5), box.w * 0.92 - side);
    // What a bin holds so far, unless the child is to keep count.
    if (goal && !blind && inside.length && !full) {
      const size = Math.min(headH * 0.4, 22 * this.u);
      this.label(box.x, box.y + box.h / 2 - size * 0.8, `= ${bin.targetText ? bin.targetText.replace(/[\d.]+/, sum.toLocaleString('id-ID')) : sum}`, size, box.w * 0.9, '#5b6b7d');
    }

    if (!inside.length) return;
    const room = { w: box.w * 0.94, h: box.h - headH - (goal ? 28 : 10) * this.u };
    const cols = this.bestCols(inside.length, room.w, room.h, 1);
    const cells = this.grid(inside.length, cols, box.x - room.w / 2, box.y - box.h / 2 + headH + 6 * this.u, room.w, room.h);
    inside.forEach((piece, i) => {
      const size = Math.min(cells[i].w * 0.9, cells[i].h * 0.9, (bin.wants !== undefined ? 120 : 84) * this.u);
      // Pieces sorted into place stay there; pieces of a sum can be taken out again.
      this.drawPiece(piece, cells[i].x, cells[i].y, size, bin.target === undefined || this.done);
    });
  }

  private drawPiece(piece: Piece, x: number, y: number, size: number, fixed = false): void {
    const card = this.card(`piece-${piece.id}`, x, y, size, size, fixed ? {} : { onTap: () => this.lift(piece, card) });
    if (piece.picture) card.add(this.picture(piece.picture.src, 0, 0, size * 0.84, size * 0.84));
    else if (piece.arabic) card.add(this.arabic(0, 0, piece.arabic, size * 0.5, size * 0.86));
    else card.add(this.label(0, 0, piece.text ?? '', size * 0.4, size * 0.88));
    if (fixed && !this.done) this.paint(card, size, size, WHITE, GOOD);
    if (this.done) this.paint(card, size, size, SUN);
  }

  /** The next right drag, in CSS pixels. Used by browser tests. */
  dragStep(): { from: { x: number; y: number }; to: { x: number; y: number } } | null {
    if (this.done || this.held) return null;
    const plan = solve(this.mission, this.placed);
    const next = plan && [...plan].find(([id]) => this.spots.has(id));
    if (!next) return null;
    const [from, to] = [this.spots.get(next[0])!, this.boxes.get(next[1])!];
    return { from: { x: from.x / this.u, y: from.y / this.u }, to: { x: to.x / this.u, y: to.y / this.u } };
  }
}
