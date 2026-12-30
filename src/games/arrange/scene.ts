import type * as Phaser from 'phaser';
import { INK, SUN, WHITE } from '../base';
import { QuestionScene } from '../questions';

/** Build a word by tapping its letters in reading order, right to left. */
export default class Arrange extends QuestionScene {
  /** How many letters are in place. */
  private placed = 0;
  /** Tiles already used, by their number. */
  private used = new Set<string>();
  /** The word is showing above the slots. */
  private showWord = true;
  private hideTimer?: Phaser.Time.TimerEvent;

  create(): void {
    this.start();
    this.ask();
  }

  protected ask(): void {
    this.placed = 0;
    this.used.clear();
    this.prompt();
    this.flash();
    this.redraw();
  }

  /** Shows the word for as long as the level allows. */
  private flash(): void {
    this.showWord = true;
    this.hideTimer?.remove();
    const { peek } = this.host.spec;
    if (peek === Infinity) return;
    this.hideTimer = this.time.delayedCall(peek * 1000, () => { this.showWord = false; this.redraw(); });
  }

  protected show(_: string | null, right: boolean, streak: number): void {
    this.hideTimer?.remove();
    this.showWord = true;
    this.redraw();
    if (right) this.celebrate(this.w / 2, this.h * 0.4, streak);
  }

  private tap(id: string, char: string): void {
    const { pieces, answer } = this.item;
    if (char !== pieces![this.placed]) return this.resolve(id, false);
    this.used.add(id);
    if (++this.placed === pieces!.length) return this.resolve(answer, true);
    this.redraw();
  }

  draw(): void {
    const { pieces, choices, arabic } = this.item;
    const missed = this.outcome && !this.outcome.right;
    const wordH = this.h * 0.24;
    if (this.showWord || missed) this.arabic(this.w / 2, wordH / 2, arabic!, wordH * 0.78, this.w * 0.9);
    else {
      // The word is gone; a card with its speaker says it was there.
      this.card('gone', this.w / 2, wordH / 2, wordH * 0.9, wordH * 0.7, { fill: SUN }).add(this.speaker(wordH * 0.4));
    }

    // Slots fill from the right, the way the word is read.
    const slot = Math.min(this.w * 0.9 / pieces!.length, this.h * 0.24, 110 * this.u);
    const left = (this.w - slot * pieces!.length) / 2;
    pieces!.forEach((char, i) => {
      const x = left + slot * (pieces!.length - 1 - i) + slot / 2;
      const filled = i < this.placed || !!this.outcome;
      const card = this.card(`slot-${i}`, x, this.h * 0.4, slot * 0.86, slot * 0.86, { fill: filled ? WHITE : 0xe3e8ef });
      if (filled) card.add(this.arabic(0, 0, char, slot * 0.45, slot * 0.7));
      else if (i === this.placed) card.add(this.add.circle(0, slot * 0.28, 5 * this.u, INK));
    });

    const top = this.h * 0.54;
    const cols = this.bestCols(choices.length, this.w, this.h - top, 1);
    const cells = this.grid(choices.length, cols, 0, top, this.w, this.h - top);
    choices.forEach((choice, i) => {
      if (this.used.has(choice.id) || this.outcome?.right) return;
      const size = Math.min(cells[i].w * 0.82, cells[i].h * 0.82, 120 * this.u);
      const card = this.card(choice.id, cells[i].x, cells[i].y, size, size, {
        correct: choice.arabic === pieces![this.placed],
        onTap: () => this.tap(choice.id, choice.arabic!),
      });
      card.add(this.arabic(0, 0, choice.arabic!, size * 0.55, size * 0.85));
      if (missed && choice.id === this.outcome!.id) this.crack(cells[i].x + size / 2, cells[i].y - size / 2, size * 0.5);
    });
  }
}
