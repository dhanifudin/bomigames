import * as Phaser from 'phaser';
import type { Choice } from '../../core/question';
import { shuffle } from '../../core/random';
import { INK, SUN, type Card, type Target } from '../base';
import { QuestionScene } from '../questions';

/** x and y are shares of the board, so a rotated phone keeps the game going. */
interface Falling { choice: Choice; x: number; y: number; view?: Card }

const LANES = 3;
/** Height of the basket rim, as a share of the board. */
const RIM = 0.84;
/** How far one thing falls before the next appears. */
const GAP = 0.4;

export default class Catch extends QuestionScene {
  private falling: Falling[] = [];
  private bag: Choice[] = [];
  private basketX = 0.5;
  private basket?: Phaser.GameObjects.Graphics;
  private since = GAP;
  private lane = 1;
  private outcome?: { right: boolean };

  create(): void {
    const steer = (p: Phaser.Input.Pointer) => this.move(p.x / this.w);
    this.input.on('pointerdown', steer);
    this.input.on('pointermove', steer);
    this.start();
    this.prompt();
  }

  protected ask(): void {
    this.falling = [];
    this.bag = [];
    this.since = GAP;
    this.outcome = undefined;
    this.prompt();
    this.redraw();
  }

  protected show(_: string | null, right: boolean, streak: number): void {
    this.outcome = { right };
    this.falling = [];
    this.redraw();
    if (right) this.celebrate(this.basketX * this.w, RIM * this.h, streak);
  }

  private move(x: number): void {
    if (this.busy) return;
    this.basketX = Phaser.Math.Clamp(x, 0.1, 0.9);
    if (this.basket) this.basket.x = this.basketX * this.w;
  }

  private get size() {
    const picture = this.item.choices[0].picture;
    const ratio = picture ? picture.w / picture.h : 2;
    const width = Math.min(this.w / LANES * 0.9, this.h * 0.28 * ratio, 170 * this.u);
    return { width, height: width / ratio };
  }

  draw(): void {
    for (const thing of this.falling) thing.view = this.thingCard(thing);
    const bw = Math.min(this.w / LANES, 150 * this.u);
    // A short board (phone on its side) gets a shallow basket, so it is not cut off.
    const depth = Math.min(bw * 0.45, this.h * (1 - RIM) - 4 * this.u);
    const g = this.add.graphics({ x: this.basketX * this.w, y: RIM * this.h });
    g.fillStyle(SUN, 1).fillPoints([{ x: -bw / 2, y: 0 }, { x: bw / 2, y: 0 }, { x: bw * 0.34, y: depth }, { x: -bw * 0.34, y: depth }] as Phaser.Math.Vector2[], true);
    g.lineStyle(4 * this.u, INK, 1).strokePoints([{ x: -bw / 2, y: 0 }, { x: bw / 2, y: 0 }, { x: bw * 0.34, y: depth }, { x: -bw * 0.34, y: depth }] as Phaser.Math.Vector2[], true, true);
    g.lineBetween(-bw * 0.4, depth * 0.45, bw * 0.4, depth * 0.45).lineBetween(0, 0, 0, depth);
    this.basket = g;

    if (this.outcome && !this.outcome.right) this.reveal();
  }

  /** After a wrong catch, shows the thing that should have been caught. */
  private reveal(): void {
    const choice = this.item.choices.find((c) => c.id === this.item.answer)!;
    const width = Math.min(this.w * 0.7, 300 * this.u);
    const height = Math.min(this.h * 0.4, 220 * this.u);
    const card = this.card('reveal', this.w / 2, this.h * 0.4, width, height);
    const name = choice.name[this.host.lang];
    if (choice.picture) card.add(this.picture(choice.picture.src, 0, -height * 0.1, width * 0.86, height * 0.66));
    card.add(this.label(0, choice.picture ? height * 0.36 : 0, name, 30 * this.u, width * 0.9));
    this.glow(card);
  }

  private thingCard(thing: Falling): Card {
    const { width, height } = this.size;
    const { picture, name } = thing.choice;
    const card = this.card(thing.choice.id, thing.x * this.w, thing.y * this.h, width, height, { fill: picture ? 0xc3cfdb : 0xffffff });
    card.add(picture
      ? this.picture(picture.src, 0, 0, width * 0.84, height * 0.84)
      : this.label(0, 0, name[this.host.lang], height * 0.4, width * 0.9));
    return card;
  }

  private drop(): void {
    if (!this.bag.length) {
      // With many choices the right one is added twice, so the wait stays short.
      const right = this.item.choices.find((c) => c.id === this.item.answer)!;
      this.bag = shuffle(this.item.choices.length > 3 ? [...this.item.choices, right] : this.item.choices);
    }
    this.lane = (this.lane + 1 + Math.floor(Math.random() * (LANES - 1))) % LANES;
    const thing: Falling = { choice: this.bag.pop()!, x: (this.lane + 0.5) / LANES, y: -0.1 };
    thing.view = this.thingCard(thing);
    this.falling.push(thing);
    if (this.basket) this.children.bringToTop(this.basket);
  }

  update(_: number, delta: number): void {
    if (this.busy) return;
    const step = Math.min(delta, 100) / 1000 / this.host.spec.speed;
    this.since += step;
    if (this.since >= GAP) {
      this.since = 0;
      this.drop();
    }
    for (const thing of [...this.falling]) {
      const before = thing.y;
      thing.y += step;
      if (thing.view) thing.view.y = thing.y * this.h;
      // Caught when it crosses the rim above the basket.
      if (before < RIM && thing.y >= RIM && Math.abs(thing.x - this.basketX) < 0.5 / LANES + 0.02) {
        return this.resolve(thing.choice.id, thing.choice.id === this.item.answer);
      }
      if (thing.y > 1.15) {
        thing.view?.destroy();
        this.falling.splice(this.falling.indexOf(thing), 1);
      }
    }
  }

  /** Falling things, in CSS pixels. Used by browser tests. */
  targetList(): Target[] {
    return this.falling.filter((f) => f.y > 0 && f.y < RIM).map((f) => ({
      id: f.choice.id, x: (f.x * this.w) / this.u, y: (f.y * this.h) / this.u, correct: f.choice.id === this.item.answer,
    }));
  }

  /** Where the basket should go to catch only the right thing. Used by browser tests. */
  answerPoint(): { x: number; y: number } {
    const coming = this.falling.filter((f) => f.y < RIM).sort((a, b) => b.y - a.y);
    const want = coming.find((f) => f.choice.id === this.item.answer);
    let lane = want ? Math.floor(want.x * LANES) : 0;
    // Step aside while something else is about to land in that lane first.
    const first = coming[0];
    if (first && first.choice.id !== this.item.answer && Math.floor(first.x * LANES) === lane) lane = (lane + 1) % LANES;
    return { x: ((lane + 0.5) / LANES) * this.w / this.u, y: (this.h * 0.95) / this.u };
  }
}
