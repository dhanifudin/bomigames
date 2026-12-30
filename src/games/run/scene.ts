import type * as Phaser from 'phaser';
import { chime } from '../../core/audio';
import type { Choice } from '../../core/question';
import { shuffle } from '../../core/random';
import { BAD, INK, SUN, WHITE } from '../base';
import { QuestionScene } from '../questions';

/** Where the runner stays, and where the ground lies, as shares of the board. */
const RUNNER = 0.2;
const GROUND = 0.84;
/** Milliseconds a jump lasts. */
const AIR = 900;
/** Board widths between one thing on the track and the next. */
const GAP = 0.85;

/** `at` is how far the runner has to go to reach it, in board widths. */
interface Thing { at: number; choice?: Choice; gone: boolean; view?: Phaser.GameObjects.Container }

/**
 * The runner never stops. Answers float by at jumping height: jump to grab
 * the right one and let the others pass overhead. Rocks have to be jumped.
 */
export default class Run extends QuestionScene {
  /** Board widths run since the track was last laid. */
  private distance = 0;
  /** Milliseconds into the jump, or -1 on the ground. */
  private jump = -1;
  private things: Thing[] = [];
  private runner?: Phaser.GameObjects.Container;
  private tufts?: Phaser.GameObjects.Graphics;

  create(): void {
    this.input.on('pointerdown', () => this.leap());
    this.lay();
    this.start();
    this.prompt();
  }

  protected ask(): void {
    this.lay();
    this.prompt();
    this.redraw();
  }

  /** Lays the answers along the track in a new order, with rocks between some of them. */
  private lay(): void {
    this.distance = 0;
    const answers = shuffle(this.item.choices);
    const rocks = new Set(shuffle(answers.map((_, i) => i)).slice(0, this.host.spec.rocks));
    this.things = [];
    let at = 1.1;
    answers.forEach((choice, i) => {
      this.things.push({ at, choice, gone: false });
      at += GAP;
      if (!rocks.has(i)) return;
      this.things.push({ at, gone: false });
      at += GAP;
    });
  }

  /** One jump. Public so that browser tests on slow machines can jump on time. */
  leap(): void {
    if (this.busy || this.jump >= 0) return;
    this.jump = 0;
    chime('flip');
  }

  protected show(_: string | null, right: boolean, streak: number): void {
    this.jump = -1;
    this.redraw();
    if (right) this.celebrate(this.w / 2, this.h * 0.4, streak);
  }

  private get size(): number { return Math.min(this.h * 0.3, this.w * 0.26, 132 * this.u); }
  private get body(): number { return Math.min(this.h * 0.09, 34 * this.u); }
  private get reach(): number { return Math.min(this.h * GROUND - this.body * 2 - this.size * 0.62, this.size * 1.5); }

  /** How high off the ground the runner is, as a share of a full jump. */
  private get height(): number {
    if (this.jump < 0) return 0;
    const t = this.jump / AIR;
    return 4 * t * (1 - t);
  }

  private thingX(thing: Thing): number { return (RUNNER + thing.at - this.distance) * this.w; }

  draw(): void {
    const ground = this.h * GROUND;
    const g = this.add.graphics();
    g.fillStyle(0xa8dc8f, 1).fillRect(0, ground, this.w, this.h - ground);
    g.lineStyle(4 * this.u, INK, 1).lineBetween(0, ground, this.w, ground);
    this.tufts = this.add.graphics({ y: ground });
    this.tufts.lineStyle(3 * this.u, 0x4e9a4a, 1);
    for (let x = 0; x < this.w * 2; x += this.w * 0.17) this.tufts.lineBetween(x, 10 * this.u, x + 14 * this.u, 10 * this.u);

    if (this.outcome) return this.reveal();
    for (const thing of this.things) {
      thing.view = undefined;
      if (thing.gone && thing.choice) continue;
      thing.view = thing.choice ? this.bubble(thing.choice) : this.rock();
      thing.view.setPosition(this.thingX(thing), thing.choice ? ground - this.body - this.reach : ground);
    }
    this.runner = this.drawRunner();
    this.place();
  }

  private bubble(choice: Choice): Phaser.GameObjects.Container {
    const s = this.size;
    const g = this.add.graphics();
    g.fillStyle(INK, 0.16).fillCircle(0, 6 * this.u, s / 2);
    g.fillStyle(WHITE, 1).fillCircle(0, 0, s / 2).lineStyle(4 * this.u, INK, 1).strokeCircle(0, 0, s / 2);
    const box = this.add.container(0, 0, [g]);
    const name = choice.name[this.host.lang];
    if (choice.arabic) box.add(this.arabic(0, 0, choice.arabic, s * 0.44, s * 0.8));
    else if (choice.picture) box.add(this.picture(choice.picture.src, 0, 0, s * 0.68, s * 0.68));
    else box.add(this.label(0, 0, name, choice.big ? s * 0.42 : s * 0.26, s * 0.82));
    return box;
  }

