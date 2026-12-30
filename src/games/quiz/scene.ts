import * as Phaser from 'phaser';
import type { GeoProjection } from 'd3-geo';
import type { Choice } from '../../core/question';
import { COUNTRIES } from '../../data/countries';
import type { Card } from '../base';
import { QuestionScene } from '../questions';
import { centreOf, drawMap, judgeTap } from './map';

/** The choice made on the current question; null id means time ran out. */
interface Outcome { id: string | null; right: boolean }

export default class Quiz extends QuestionScene {
  private outcome?: Outcome;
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
    this.outcome = this.tapAt = undefined;
    this.prompt();
    this.startTimer(this.host.spec.seconds, () => this.resolve(null, false));
    this.redraw();
  }

  protected show(choice: string | null, right: boolean, streak: number): void {
    this.outcome = { id: choice, right };
    this.redraw();
    if (!right) return;
    const card = this.children.list.find((c) => c.name === choice) as Card | undefined;
    const at: [number, number] = this.onMap ? centreOf(this.projection!, this.country) : [card!.x, card!.y];
    this.celebrate(...at, streak);
  }

  draw(): void {
    if (this.onMap) return this.drawWorld();
    const { picture, choices } = this.item;
    // A question picture sits above the answers.
    const top = picture ? Math.min(this.h * 0.26, 170 * this.u) + 8 * this.u : 0;
    if (picture) this.picture(picture.src, this.w / 2, top / 2, top * 1.34, top - 8 * this.u);

    const pictures = !!choices[0].picture;
    const wide = this.w > this.h - top;
    let cols = choices.length > 3 ? 2 : 1;
    if (pictures) cols = wide ? Math.ceil(choices.length / (choices.length > 3 ? 2 : 1)) : choices.length > 2 ? 2 : 1;
    const cells = this.grid(choices.length, cols, 0, top, this.w, this.h - top);

    choices.forEach((choice, i) => {
      const cell = cells[i];
      const ratio = choice.picture ? choice.picture.w / choice.picture.h : 0;
      const width = choice.picture ? Math.min(cell.w * 0.86, cell.h * 0.82 * ratio) : Math.min(cell.w * 0.92, 420 * this.u);
      const height = choice.picture ? width / ratio : Math.min(cell.h * 0.82, 96 * this.u);
      const card = this.card(choice.id, cell.x, cell.y, width, height, {
        fill: choice.picture ? 0xc3cfdb : 0xffffff,
        correct: choice.id === this.item.answer,
        onTap: () => this.resolve(choice.id, choice.id === this.item.answer),
      });
      this.face(card, choice, width, height);
      this.mark(choice, card, cell.x, cell.y, height);
    });
  }

  /** Picture, words or both on a card. */
  private face(card: Card, choice: Choice, width: number, height: number): void {
    const name = choice.name[this.host.lang];
    if (!choice.picture) {
      card.add(this.label(0, 0, name, Math.min(height * 0.42, 30 * this.u), width * 0.9));
      return;
    }
    const room = choice.caption ? 0.64 : 0.86;
    card.add(this.picture(choice.picture.src, 0, choice.caption ? -height * 0.1 : 0, width * 0.86, height * room));
    if (choice.caption) card.add(this.label(0, height * 0.34, name, Math.min(height * 0.17, 24 * this.u), width * 0.9));
  }

  /** Shows what was picked and where the right answer is. */
  private mark(choice: Choice, card: Card, x: number, y: number, size: number): void {
    if (!this.outcome) return;
    const picked = choice.id === this.outcome.id;
    if (picked && !this.outcome.right) {
      // The Saudi flag carries sacred text, so its cross goes in the corner, not across it.
      if (choice.id === 'sa') this.crack(x + card.width / 2, y - card.height / 2, size * 0.5);
      else this.crack(x, y, size);
    }
    if (choice.id !== this.item.answer) {
      card.setAlpha(picked ? 1 : 0.4);
    } else if (!this.outcome.right) {
      this.glow(card);
      if (choice.picture && !choice.caption) {
        this.label(x, y + card.height / 2 - 14 * this.u, choice.name[this.host.lang], 20 * this.u, card.width).setStroke('#ffffff', 6 * this.u);
      }
    }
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
