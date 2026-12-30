import * as Phaser from 'phaser';
import { BAD, INK, SUN, WHITE, type Card, type Target } from '../base';
import { QuestionScene } from '../questions';

/** Where the flyer waits, as a share of the board. */
const FLYER = 0.82;
/** How far along the way each cloud reaches the flyer. */
const CLOUD_AT = [0.45, 0.75];
/** How far along the way the gates turn blank. */
const BLIND = 0.55;

/** x is a share of the board; `at` is the share of the flight when it arrives. */
interface Cloud { x: number; at: number; gone: boolean; hit?: boolean; view?: Phaser.GameObjects.Graphics }

export default class Fly extends QuestionScene {
  /** Height of the row of gates, and the flyer's place across the board. */
  private row = 0;
  private flyerX = 0.5;
  private gates: Card[] = [];
  private flyer?: Phaser.GameObjects.Container;

  private clouds: Cloud[] = [];
  private blind = false;

  create(): void {
    this.launch();
    const steer = (p: Phaser.Input.Pointer) => this.move(p.x / this.w);
    this.input.on('pointerdown', steer);
    this.input.on('pointermove', steer);
    this.start();
    this.prompt();
  }

  protected ask(): void {
    this.row = 0;
    this.launch();
    this.prompt();
    this.redraw();
  }

  /** Sets up the obstacles for one question. */
  private launch(): void {
    this.blind = false;
    // The first cloud heads for wherever the flyer is, so it has to move.
    this.clouds = CLOUD_AT.slice(0, this.host.spec.clouds)
      .map((at, i) => ({ x: i ? this.otherLane() : this.flyerX, at, gone: false }));
  }

  /** Where the second cloud falls: well away from the first. */
  private otherLane(): number {
    if (Math.abs(this.flyerX - 0.5) >= 0.2) return 1 - this.flyerX;
    return this.flyerX < 0.5 ? 0.82 : 0.18;
  }

  protected show(_: string | null, right: boolean, streak: number): void {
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
    // Moving gates are narrower, to leave room to move in.
    const width = Math.min(lane * (this.host.spec.drift ? 0.74 : 0.92), 220 * this.u);
    const height = this.gateSize;
    const y = this.outcome ? this.h * 0.36 : this.gateY;

    this.gates = choices.map((choice, i) => {
      const card = this.card(choice.id, this.gateX(i, this.outcome ? 0 : this.row), y, width, height, {
        fill: this.blind && !this.outcome ? SUN : WHITE,
      });
      const name = choice.name[this.host.lang];
      if (this.blind && !this.outcome) {
        this.cardBack(card, height * 0.7);
      } else if (choice.arabic) {
        card.add(this.arabic(0, 0, choice.arabic, Math.min(height * 0.6, width * 0.6), width * 0.9));
      } else if (choice.picture) {
        card.add(this.picture(choice.picture.src, 0, -height * 0.12, width * 0.82, height * 0.58));
        card.add(this.label(0, height * 0.33, name, Math.min(20 * this.u, height * 0.18), width * 0.92));
      } else {
        card.add(this.label(0, 0, name, choice.big ? Math.min(height * 0.5, width * 0.45) : Math.min(26 * this.u, width * 0.2), width * 0.9));
      }
      if (this.outcome) {
        if (choice.id === this.outcome.id && !this.outcome.right) this.crack(card.x, card.y, Math.min(width, height));
        if (choice.id === answer && !this.outcome.right) this.glow(card);
        else if (choice.id !== answer && choice.id !== this.outcome.id) card.setAlpha(0.4);
      }
      return card;
    });

    this.flyer = this.drawFlyer();
    for (const cloud of this.clouds) {
      cloud.view = undefined;
      // A dodged cloud is still on its way down.
      if (!cloud.hit && !this.outcome && this.cloudY(cloud) < this.h + this.cloudSize) cloud.view = this.drawCloud(cloud);
    }
  }

