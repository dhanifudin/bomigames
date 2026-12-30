import type * as Phaser from 'phaser';
import type { Choice } from '../../core/question';
import { INK, SUN, WHITE } from '../base';
import { QuestionScene } from '../questions';

/** What a tile stands for: its letter, or for a picture its own id. */
const pieceOf = (choice: Choice) => choice.arabic ?? choice.id;

/**
 * Tap the pieces in order. Letters make a word, filled in from the right as it
 * is read; planets line up from the left, outwards from the Sun.
 */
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
    const { peek } = this.host.spec;
    this.showWord = peek > 0;
    this.hideTimer?.remove();
    if (peek === Infinity || peek === 0) return;
    this.hideTimer = this.time.delayedCall(peek * 1000, () => { this.showWord = false; this.redraw(); });
  }

  protected show(_: string | null, right: boolean, streak: number): void {
    this.hideTimer?.remove();
    this.showWord = true;
    this.redraw();
    if (right) this.celebrate(this.w / 2, this.h * 0.4, streak);
  }

  private tap(id: string, piece: string): void {
    const { pieces, answer } = this.item;
    if (piece !== pieces![this.placed]) return this.resolve(id, false);
    this.used.add(id);
    if (++this.placed === pieces!.length) return this.resolve(answer, true);
    this.redraw();
  }

  /** A letter, or a planet with its name. */
  private tile(choice: Choice, size: number) {
    if (choice.arabic) return [this.arabic(0, 0, choice.arabic, size * 0.55, size * 0.85)];
    const { src } = choice.picture!;
    if (!this.host.spec.names) return [this.picture(src, 0, 0, size * 0.82, size * 0.82)];
    return [this.picture(src, 0, -size * 0.11, size * 0.68, size * 0.68), this.label(0, size * 0.34, choice.name[this.host.lang], size * 0.17, size * 0.92)];
  }

  draw(): void {
    const { pieces, choices, arabic, board } = this.item;
    const planets = !arabic;
    // Picture clues need more room than a word or the Sun.
    const clues = board?.image;
    const missed = this.outcome && !this.outcome.right;
    const wordH = this.h * (clues ? 0.34 : 0.24);
    const of = (piece: string) => choices.find((c) => pieceOf(c) === piece)!;
    if (planets) {
      // The order is for the child to know. It is shown only after a mistake.
      if (missed) {
        const step = Math.min(this.w * 0.94 / pieces!.length, wordH * 0.8, 90 * this.u);
        pieces!.forEach((piece, i) => this.picture(of(piece).picture!.src, this.w / 2 + (i - (pieces!.length - 1) / 2) * step, wordH / 2, step * 0.9, step * 0.9));
      } else if (clues) {
        this.picture(clues.src, this.w / 2, wordH / 2, this.w * 0.97, wordH * 0.96);
      } else {
        // The Sun or a flag marks the end to count from.
        // Counting backwards starts at the other end.
        const x = this.host.spec.reverse ? this.w - wordH * 0.6 : wordH * 0.6;
        this.picture(this.item.board!.picture!.src, x, wordH / 2, wordH * 0.85, wordH * 0.85);
      }
    } else if (this.showWord || missed) {
      this.arabic(this.w / 2, wordH / 2, arabic, wordH * 0.78, this.w * 0.9);
    } else {
      // The word is not written; a card with a speaker says to listen.
      this.card('gone', this.w / 2, wordH / 2, wordH * 0.9, wordH * 0.7, { fill: SUN }).add(this.speaker(wordH * 0.4));
    }

    // Words fill from the right, the way they are read.
    const slot = Math.min(this.w * (planets ? 0.96 : 0.9) / pieces!.length, this.h * (clues ? 0.17 : 0.24), 110 * this.u);
    const left = (this.w - slot * pieces!.length) / 2;
    pieces!.forEach((piece, i) => {
      const x = left + slot * (planets ? i : pieces!.length - 1 - i) + slot / 2;
      const filled = i < this.placed || !!this.outcome;
      const card = this.card(`slot-${i}`, x, this.h * (clues ? 0.45 : 0.4), slot * 0.86, slot * 0.86, { fill: filled ? WHITE : 0xe3e8ef });
      if (filled && planets) card.add(this.picture(of(piece).picture!.src, 0, 0, slot * 0.7, slot * 0.7));
      else if (filled) card.add(this.arabic(0, 0, piece, slot * 0.45, slot * 0.7));
      else if (i === this.placed) card.add(this.add.circle(0, slot * 0.28, 5 * this.u, INK));
    });

    const top = this.h * (clues ? 0.56 : 0.54);
    const cols = this.bestCols(choices.length, this.w, this.h - top, 1);
    const cells = this.grid(choices.length, cols, 0, top, this.w, this.h - top);
    choices.forEach((choice, i) => {
      if (this.used.has(choice.id) || this.outcome?.right) return;
      const size = Math.min(cells[i].w * 0.86, cells[i].h * 0.86, 120 * this.u);
      const card = this.card(choice.id, cells[i].x, cells[i].y, size, size, {
        correct: pieceOf(choice) === pieces![this.placed],
        onTap: () => this.tap(choice.id, pieceOf(choice)),
      });
      card.add(this.tile(choice, size));
      if (missed && choice.id === this.outcome!.id) this.crack(cells[i].x + size / 2, cells[i].y - size / 2, size * 0.5);
    });
  }
}
