import type * as Phaser from 'phaser';
import { UI } from '../../core/i18n';
import { SUN } from '../base';
import { QuestionScene } from '../questions';

/** Guess who is meant. Hints come one at a time, and fewer of them earn more coins. */
export default class Guess extends QuestionScene {
  private shown = 1;

  create(): void {
    this.start();
    this.prompt();
  }

  private get hints() { return this.item.hints!; }

  protected get bonus(): number { return this.hints.length - this.shown; }

  protected prompt(): void {
    this.say(this.shown - 1);
  }

  /** Writes a hint above the board and reads it aloud. */
  private say(index: number): void {
    this.host.prompt(this.hints[index].text[this.host.lang]);
  }

  protected ask(): void {
    this.shown = 1;
    this.prompt();
    this.redraw();
  }

  protected show(choice: string | null, right: boolean, streak: number): void {
    this.redraw();
    if (!right) return;
    const card = this.children.getByName(choice!) as Phaser.GameObjects.Container;
    this.celebrate(card.x, card.y, streak);
  }

  private more(): void {
    this.shown++;
    this.say(this.shown - 1);
    this.redraw();
  }

  draw(): void {
    // Hints sit above the animals, or beside them on a phone held sideways.
    const side = this.w > this.h * 1.3;
    const panelW = side ? Math.min(this.w * 0.26, 220 * this.u) : this.w;
    const panelH = side ? this.h : Math.min(this.h * 0.14, 90 * this.u);
    this.drawHints(panelW, panelH, side);
    if (side) this.answers(panelW, 0, this.w - panelW, this.h);
    else this.answers(0, panelH, this.w, this.h - panelH);
  }

  /** Picture hints heard so far (tap to hear again) and the button for the next one. */
  private drawHints(width: number, height: number, stacked: boolean): void {
    const gap = 8 * this.u;
    const size = Math.min(stacked ? width * 0.38 : height * 0.82, 64 * this.u);
    const pictured = this.host.spec.voiceOnly ? []
      : this.hints.slice(0, this.shown).flatMap((hint, i) => (hint.picture ? [{ hint, i }] : []));
    const more = this.shown < this.hints.length && !this.outcome;
    const buttonW = Math.min(stacked ? width * 0.9 : width - 2 * (size + gap) - 2 * gap, 220 * this.u);
    const buttonH = Math.min(size, 52 * this.u);
    // Upright: pictures and button share one row. Sideways: the button goes underneath.
    const rowY = stacked ? height * 0.35 : height / 2;
    const rowW = pictured.length * (size + gap) - gap + (more && !stacked ? buttonW + gap : 0);
    let x = (width - rowW) / 2;
    pictured.forEach(({ hint, i }) => {
      const card = this.card(`hint-${i}`, x + size / 2, rowY, size, size, { onTap: () => this.say(i) });
      card.add(this.picture(hint.picture!.src, 0, 0, size * 0.82, size * 0.82));
      x += size + gap;
    });
    if (!more) return;
    const [bx, by] = stacked ? [width / 2, rowY + size / 2 + buttonH / 2 + gap] : [x + buttonW / 2, rowY];
    const button = this.card('hint', bx, by, buttonW, buttonH, { fill: SUN, onTap: () => this.more() });
    button.add(this.label(0, 0, UI.moreHints[this.host.lang], Math.min(buttonH * 0.42, 22 * this.u), buttonW * 0.92));
  }
}
