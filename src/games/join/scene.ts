import type * as Phaser from 'phaser';
import { chime, playClip } from '../../core/audio';
import { UI } from '../../core/i18n';
import type { Pair, Pic } from '../../core/question';
import { shuffle } from '../../core/random';
import { BoardScene, GOOD, INK, WHITE, type Card } from '../base';
import type { GameHost } from '../types';

type Side = 0 | 1;
interface End { pair: Pair; side: Side }

/**
 * Join each thing on the left to its partner on the right by drawing a line
 * between them. A line to the wrong partner costs a heart and springs back.
 */
export default class Join extends BoardScene {
  private rounds: Pair[][];
  private order: [Pair[], Pair[]] = [[], []];
  private joined = new Set<Pair>();
  private from?: End;
  private pointer = { x: 0, y: 0 };
  private spots = new Map<string, { x: number; y: number; w: number; h: number }>();
  private rope?: Phaser.GameObjects.Graphics;

  constructor(host: GameHost) {
    super(host);
    const { rounds, choices } = host.spec;
    this.rounds = Array.from({ length: rounds }, () => host.game.pairs!({ ...host.spec, count: choices }));
  }

  private get pairs(): Pair[] { return this.rounds[0]; }

  preload(): void {
    this.loadPics(this.rounds.flat().map((p) => p.picture).filter((p): p is Pic => !!p));
  }

  create(): void {
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointer = { x: p.x, y: p.y };
      this.stretch();
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p.x, p.y));
    this.input.on('pointerupoutside', () => this.drop(-1, -1));
    this.start();
    this.ask();
  }

  private ask(): void {
    this.joined.clear();
    this.order = [shuffle(this.pairs), shuffle(this.pairs)];
    this.host.prompt(UI.joinUp[this.host.lang], undefined, undefined, this.host.lang);
    this.redraw();
  }

  private name(end: End): string { return `${end.side}:${end.pair.key ?? end.pair.id}`; }

  private grab(end: End): void {
    if (this.joined.has(end.pair)) return;
    this.from = end;
    const spot = this.spots.get(this.name(end))!;
    this.pointer = { x: spot.x, y: spot.y };
    // A written word stays silent when a speaker is its partner: reading it is the task.
    const silent = end.pair.faces?.[1]?.sound && end.side === 0;
    if (end.pair.clip && !silent) playClip(end.pair.clip);
    else chime('flip');
  }

  /** The line from the held end to the finger. */
  private stretch(): void {
    const g = this.rope?.clear();
    if (!g || !this.from) return;
    const spot = this.spots.get(this.name(this.from))!;
    g.lineStyle(8 * this.u, INK, 1).lineBetween(spot.x, spot.y, this.pointer.x, this.pointer.y);
    g.fillStyle(INK, 1).fillCircle(this.pointer.x, this.pointer.y, 9 * this.u);
  }

  private drop(x: number, y: number): void {
    const from = this.from;
    this.from = undefined;
    this.rope?.clear();
    if (!from) return;
    const side = (1 - from.side) as Side;
    const pair = this.order[side].find((p) => {
      const s = this.spots.get(this.name({ pair: p, side }))!;
      return Math.abs(x - s.x) <= s.w / 2 && Math.abs(y - s.y) <= s.h / 2;
    });
    if (!pair || this.joined.has(pair)) return;
    if (pair !== from.pair) {
      const alive = this.host.wrong();
      // Words of the Quran are never crossed out.
      if (this.host.game.stages) this.cameras.main.shake(160, 0.005);
      else this.fail(x, y, 70 * this.u);
      if (!alive) this.after(1100, () => this.host.finish());
      return;
    }
    this.joined.add(pair);
    const streak = this.host.right();
    this.host.stamp(pair.id);
    this.redraw();
    this.celebrate(x, y, streak);
    this.host.say(pair.name[this.host.lang], pair.clip);
    if (this.joined.size < this.pairs.length) return;
    this.after(1300, () => {
      if (this.rounds.length === 1) return this.host.finish();
      this.rounds.shift();
      this.ask();
    });
  }

  draw(): void {
    const rows = this.pairs.length;
    const cardW = Math.min(this.w * 0.34, 190 * this.u);
    const cardH = Math.min((this.h / rows) * 0.84, cardW);
    const xs = [this.w * 0.06 + cardW / 2, this.w * 0.94 - cardW / 2];
    this.spots.clear();
    for (const side of [0, 1] as Side[]) {
      this.order[side].forEach((pair, row) => {
        this.spots.set(this.name({ pair, side }), { x: xs[side], y: (this.h * (row + 0.5)) / rows, w: cardW, h: cardH });
      });
    }
    // Lines lie under the cards, from inner edge to inner edge.
    const lines = this.add.graphics();
    lines.lineStyle(8 * this.u, GOOD, 1);
    for (const pair of this.joined) {
      const [a, b] = [this.spots.get(this.name({ pair, side: 0 }))!, this.spots.get(this.name({ pair, side: 1 }))!];
      lines.lineBetween(a.x + cardW / 2, a.y, b.x - cardW / 2, b.y);
    }
    for (const side of [0, 1] as Side[]) {
      for (const pair of this.order[side]) {
        const end = { pair, side };
        const spot = this.spots.get(this.name(end))!;
        const done = this.joined.has(pair);
        const card = this.card(`end-${this.name(end)}`, spot.x, spot.y, cardW, cardH, done ? {} : { onTap: () => this.grab(end) });
        if (done) this.paint(card, cardW, cardH, WHITE, GOOD);
        this.face(card, pair, side, cardW, cardH);
      }
    }
    this.rope = this.add.graphics().setDepth(5);
    this.stretch();
  }

  private face(card: Card, pair: Pair, side: Side, width: number, height: number): void {
    const face = pair.faces?.[side];
    if (face?.arabic) card.add(this.arabic(0, 0, face.arabic, height * 0.48, width * 0.9));
    else if (face?.text) card.add(this.label(0, 0, face.text, height * 0.36, width * 0.88));
    else if (face?.dots) card.add(this.dots(face.dots, width * 0.8, height * 0.8));
    else if (face) card.add(this.speaker(height * 0.6));
    else if (side === 0 && pair.picture) card.add(this.picture(pair.picture.src, 0, 0, width * 0.86, height * 0.86));
    else card.add(this.label(0, 0, pair.name[this.host.lang], height * 0.26, width * 0.88));
  }

  /** The next right line, in CSS pixels. Used by browser tests. */
  dragStep(): { from: { x: number; y: number }; to: { x: number; y: number } } | null {
    const pair = this.from ? undefined : this.order[0].find((p) => !this.joined.has(p));
    if (!pair) return null;
    const [a, b] = [this.spots.get(this.name({ pair, side: 0 }))!, this.spots.get(this.name({ pair, side: 1 }))!];
    return { from: { x: a.x / this.u, y: a.y / this.u }, to: { x: b.x / this.u, y: b.y / this.u } };
  }
}
