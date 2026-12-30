import type { Choice, Pic, Question } from '../core/question';
import { shuffle } from '../core/random';
import { BoardScene, SUN, type Card } from './base';
import type { GameHost } from './types';

/**
 * Shared flow for games that ask one question at a time: hearts, marks,
 * the reveal after a miss, and bringing missed questions back.
 */
export abstract class QuestionScene extends BoardScene {
  protected queue: Question[];
  private missed = new Set<string>();
  /** The choice made on the current question; a null id means time ran out. */
  protected outcome?: { id: string | null; right: boolean };

  /** Answer cards are face down. */
  protected covered = false;

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.questions!(host.spec);
  }

  protected get item(): Question { return this.queue[0]; }

  preload(): void {
    this.loadPics(this.queue.flatMap((q) => [q.picture, q.board?.picture, q.board?.image, ...q.choices.map((c) => c.picture), ...(q.hints ?? []).map((h) => h.picture)]).filter((p): p is Pic => !!p));
  }

  /** Puts the current question on screen and resets the board state. */
  protected abstract ask(): void;
  /** Redraws with the outcome showing, and celebrates a right answer. */
  protected abstract show(choice: string | null, right: boolean, streak: number): void;

  protected prompt(): void {
    const { prompt, picture, clip } = this.item;
    this.host.prompt(prompt[this.host.lang], this.item.hidePicture ? undefined : picture?.src, clip);
  }

  /** Stops anything still moving or counting on the current question. */
  protected settle(): void {
    this.stopTimer();
  }

  /** Extra coins for the current right answer. */
  protected get bonus(): number { return 0; }

  /** The choices as tappable cards, with the outcome marked once there is one. */
  protected answers(left: number, top: number, width: number, height: number): void {
    const { choices, answer } = this.item;
    const pictures = !!choices[0].picture;
    let cols = choices.length > 3 ? 2 : 1;
    const letters = !!choices[0].arabic || !!choices[0].big;
    // Words need wider cards than single letters.
    const shape = choices[0].sacred ? 1.7 : 1.15;
    if (letters) cols = this.bestCols(choices.length, width, height, shape);
    if (pictures) cols = this.bestCols(choices.length, width, height, choices[0].picture!.w / choices[0].picture!.h);
    const cells = this.grid(choices.length, cols, left, top, width, height);

    choices.forEach((choice, i) => {
      const cell = cells[i];
      const ratio = choice.picture ? choice.picture.w / choice.picture.h : 0;
      const box = Math.min(cell.w * 0.9, cell.h * 0.86 * shape, 190 * this.u * (shape / 1.15));
      const w = letters ? box : choice.picture ? Math.min(cell.w * 0.86, cell.h * 0.82 * ratio) : Math.min(cell.w * 0.92, 420 * this.u);
      const h = letters ? box / shape : choice.picture ? w / ratio : Math.min(cell.h * 0.82, 96 * this.u);
      const faceDown = this.covered && !this.outcome;
      const card = this.card(choice.id, cell.x, cell.y, w, h, {
        fill: faceDown ? SUN : choice.picture ? 0xc3cfdb : 0xffffff,
        correct: choice.id === answer,
        onTap: () => this.resolve(choice.id, choice.id === answer),
      });
      if (faceDown) this.cardBack(card, h);
      else this.face(card, choice, w, h);
      this.mark(choice, card, cell.x, cell.y, h);
    });
  }

  /** Picture, words or both on a card. */
  private face(card: Card, choice: Choice, width: number, height: number): void {
    const name = choice.name[this.host.lang];
    if (choice.big) {
      card.add(this.label(0, 0, name, height * 0.55, width * 0.9));
      return;
    }
    if (choice.arabic) {
      // Words carry marks high above and far below, so they are set a little smaller.
      card.add(this.arabic(0, height * 0.04, choice.arabic, height * (choice.sacred ? 0.46 : 0.55), width * 0.9));
      return;
    }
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
      // Sacred text, as on the Saudi flag, gets its cross in the corner, not across it.
      if (choice.sacred || choice.id === 'sa') this.crack(x + card.width / 2, y - card.height / 2, size * 0.5);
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

  protected resolve(choice: string | null, right: boolean): void {
    const q = this.item;
    this.settle();
    this.busy = true;
    this.outcome = { id: choice, right };
    if (right) {
      const streak = this.host.right(this.bonus);
      if (!this.missed.has(q.item)) this.host.stamp(q.item);
      this.show(choice, true, streak);
      // A recorded question is answered by hearing the recording once more.
      this.host.say(q.praise[this.host.lang], q.clip);
      this.after(1200, () => this.advance(true, true));
      return;
    }
    this.missed.add(q.item);
    const alive = this.host.wrong();
    this.show(choice, false, 0);
    this.jolt();
    this.host.say(q.reveal[this.host.lang], q.clip);
    this.after(2400, () => this.advance(false, alive));
  }

  private advance(right: boolean, alive: boolean): void {
    if (!alive || (right && this.queue.length === 1)) return this.host.finish();
    const item = this.queue.shift()!;
    // A missed question comes back later in the level.
    if (!right) this.queue.push({ ...item, choices: shuffle(item.choices) });
    this.outcome = undefined;
    this.ask();
  }
}