  private rock(): Phaser.GameObjects.Container {
    const r = this.body * 0.9;
    const g = this.add.graphics();
    g.fillStyle(0x8494a7, 1).fillPoints([[-1.2, 0], [-0.8, -0.9], [0, -1.3], [0.9, -0.8], [1.2, 0]]
      .map(([x, y]) => ({ x: x * r, y: y * r })) as Phaser.Math.Vector2[], true);
    g.lineStyle(3 * this.u, INK, 1).strokePoints([[-1.2, 0], [-0.8, -0.9], [0, -1.3], [0.9, -0.8], [1.2, 0]]
      .map(([x, y]) => ({ x: x * r, y: y * r })) as Phaser.Math.Vector2[], false);
    return this.add.container(0, 0, [g]);
  }

  /** The animal or thing the question is about, or else a round little runner. */
  private drawRunner(): Phaser.GameObjects.Container {
    const r = this.body;
    const g = this.add.graphics();
    const runner = this.add.container(RUNNER * this.w, 0, [g]);
    const picture = this.item.hidePicture ? undefined : this.item.picture;
    g.fillStyle(SUN, 1).fillCircle(0, 0, r).lineStyle(4 * this.u, INK, 1).strokeCircle(0, 0, r);
    if (picture) return runner.add(this.picture(picture.src, 0, 0, r * 1.5, r * 1.5));
    g.fillStyle(INK, 1).fillCircle(r * 0.3, -r * 0.2, r * 0.13).fillCircle(r * 0.7, -r * 0.2, r * 0.13);
    g.lineStyle(3 * this.u, INK, 1).beginPath().arc(r * 0.45, r * 0.15, r * 0.3, 0.2, 2.4).strokePath();
    g.fillStyle(BAD, 1).fillRect(-r, -r * 0.75, r * 1.9, r * 0.28);
    return runner;
  }

  /** Puts everything where the distance run and the jump say it is. */
  private place(): void {
    const ground = this.h * GROUND;
    this.runner?.setY(ground - this.body - this.height * this.reach);
    for (const thing of this.things) thing.view?.setX(this.thingX(thing));
    this.tufts?.setX(-((this.distance * this.w) % (this.w * 0.17)));
  }

  /** After an answer: what was grabbed, and the right one if that was wrong. */
  private reveal(): void {
    const { choices, answer } = this.item;
    const shown = choices.filter((c) => c.id === answer || c.id === this.outcome!.id);
    shown.forEach((choice, i) => {
      const x = this.w * (shown.length === 1 ? 0.5 : 0.3 + i * 0.4);
      const view = this.bubble(choice).setPosition(x, this.h * 0.4);
      // Sacred text, as on the Saudi flag, gets its cross beside it, not across it.
      const aside = choice.sacred || choice.id === 'sa' ? this.size * 0.45 : 0;
      if (choice.id !== answer) return void this.crack(x + aside, this.h * 0.4 - aside, this.size * (aside ? 0.4 : 0.8));
      const ring = this.add.graphics({ x, y: this.h * 0.4 });
      ring.lineStyle(7 * this.u, SUN, 1).strokeCircle(0, 0, this.size / 2 + 8 * this.u);
      view.setDepth(1);
    });
  }

  update(_: number, delta: number): void {
    if (this.busy || this.outcome) return;
    const step = Math.min(delta, 100);
    if (this.jump >= 0) this.jump = this.jump + step >= AIR ? -1 : this.jump + step;
    this.distance += step / 1000 / this.host.spec.speed;
    this.place();
    for (const thing of this.things) {
      if (thing.gone || this.distance < thing.at) continue;
      thing.gone = true;
      const high = this.height >= 0.35;
      if (thing.choice) {
        if (high) return this.resolve(thing.choice.id, thing.choice.id === this.item.answer);
        continue;
      }
      if (high) continue;
      const alive = this.host.wrong();
      this.fail(RUNNER * this.w, this.h * GROUND - this.body, 70 * this.u);
      if (!alive) return this.after(1200, () => this.host.finish());
    }
    // Everything has gone by and the answer was not taken: it all comes round again.
    const last = this.things[this.things.length - 1];
    if (this.distance > last.at + 0.4) {
      this.lay();
      this.redraw();
    }
  }

  /** Where to tap when it is time to jump. Used by browser tests. */
  answerPoint(): { x: number; y: number } | null {
    const next = this.things.find((t) => !t.gone);
    if (!next || this.jump >= 0 || this.outcome) return null;
    if (next.choice && next.choice.id !== this.item.answer) return null;
    const wait = (next.at - this.distance) * this.host.spec.speed * 1000;
    return wait < AIR * 0.85 ? { x: this.w / 2 / this.u, y: this.h / 2 / this.u } : null;
  }

  targetList(): never[] { return []; }
}
