import type * as Phaser from 'phaser';
import { chime } from '../../core/audio';
import type { Glyph } from '../../core/mission';
import { COVER, dense, judge, route, shapeOf, touched, type Pt, type Rules, type Shape } from '../../core/trace';
import { ARABIC, BoardScene, FONT, GOOD, INK, SUN, WHITE } from '../base';
import type { GameHost } from '../types';

/** Side of the picture a shape is measured on. */
const MASK = 320;
/** Distance between two measured points of a shape, on that picture. */
const STEP = 6;
/** How far from the middle of a stroke a finger may be, and how far it may travel further away, by age. */
const REACH = { '4-5': 0.1, '6-7': 0.08, '8-10': 0.065 };
const STRAY = { '4-5': 0.16, '6-7': 0.12, '8-10': 0.09 };

/**
 * Trace a letter or number with a finger. What is written is judged each time
 * the finger lifts: the shape is done once its strokes are written over and it
 * has its dots; a stroke that leaves the shape, or a dot too many, costs a
 * heart. The order of strokes is not judged.
 */
export default class Trace extends BoardScene {
  private queue: Glyph[];
  /** Finished strokes and the one being drawn, in the unit square of the paper. */
  private strokes: Pt[][] = [];
  private current?: Pt[];
  private shape: Shape = { samples: [], body: [], marks: [] };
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
  private get rules(): Rules {
    const { band, cover } = this.host.spec;
    return { need: cover, reach: REACH[band], stray: STRAY[band] };
  }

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
    this.done = false;
    this.shape = this.shapeOf(this.glyph.text, this.glyph.arabic);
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

  /** The points of any text. Used by browser tests. */
  shapeOf(text: string, arabic = false): Shape {
    const { points, depth } = this.measure(text, arabic);
    // The middle of a stroke: points about as deep inside it as any point close by.
    const core = (i: number) => depth[i] >= 0.75 * Math.max(...points.map((p, j) => (Math.hypot(p.x - points[i].x, p.y - points[i].y) <= 0.035 ? depth[j] : 0)));
    return shapeOf(points, (STEP / MASK) * 1.5, core);
  }

  /** Draws the shape on a hidden picture and returns points spread over it, and how deep inside the shape each lies. */
  private measure(text: string, arabic = false): { points: Pt[]; depth: number[] } {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = MASK;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const font = (size: number) => `700 ${size}px ${arabic ? ARABIC : FONT}`;
    ctx.font = font(100);
    const rough = ctx.measureText(text);
    const size = (100 * MASK * 0.74) / Math.max(
      rough.actualBoundingBoxLeft + rough.actualBoundingBoxRight, rough.actualBoundingBoxAscent + rough.actualBoundingBoxDescent, 1,
    );
    ctx.font = font(size);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(text);
    ctx.fillText(
      text,
      MASK / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
      (MASK + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
    const { data } = ctx.getImageData(0, 0, MASK, MASK);
    // Distance of every pixel to the edge of the shape, by two sweeps over the picture.
    const far = new Float32Array(MASK * MASK);
    const inside = (x: number, y: number) => data[(y * MASK + x) * 4 + 3] > 128;
    const edge = (x: number, y: number) => (x < 0 || y < 0 || x >= MASK || y >= MASK ? 0 : far[y * MASK + x]);
    for (let y = 0; y < MASK; y++) {
      for (let x = 0; x < MASK; x++) {
        far[y * MASK + x] = inside(x, y) ? Math.min(edge(x - 1, y) + 1, edge(x, y - 1) + 1, edge(x - 1, y - 1) + 1.4, edge(x + 1, y - 1) + 1.4) : 0;
      }
    }
    for (let y = MASK - 1; y >= 0; y--) {
      for (let x = MASK - 1; x >= 0; x--) {
        if (inside(x, y)) far[y * MASK + x] = Math.min(far[y * MASK + x], edge(x + 1, y) + 1, edge(x, y + 1) + 1, edge(x + 1, y + 1) + 1.4, edge(x - 1, y + 1) + 1.4);
      }
    }
    const points: Pt[] = [];
    const depth: number[] = [];
    for (let y = STEP / 2; y < MASK; y += STEP) {
      for (let x = STEP / 2; x < MASK; x += STEP) {
        if (inside(x, y)) { points.push({ x: x / MASK, y: y / MASK }); depth.push(far[y * MASK + x]); }
      }
    }
    const key = `glyph-${text}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, canvas);
    return { points, depth };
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
    this.drawStroke(last ? [last, ...added] : added);
  }

  private lift(): void {
    const stroke = this.current;
    this.current = undefined;
    if (!stroke || this.done) return;
    const verdict = judge(this.shape, this.strokes, this.rules);
    if (verdict === 'done') return this.win();
    if (verdict === 'more') return;
    this.strokes = this.strokes.filter((s) => s !== stroke);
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

  /** Strokes that write the points not yet written, in CSS pixels. Used by browser tests. */
  private plan(shape: Shape, ink: readonly Pt[]): Pt[][] {
    const written = new Set(touched(shape.samples, ink, COVER));
    // Few points, for a slow machine, but none so far from the last that the line between cuts a corner.
    const sparse = (stroke: Pt[]) => stroke.reduce<Pt[]>((kept, p, i) => {
      const last = kept[kept.length - 1];
      return !last || i === stroke.length - 1 || Math.hypot(p.x - last.x, p.y - last.y) >= 0.06 ? [...kept, p] : kept;
    }, []);
    return route(shape.samples.filter((_, i) => !written.has(i)), 0.1).map((stroke) => sparse(stroke)
      .map((p) => ({ x: this.at(p).x / this.u, y: this.at(p).y / this.u })));
  }

  /** Strokes that finish the shape. */
  traceStep(): Pt[][] | null {
    if (this.done || this.current) return null;
    return this.plan(this.shape, this.strokes.flat());
  }

  /** Strokes that write any other text on this paper. */
  routeOf(text: string, arabic = false): Pt[][] { return this.plan(this.shapeOf(text, arabic), []); }
}