  private gateX(i: number, row: number): number {
    const lane = this.w / this.item.choices.length;
    return lane * (i + 0.5) + (this.host.spec.drift ? Math.sin(row * 7) * lane * 0.12 : 0);
  }

  private get cloudSize(): number { return Math.min(this.w * 0.09, this.h * 0.09, 40 * this.u); }

  private cloudY(cloud: Cloud): number {
    return -this.cloudSize + (this.row / cloud.at) * (FLYER * this.h + this.cloudSize);
  }

  private drawCloud(cloud: Cloud): Phaser.GameObjects.Graphics {
    const r = this.cloudSize;
    const g = this.add.graphics({ x: cloud.x * this.w, y: this.cloudY(cloud) });
    const puffs = [[-0.75, 0.15, 0.6], [0.75, 0.15, 0.6], [-0.25, -0.25, 0.75], [0.3, -0.1, 0.7]];
    // The outline is drawn first, slightly larger, so only the outer edge shows.
    g.fillStyle(INK, 1);
    for (const [x, y, size] of puffs) g.fillCircle(x * r, y * r, size * r + 3 * this.u);
    g.fillStyle(0xc3cfdb, 1);
    for (const [x, y, size] of puffs) g.fillCircle(x * r, y * r, size * r);
    return g;
  }

  /** Moves the clouds and takes a heart for flying into one. */
  private drift(): void {
    // Faint while passing over a gate, so that the gate can still be read.
    const gatesEnd = this.gateY + this.gateSize / 2;
    for (const cloud of this.clouds) {
      const y = this.cloudY(cloud);
      cloud.view?.setY(y).setAlpha(y - this.cloudSize < gatesEnd ? 0.45 : 1);
      // Each cloud can only be flown into once, as it passes.
      if (cloud.gone || this.row < cloud.at) continue;
      cloud.gone = true;
      if (Math.abs(cloud.x - this.flyerX) * this.w > this.cloudSize * 1.8) continue;
      cloud.hit = true;
      cloud.view?.destroy();
      cloud.view = undefined;
      const alive = this.host.wrong();
      this.fail(this.flyerX * this.w, FLYER * this.h, 80 * this.u);
      if (!alive) this.after(1400, () => this.host.finish());
    }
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
    this.drift();
    if (this.busy) return;
    if (this.host.spec.gateHide && !this.blind && this.row >= BLIND) {
      this.blind = true;
      this.redraw();
    }
    if (this.row < 1) {
      this.gates.forEach((gate, i) => gate.setPosition(this.gateX(i, this.row), this.gateY));
      return;
    }
    const { choices, answer } = this.item;
    // Whichever gate is nearest counts, since gates may have moved.
    const at = this.flyerX * this.w;
    const distance = (i: number) => Math.abs(this.gateX(i, 1) - at);
    const picked = choices[choices.map((_, i) => i).reduce((best, i) => (distance(i) < distance(best) ? i : best))];
    this.resolve(picked.id, picked.id === answer);
  }

  /** The gates, in CSS pixels. Used by browser tests. */
  targetList(): Target[] {
    return this.gates.map((g) => ({ id: g.name, x: g.x / this.u, y: g.y / this.u, correct: g.name === this.item.answer }));
  }

  /** Where to steer for the right gate. Used by browser tests. */
  answerPoint(): { x: number; y: number } {
    const i = this.item.choices.findIndex((c) => c.id === this.item.answer);
    let x = this.gateX(i, 1) / this.w;
    // Keep clear of a cloud until it has gone by.
    const cloud = this.clouds.find((c) => !c.gone);
    if (cloud && Math.abs(cloud.x - x) < 0.35) x = cloud.x < 0.5 ? Math.min(0.98, cloud.x + 0.4) : Math.max(0.02, cloud.x - 0.4);
    return { x: (x * this.w) / this.u, y: (this.h * 0.97) / this.u };
  }
}
