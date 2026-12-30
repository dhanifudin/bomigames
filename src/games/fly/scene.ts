import * as Phaser from 'phaser';
import { BAD, INK, SUN, WHITE, type Card, type Target } from '../base';
import { QuestionScene } from '../questions';

/** Where the flyer waits, as a share of the board. */
const FLYER = 0.82;

export default class Fly extends QuestionScene {
  /** Height of the row of gates, and the flyer's place across the board. */
  private row = 0;
  private flyerX = 0.5;
  private gates: Card[] = [];
  private flyer?: Phaser.GameObjects.Container;
  private outcome?: { id: string | null; right: boolean };

  create(): void {
    const steer = (p: Phaser.Input.Pointer) => this.move(p.x / this.w);
    this.input.on('pointerdown', steer);
    this.input.on('pointermove', steer);
    this.start();
    this.prompt();
  }

  protected ask(): void {
    this.row = 0;
    this.outcome = undefined;
    this.prompt();
    this.redraw();
  }

  protected show(choice: string | null, right: boolean, streak: number): void {
    this.outcome = { id: choice, right };
    this.row = 0.45;
    this.redraw();
    if (right) this.celebrate(this.flyerX * this.w, this.row * this.h, streak);
  }

  private move(x: number): void {
    if (this.busy) return;
    this.flyerX = Phaser.Math.Clamp(x, 0.02, 0.98);
    if (this.flyer) this.flyer.x = this.flyerX * this.w;
  }

  private get gateSize(): number { return Math.min(this.h * 0.34, 150 * this.u); }
  private get gateY(): number {
    const top = this.gateSize / 2 + 4 * this.u;
    return top + this.row * (FLYER * this.h - top);
  }

  draw(): void {
    const { choices, answer } = this.item;
    // Four names side by side are too small to read on the narrowest phones.
    if (choices.length > 3 && this.w < 360 * this.u) choices.splice(choices.findIndex((c) => c.id !== answer), 1);
    const lane = this.w / choices.length;
    const width = Math.min(lane * 0.92, 220 * this.u);
    const height = this.gateSize;
    const y = this.outcome ? this.h * 0.36 : this.gateY;

    this.gates = choices.map((choice, i) => {
      const card = this.card(choice.id, lane * (i + 0.5), y, width, height);
      const name = choice.name[this.host.lang];
      if (choice.picture) {
        card.add(this.picture(choice.picture.src, 0, -height * 0.12, width * 0.82, height * 0.58));
        card.add(this.label(0, height * 0.33, name, Math.min(20 * this.u, height * 0.18), width * 0.92));
      } else {
        card.add(this.label(0, 0, name, Math.min(26 * this.u, width * 0.2), width * 0.9));
      }
      if (this.outcome) {
        if (choice.id === this.outcome.id && !this.outcome.right) this.crack(card.x, card.y, Math.min(width, height));
        if (choice.id === answer && !this.outcome.right) this.glow(card);
        else if (choice.id !== answer && choice.id !== this.outcome.id) card.setAlpha(0.4);
      }
      return card;
    });

    this.flyer = this.drawFlyer();
  }

  /** The animal in a bubble when the question has one, otherwise a rocket. */
  private drawFlyer(): Phaser.GameObjects.Container {
    const s = Math.min(this.w * 0.11, this.h * 0.12, 56 * this.u);
    const g = this.add.graphics();
    const flyer = this.add.container(this.flyerX * this.w, FLYER * this.h, [g]);
    const picture = this.host.game.kind === 'capital' ? undefined : this.item.picture;
    if (picture) {
      g.fillStyle(SUN, 1).fillEllipse(0, s * 1.25, s * 0.7, s * 0.5);
      g.fillStyle(WHITE, 0.95).fillCircle(0, 0, s).lineStyle(4 * this.u, INK, 1).strokeCircle(0, 0, s);
      flyer.add(this.picture(picture.src, 0, 0, s * 1.5, s * 1.5));
    } else {
      g.fillStyle(BAD, 1).fillTriangle(-s, s, -s * 0.4, 0, -s * 0.4, s).fillTriangle(s, s, s * 0.4, 0, s * 0.4, s)
        .fillTriangle(0, -s * 1.5, -s * 0.5, -s * 0.6, s * 0.5, -s * 0.6);
      g.fillStyle(WHITE, 1).fillRect(-s * 0.5, -s * 0.6, s, s * 1.6);
      g.lineStyle(3 * this.u, INK, 1).strokeRect(-s * 0.5, -s * 0.6, s, s * 1.6);
      g.fillStyle(0x8fd3f4, 1).fillCircle(0, -s * 0.15, s * 0.28).strokeCircle(0, -s * 0.15, s * 0.28);
      g.fillStyle(0xf4811f, 1).fillTriangle(-s * 0.35, s, s * 0.35, s, 0, s * 1.6);
    }
    return flyer;
  }

  update(_: number, delta: number): void {
    if (this.busy) return;
    // Gates take a little longer than a falling object: there is more to read.
    this.row += Math.min(delta, 100) / 1000 / (this.host.spec.speed * 1.4);
    if (this.row < 1) {
      for (const gate of this.gates) gate.y = this.gateY;
      return;
    }
    const { choices, answer } = this.item;
    const picked = choices[Math.min(choices.length - 1, Math.floor(this.flyerX * choices.length))];
    this.resolve(picked.id, picked.id === answer);
  }

  /** The gates, in CSS pixels. Used by browser tests. */
  targetList(): Target[] {
    return this.gates.map((g) => ({ id: g.name, x: g.x / this.u, y: g.y / this.u, correct: g.name === this.item.answer }));
  }

  /** Where to steer for the right gate. Used by browser tests. */
  answerPoint(): { x: number; y: number } {
    const gate = this.targetList().find((g) => g.correct)!;
    return { x: gate.x, y: (this.h * 0.97) / this.u };
  }
}
