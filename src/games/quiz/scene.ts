import * as Phaser from 'phaser';
import type { GeoProjection } from 'd3-geo';
import { COUNTRIES } from '../../data/countries';
import type { Card } from '../base';
import { QuestionScene } from '../questions';
import { centreOf, drawMap, judgeTap } from './map';

export default class Quiz extends QuestionScene {
  private projection?: GeoProjection;
  private tapAt?: [number, number];

  /** Cards are on the move; browser tests wait for them to land. */
  moving = false;
  private pending: Phaser.Time.TimerEvent[] = [];

  create(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapMap(p.x, p.y));
    this.start();
    this.open();
  }

  private get onMap(): boolean { return this.host.game.kind === 'map'; }
  private get country() { return COUNTRIES.find((c) => c.code === this.item.answer)!; }

  protected ask(): void {
    this.tapAt = undefined;
    this.covered = false;
    this.open();
    this.redraw();
  }

  /** Reads the question, then runs the level's twist before the clock starts. */
  private open(): void {
    this.prompt();
    const { hideAfter, drift, seconds } = this.host.spec;
    const clock = () => this.startTimer(seconds, () => this.resolve(null, false));
    this.host.time(seconds ? 1 : null);
    if (this.onMap) return clock();
    if (hideAfter) {
      this.later(hideAfter * 1000, () => this.cover(clock));
      return;
    }
    if (drift) this.pending.push(this.time.addEvent({ delay: 3000, loop: true, callback: () => this.trade() }));
    clock();
  }

  private later(ms: number, done: () => void): void {
    this.pending.push(this.time.delayedCall(ms, done));
  }

  /** Turns the cards face down and shuffles them like a shell game. */
  private cover(done: () => void): void {
    this.covered = true;
    this.redraw();
    let left = this.host.spec.shuffles;
    const next = () => {
      if (!left--) { this.busy = false; return done(); }
      this.busy = true;
      this.trade(next);
    };
    next();
  }

  /** Two cards trade places. */
  private trade(done?: () => void): void {
    const { choices } = this.item;
    const i = Math.floor(Math.random() * choices.length);
    const j = (i + 1 + Math.floor(Math.random() * (choices.length - 1))) % choices.length;
    const [a, b] = [i, j].map((n) => this.children.getByName(choices[n].id) as Card);
    this.moving = true;
    if (!this.calm) {
      this.tweens.add({ targets: a, x: b.x, y: b.y, duration: 500, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: b, x: a.x, y: a.y, duration: 500, ease: 'Sine.easeInOut' });
    }
    // A timer, not the tween, finishes the move: a rotated phone cancels tweens.
    this.later(600, () => {
      [choices[i], choices[j]] = [choices[j], choices[i]];
      this.moving = false;
      this.redraw();
      done?.();
    });
  }

  protected settle(): void {
    super.settle();
    for (const event of this.pending) event.remove();
    this.pending = [];
    this.moving = false;
  }

  protected show(choice: string | null, right: boolean, streak: number): void {
    this.redraw();
    if (!right) return;
    const card = this.children.list.find((c) => c.name === choice) as Card | undefined;
    const at: [number, number] = this.onMap ? centreOf(this.projection!, this.country) : [card!.x, card!.y];
    this.celebrate(...at, streak);
  }

  draw(): void {
    if (this.onMap) return this.drawWorld();
    const picture = this.item.hidePicture ? undefined : this.item.picture;
    const { arabic } = this.item;
    if (arabic) {
      // The letter being asked about sits above the answers.
      const room = Math.min(this.h * 0.26, 150 * this.u);
      this.arabic(this.w / 2, room / 2, arabic, room * 0.75, this.w * 0.9);
      this.answers(0, room, this.w, this.h - room);
      return;
    }
    // A question picture sits above the answers. On a short board the small one by the question is enough.
    const top = picture && this.h >= 260 * this.u ? Math.min(this.h * 0.26, 170 * this.u) + 8 * this.u : 0;
    if (picture && top) this.picture(picture.src, this.w / 2, top / 2, top * 1.34, top - 8 * this.u);

    this.answers(0, top, this.w, this.h - top);
  }

  private drawWorld(): void {
    if (this.textures.exists('map')) this.textures.remove('map');
    const texture = this.textures.createCanvas('map', Math.ceil(this.w), Math.ceil(this.h))!;
    this.projection = drawMap(texture.getContext(), this.country, {
      width: this.w, height: this.h, unit: this.u, lit: this.item.lit ?? [], world: this.host.spec.world, reveal: !!this.outcome,
    });
    texture.refresh();
    this.add.image(0, 0, 'map').setOrigin(0);
    if (!this.outcome) return;
    const [x, y] = centreOf(this.projection, this.country);
    if (this.tapAt && !this.outcome.right) this.crack(...this.tapAt, 90 * this.u);
    this.add.circle(x, y, 30 * this.u).setStrokeStyle(5 * this.u, 0xe4475b);
    this.picture(this.item.picture!.src, x, y - 62 * this.u, 72 * this.u, 54 * this.u);
  }

  private tapMap(x: number, y: number): void {
    if (this.busy || !this.onMap) return;
    const hit = judgeTap(this.projection!, this.country, x, y, this.u);
    if (hit === null) return;
    this.tapAt = [x, y];
    this.resolve(this.item.answer, hit);
  }

  /** Where to tap for the right answer on a map question, in CSS pixels. Used by browser tests. */
  answerPoint(): { x: number; y: number } | null {
    if (!this.onMap) return null;
    const [x, y] = centreOf(this.projection!, this.country);
    return { x: x / this.u, y: y / this.u };
  }
}
