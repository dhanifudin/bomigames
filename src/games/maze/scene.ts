import type * as Phaser from 'phaser';
import { chime } from '../../core/audio';
import type { Maze } from '../../core/mission';
import { wayOut } from '../../core/mission';
import type { Pic } from '../../core/question';
import { BoardScene, GOOD, INK, SUN, WHITE } from '../base';
import type { GameHost } from '../types';

/**
 * A field of squares to cross from one corner to the other, stepping only on
 * the squares that keep a rule. Step by tapping a neighbouring square or by
 * sliding a finger; a square that breaks the rule costs a heart.
 */
export default class MazeScene extends BoardScene {
  private queue: Maze[];
  private at = 0;
  private walked: number[] = [0];
  /** Squares stepped on by mistake, now closed. */
  private closed = new Set<number>();
  private done = false;
  private spots: { x: number; y: number; size: number }[] = [];

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.mazes!(host.spec);
  }

  private get maze(): Maze { return this.queue[0]; }

  preload(): void {
    this.loadPics(this.queue.flatMap((m) => m.cells.map((c) => c.picture)).filter((p): p is Pic => !!p));
  }

  create(): void {
    const over = (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const i = this.spots.findIndex((s) => Math.abs(p.x - s.x) < s.size * 0.4 && Math.abs(p.y - s.y) < s.size * 0.4);
      if (i >= 0) this.step(i);
    };
    this.input.on('pointerdown', over);
    this.input.on('pointermove', over);
    this.start();
    this.ask();
  }

  private ask(): void {
    this.at = 0;
    this.walked = [0];
    this.closed.clear();
    this.done = false;
    this.host.prompt(this.maze.prompt[this.host.lang]);
    this.redraw();
  }

  private step(to: number): void {
    const { size, cells } = this.maze;
    if (this.busy || this.done || to === this.at || this.closed.has(to)) return;
    const [dx, dy] = [Math.abs((to % size) - (this.at % size)), Math.abs(Math.floor(to / size) - Math.floor(this.at / size))];
    if (dx + dy !== 1) return;
    if (!cells[to].ok) {
      this.closed.add(to);
      const alive = this.host.wrong();
      this.redraw();
      this.fail(this.spots[to].x, this.spots[to].y, this.spots[to].size * 0.8);
      this.host.say(this.maze.reveal[this.host.lang]);
      // The finger has to come down again, so that sliding on does not cost another heart.
      return this.after(700, () => { if (!alive) this.host.finish(); });
    }
    this.at = to;
    // Stepping back shortens the trail.
    const before = this.walked.indexOf(to);
    this.walked = before >= 0 ? this.walked.slice(0, before + 1) : [...this.walked, to];
    chime('flip');
    if (to !== cells.length - 1) return this.redraw();
    this.done = true;
    const streak = this.host.right();
    this.host.stamp(this.maze.item);
    this.redraw();
    this.celebrate(this.spots[to].x, this.spots[to].y, streak);
    this.host.say(this.maze.praise[this.host.lang]);
    this.after(1400, () => {
      if (this.queue.length === 1) return this.host.finish();
      this.queue.shift();
      this.ask();
    });
  }

  draw(): void {
    const { size, cells } = this.maze;
    const side = Math.min(this.w, this.h) * 0.98;
    const cell = side / size;
    const [left, top] = [(this.w - side) / 2, (this.h - side) / 2];
    this.spots = cells.map((_, i) => ({ x: left + (i % size + 0.5) * cell, y: top + (Math.floor(i / size) + 0.5) * cell, size: cell }));

    const trail = this.add.graphics().setDepth(2);
    trail.lineStyle(cell * 0.14, GOOD, 0.55);
    this.walked.forEach((i, n) => {
      if (n) trail.lineBetween(this.spots[this.walked[n - 1]].x, this.spots[this.walked[n - 1]].y, this.spots[i].x, this.spots[i].y);
    });

    cells.forEach((c, i) => {
      const { x, y } = this.spots[i];
      const goal = i === cells.length - 1;
      const fill = this.closed.has(i) ? 0xc3cfdb : this.walked.includes(i) ? 0xd8f3e3 : goal ? SUN : WHITE;
      const card = this.card(`cell-${i}`, x, y, cell * 0.92, cell * 0.92, { fill });
      if (c.picture) card.add(this.picture(c.picture.src, 0, 0, cell * 0.7, cell * 0.7));
      else card.add(this.label(0, 0, c.text ?? '', cell * (String(c.text).length > 3 ? 0.24 : 0.36), cell * 0.84));
      if (this.closed.has(i)) card.setAlpha(0.6);
      if (goal && !this.done) {
        const star = this.label(x + cell * 0.3, y - cell * 0.3, '⭐', cell * 0.26, cell);
        star.setDepth(3);
      }
    });
    // The walker: a ring round the square it stands on.
    const here = this.spots[this.at];
    const ring = this.add.graphics({ x: here.x, y: here.y }).setDepth(3);
    ring.lineStyle(6 * this.u, this.done ? GOOD : INK, 1).strokeRoundedRect(-cell * 0.46, -cell * 0.46, cell * 0.92, cell * 0.92, 16 * this.u);
    if (!this.done && !this.calm) this.tweens.add({ targets: ring, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
  }

  /** The next square of a way out, in CSS pixels. Used by browser tests. */
  answerPoint(): { x: number; y: number } | null {
    if (this.done) return null;
    const next = wayOut(this.maze, this.at, this.closed)?.[1];
    return next === undefined ? null : { x: this.spots[next].x / this.u, y: this.spots[next].y / this.u };
  }

  targetList(): never[] { return []; }
}
