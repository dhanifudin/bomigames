import * as Phaser from 'phaser';
import type { GeoProjection } from 'd3-geo';
import { COUNTRIES } from '../../data/countries';
import type { Card } from '../base';
import { QuestionScene } from '../questions';
import { centreOf, drawMap, judgeTap } from './map';

export default class Quiz extends QuestionScene {
  private projection?: GeoProjection;
  private tapAt?: [number, number];

  create(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapMap(p.x, p.y));
    this.start();
    this.prompt();
    this.startTimer(this.host.spec.seconds, () => this.resolve(null, false));
  }

  private get onMap(): boolean { return this.host.game.kind === 'map'; }
  private get country() { return COUNTRIES.find((c) => c.code === this.item.answer)!; }

  protected ask(): void {
    this.tapAt = undefined;
    this.prompt();
    this.startTimer(this.host.spec.seconds, () => this.resolve(null, false));
    this.redraw();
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
    const { picture } = this.item;
    // A question picture sits above the answers.
    const top = picture ? Math.min(this.h * 0.26, 170 * this.u) + 8 * this.u : 0;
    if (picture) this.picture(picture.src, this.w / 2, top / 2, top * 1.34, top - 8 * this.u);

    this.answers(0, top, this.w, this.h - top);
  }

  private drawWorld(): void {
    if (this.textures.exists('map')) this.textures.remove('map');
    const texture = this.textures.createCanvas('map', Math.ceil(this.w), Math.ceil(this.h))!;
    this.projection = drawMap(texture.getContext(), this.country, {
      width: this.w, height: this.h, unit: this.u, highlight: this.host.spec.highlight, world: this.host.spec.world, reveal: !!this.outcome,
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
