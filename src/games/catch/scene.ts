import * as Phaser from 'phaser';
import type { Choice } from '../../core/question';
import { shuffle } from '../../core/random';
import { INK, SUN, type Card, type Target } from '../base';
import { QuestionScene } from '../questions';

/** x and y are shares of the board, so a rotated phone keeps the game going. */
interface Falling { choice: Choice; base: number; x: number; y: number; phase: number; view?: Card }

const LANES = 3;
/** Height of the basket rim, as a share of the board. */
const RIM = 0.84;
/** How far the wind pushes a thing to each side. */
const SWAY = 0.1;
const STONE: Choice = { id: 'stone', name: { id: 'batu', en: 'stone' } };

export default class Catch extends QuestionScene {
  private falling: Falling[] = [];
  private bag: Choice[] = [];
  private basketX = 0.5;
  private basket?: Phaser.GameObjects.Graphics;
  /** Right catches so far, carried above the basket. */
  private counter?: Phaser.GameObjects.Text;
  private since = 9;
  private drops = 0;
  private got = 0;
  private lane = 1;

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
    this.since = 9;
    this.got = 0;
    this.prompt();
    this.redraw();
  }

  protected show(_: string | null, right: boolean, streak: number): void {
    this.falling = [];
    this.redraw();
    if (right) this.celebrate(this.basketX * this.w, RIM * this.h, streak);
  }

  private move(x: number): void {
    if (this.busy) return;
    this.basketX = Phaser.Math.Clamp(x, 0.1, 0.9);
    if (this.basket) this.basket.x = this.basketX * this.w;
    if (this.counter?.active) this.counter.x = this.basketX * this.w;
  }

  private get size() {
    const { picture, arabic, big } = this.item.choices[0];
    const ratio = picture ? picture.w / picture.h : arabic || big ? 1.15 : 2;
    const width = Math.min(this.w / LANES * 0.9, this.h * 0.28 * ratio, 170 * this.u);
    return { width, height: width / ratio };
  }

  draw(): void {
    for (const thing of this.falling) thing.view = this.thingCard(thing);
    const bw = Math.min(this.w / LANES, 150 * this.u) * this.host.spec.basket;
    // A short board (phone on its side) gets a shallow basket, so it is not cut off.
    const depth = Math.min(bw * 0.45, this.h * (1 - RIM) - 4 * this.u);
    const g = this.add.graphics({ x: this.basketX * this.w, y: RIM * this.h });
    g.fillStyle(SUN, 1).fillPoints([{ x: -bw / 2, y: 0 }, { x: bw / 2, y: 0 }, { x: bw * 0.34, y: depth }, { x: -bw * 0.34, y: depth }] as Phaser.Math.Vector2[], true);
    g.lineStyle(4 * this.u, INK, 1).strokePoints([{ x: -bw / 2, y: 0 }, { x: bw / 2, y: 0 }, { x: bw * 0.34, y: depth }, { x: -bw * 0.34, y: depth }] as Phaser.Math.Vector2[], true, true);
    g.lineBetween(-bw * 0.4, depth * 0.45, bw * 0.4, depth * 0.45).lineBetween(0, 0, 0, depth);
    this.basket = g;
    this.counter = this.host.spec.need > 1 && !this.outcome
      ? this.label(this.basketX * this.w, RIM * this.h - 18 * this.u, `${this.got}/${this.host.spec.need}`, 26 * this.u, this.w)
      : undefined;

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
    if (choice.arabic) card.add(this.arabic(0, -height * 0.12, choice.arabic, height * 0.4, width * 0.9));
    card.add(this.label(0, choice.picture || choice.arabic ? height * 0.36 : 0, name, 30 * this.u, width * 0.9));
    this.glow(card);
  }

  private thingCard(thing: Falling): Card {
    const { width, height } = this.size;
    const { picture, name } = thing.choice;
    if (thing.choice === STONE) return this.stone(thing, height * 0.45);
    const card = this.card(thing.choice.id, thing.x * this.w, thing.y * this.h, width, height, { fill: picture ? 0xc3cfdb : 0xffffff });
    const { arabic } = thing.choice;
    card.add(arabic ? this.arabic(0, 0, arabic, height * 0.55, width * 0.9) : picture
      ? this.picture(picture.src, 0, 0, width * 0.84, height * 0.84)
      : this.label(0, 0, name[this.host.lang], height * (thing.choice.big ? 0.55 : 0.4), width * 0.9));
    return card;
  }

  private stone(thing: Falling, r: number): Card {
    const card = this.card('stone', thing.x * this.w, thing.y * this.h, r * 2, r * 2);
    const shape = [[-0.9, 0.2], [-0.55, -0.7], [0.25, -0.95], [0.95, -0.25], [0.75, 0.7], [-0.3, 0.9]]
      .map(([x, y]) => ({ x: x * r, y: y * r })) as Phaser.Math.Vector2[];
    card.face.clear().fillStyle(0x8494a7, 1).fillPoints(shape, true)
      .lineStyle(4 * this.u, INK, 1).strokePoints(shape, true, true)
      .lineStyle(3 * this.u, INK, 0.5).lineBetween(-r * 0.3, -r * 0.3, r * 0.15, r * 0.05);
    return card;
  }

  /** Where a thing is across the board when it has fallen to y. */
  private xAt(thing: Pick<Falling, 'base' | 'phase'>, y: number): number {
    if (!this.host.spec.wind) return thing.base;
    // The wind never carries anything past the edge of the board.
    const edge = (this.size.width / 2 + 6 * this.u) / this.w;
    return Phaser.Math.Clamp(thing.base + Math.sin(y * 7 + thing.phase) * SWAY, edge, 1 - edge);
  }

  private drop(): void {
    const { stones, need } = this.host.spec;
    this.drops++;
    this.lane = (this.lane + 1 + Math.floor(Math.random() * (LANES - 1))) % LANES;
    let choice = STONE;
    if (!stones || this.drops % stones) {
      if (!this.bag.length) {
        // With many choices, or two to catch, the right one is added twice to keep the wait short.
        const right = this.item.choices.find((c) => c.id === this.item.answer)!;
        this.bag = shuffle(this.item.choices.length > 3 || need > 1 ? [...this.item.choices, right] : this.item.choices);
      }
      choice = this.bag.pop()!;
    }
    const thing: Falling = { choice, base: (this.lane + 0.5) / LANES, x: 0, y: -0.1, phase: Math.random() * Math.PI * 2 };
    thing.x = this.xAt(thing, thing.y);
    thing.view = this.thingCard(thing);
    this.falling.push(thing);
    if (this.basket) this.children.bringToTop(this.basket);
    if (this.counter) this.children.bringToTop(this.counter);
  }

  private remove(thing: Falling): void {
    thing.view?.destroy();
    this.falling.splice(this.falling.indexOf(thing), 1);
  }

  /** Half the width that counts as caught. */
  private get reach(): number {
    return (0.5 / LANES + 0.02) * this.host.spec.basket;
  }

  private land(thing: Falling): void {
    if (thing.choice === STONE) {
      this.remove(thing);
      const alive = this.host.wrong();
      this.fail(this.basketX * this.w, RIM * this.h, 80 * this.u);
      if (!alive) this.after(1400, () => this.host.finish());
      return;
    }
    const right = thing.choice.id === this.item.answer;
    if (right && ++this.got < this.host.spec.need) {
      this.falling.splice(this.falling.indexOf(thing), 1);
      this.redraw();
      const mark = this.tick(this.basketX * this.w, RIM * this.h);
      this.tweens.add({ targets: mark, alpha: 0, delay: 500, duration: 300, onComplete: () => mark.destroy() });
      return;
    }
    this.resolve(thing.choice.id, right);
  }

  update(_: number, delta: number): void {
    if (this.busy) return;
    const { speed, gap } = this.host.spec;
    const step = Math.min(delta, 100) / 1000 / speed;
    this.since += step;
    if (this.since >= gap) {
      this.since = 0;
      this.drop();
    }
    for (const thing of [...this.falling]) {
      const before = thing.y;
      thing.y += step;
      thing.x = this.xAt(thing, thing.y);
      thing.view?.setPosition(thing.x * this.w, thing.y * this.h);
      // Caught when it crosses the rim above the basket.
      if (before < RIM && thing.y >= RIM && Math.abs(thing.x - this.basketX) < this.reach) return this.land(thing);
      if (thing.y > 1.15) this.remove(thing);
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
    let x = want ? this.xAt(want, RIM) : 0.5;
    // Step aside while something else is about to land there first.
    const first = coming[0];
    if (first && first.choice.id !== this.item.answer) {
      const there = this.xAt(first, RIM);
      if (!want || Math.abs(there - x) <= this.reach + 0.03) x = there < 0.5 ? 0.9 : 0.1;
    }
    return { x: (x * this.w) / this.u, y: (this.h * 0.95) / this.u };
  }
}
