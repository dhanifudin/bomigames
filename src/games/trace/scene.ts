import type * as Phaser from 'phaser';
import { chime } from '../../core/audio';
import type { Glyph } from '../../core/mission';
import { astray, dense, route, touched, type Pt } from '../../core/trace';
import { ARABIC, BoardScene, FONT, GOOD, INK, SUN, WHITE } from '../base';
import type { GameHost } from '../types';

/** Side of the picture a shape is measured on. */
const MASK = 320;
/** How near the finger must pass to a point of the shape to count it as traced. */
const COVER = 0.085;
/** How far from the shape a finger may wander, by age. */
const REACH = { '4-5': 0.13, '6-7': 0.1, '8-10': 0.08 };

/**
 * Trace a letter or number with a finger. The shape counts as written once
 * enough of it is covered; a stroke that wanders off it costs a heart. The
 * order of strokes is not judged.
 */
export default class Trace extends BoardScene {
  private queue: Glyph[];
  /** Finished strokes and the one being drawn, in the unit square of the paper. */
  private strokes: Pt[][] = [];
  private current?: Pt[];
  private hit = new Set<number>();
  private samples: Pt[] = [];
  private done = false;
  /** The shape is hidden, to be written from memory. */
  private hidden = false;
  private paper = { x: 0, y: 0, side: 1 };
  private ink?: Phaser.GameObjects.Graphics;

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.glyphs!(host.spec);
  }

  private get glyph(): Glyph { return this.queue[0]; }
  private get rules() { return { reach: REACH[this.host.spec.band], need: this.host.spec.cover }; }

  create(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.busy || this.done) return;
      this.current = [];
      this.strokes.push(this.current);
      this.extend(p);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.extend(p));
    this.input.on('pointerup', () => this.lift());
    this.input.on('pointerupoutside', () => this.lift());
    this.start();
    this.ask();
  }

  private ask(): void {
    this.strokes = [];
    this.current = undefined;
    this.hit.clear();
    this.done = false;
    this.samples = this.measure();
    const { prompt, clip } = this.glyph;
    this.host.prompt(prompt[this.host.lang], undefined, clip);
    this.show();
  }

  /** Shows the shape; when it is to be written from memory, only for a moment. */
  private show(): void {
    this.hidden = false;
    this.redraw();
    if (this.host.spec.guide !== 'memory') return;
    this.after(1800, () => { this.hidden = true; this.redraw(); });
  }

  private get key(): string { return `glyph-${this.glyph.text}`; }

  /** Draws the shape on a hidden picture and returns points spread over it. */
  private measure(): Pt[] {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = MASK;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const font = (size: number) => `700 ${size}px ${this.glyph.arabic ? ARABIC : FONT}`;
    ctx.font = font(100);
    const rough = ctx.measureText(this.glyph.text);
    const size = (100 * MASK * 0.74) / Math.max(
      rough.actualBoundingBoxLeft + rough.actualBoundingBoxRight, rough.actualBoundingBoxAscent + rough.actualBoundingBoxDescent, 1,
    );
    ctx.font = font(size);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(this.glyph.text);
    ctx.fillText(
      this.glyph.text,
      MASK / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
      (MASK + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
    const { data } = ctx.getImageData(0, 0, MASK, MASK);
    const points: Pt[] = [];
    for (let y = 5; y < MASK; y += 10) {
      for (let x = 5; x < MASK; x += 10) {
        if (data[(y * MASK + x) * 4 + 3] > 128) points.push({ x: x / MASK, y: y / MASK });
      }
    }
    if (!this.textures.exists(this.key)) this.textures.addCanvas(this.key, canvas);
    return points;
  }

  private at(p: Pt): { x: number; y: number } {
    return { x: this.paper.x + p.x * this.paper.side, y: this.paper.y + p.y * this.paper.side };
  }

  private extend(pointer: Phaser.Input.Pointer): void {
    const stroke = this.current;
    if (!stroke || this.done) return;
    const point = { x: (pointer.x - this.paper.x) / this.paper.side, y: (pointer.y - this.paper.y) / this.paper.side };
    const last = stroke[stroke.length - 1];
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 0.012) return;
    const added = last ? dense([last, point]).slice(1) : [point];
    stroke.push(...added);
    for (const i of touched(this.samples, added, COVER)) this.hit.add(i);
    this.drawStroke(last ? [last, ...added] : added);
    if (this.hit.size >= this.samples.length * this.rules.need && astray(this.samples, stroke, this.rules.reach) <= 0.4) this.win();
  }

  private lift(): void {
    const stroke = this.current;
    this.current = undefined;
    if (!stroke || this.done) return;
    // A dot or a short dash is never a mistake.
    if (stroke.length < 5 || astray(this.samples, stroke, this.rules.reach) <= 0.4) return;
    this.strokes = this.strokes.filter((s) => s !== stroke);
    this.hit = new Set(this.strokes.flatMap((s) => touched(this.samples, s, COVER)));
    const alive = this.host.wrong();
    chime('bad');
    this.cameras.main.shake(180, 0.006);
    if (!alive) return this.after(900, () => this.host.finish());
    this.show();
  }

  private win(): void {
    this.done = true;
    this.current = undefined;
    const streak = this.host.right();
    this.host.stamp(this.glyph.item);
    this.redraw();
    this.celebrate(this.w / 2, this.h / 2, streak);
    this.host.say(this.glyph.praise[this.host.lang], this.glyph.clip);
    this.after(1500, () => {
      if (this.queue.length === 1) return this.host.finish();
      this.queue.shift();
      this.ask();
    });
  }

  private drawStroke(points: readonly Pt[]): void {
    const g = this.ink;
    if (!g || !points.length) return;
    const width = this.paper.side * 0.075;
    g.fillStyle(0x1667b7, 1).lineStyle(width, 0x1667b7, 1);
    points.forEach((p, i) => {
      const to = this.at(p);
      g.fillCircle(to.x, to.y, width / 2);
      if (i) { const from = this.at(points[i - 1]); g.lineBetween(from.x, from.y, to.x, to.y); }
    });
  }

  draw(): void {
    const side = Math.min(this.w, this.h) * 0.94;
    this.paper = { x: (this.w - side) / 2, y: (this.h - side) / 2, side };
    const g = this.add.graphics();
    g.fillStyle(INK, 0.18).fillRoundedRect(this.paper.x, this.paper.y + 6 * this.u, side, side, 24 * this.u);
    g.fillStyle(WHITE, 1).fillRoundedRect(this.paper.x, this.paper.y, side, side, 24 * this.u);
    g.lineStyle(4 * this.u, this.done ? GOOD : INK, 1).strokeRoundedRect(this.paper.x, this.paper.y, side, side, 24 * this.u);
    // Writing lines, as in an exercise book.
    g.lineStyle(2 * this.u, SUN, 0.7);
    for (const y of [0.25, 0.75]) g.lineBetween(this.paper.x + side * 0.05, this.paper.y + side * y, this.paper.x + side * 0.95, this.paper.y + side * y);

    if (this.textures.exists(this.key) && (!this.hidden || this.done)) {
      const alpha = this.done ? 1 : this.host.spec.guide === 'faint' ? 0.14 : 0.3;
      this.add.image(this.w / 2, this.h / 2, this.key).setDisplaySize(side, side).setTint(this.done ? GOOD : INK).setAlpha(alpha);
    }
    this.ink = this.add.graphics();
    if (!this.done) this.strokes.forEach((stroke) => this.drawStroke(stroke));
    if (this.done) this.tick(this.paper.x + side - 40 * this.u, this.paper.y + 40 * this.u);
  }

  /** Strokes that finish the shape, in CSS pixels. Used by browser tests. */
  traceStep(): Pt[][] | null {
    if (this.done || this.current) return null;
    const rest = this.samples.filter((_, i) => !this.hit.has(i));
    return route(rest, 0.1).map((stroke) => stroke
      .filter((_, i) => i % 3 === 0 || i === stroke.length - 1)
      .map((p) => ({ x: this.at(p).x / this.u, y: this.at(p).y / this.u })));
  }
}
