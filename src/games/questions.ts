import type { Pic, Question } from '../core/question';
import { shuffle } from '../core/random';
import { BoardScene } from './base';
import type { GameHost } from './types';

/**
 * Shared flow for games that ask one question at a time: hearts, marks,
 * the reveal after a miss, and bringing missed questions back.
 */
export abstract class QuestionScene extends BoardScene {
  protected queue: Question[];
  private missed = new Set<string>();

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.questions!(host.spec);
  }

  protected get item(): Question { return this.queue[0]; }

  preload(): void {
    this.loadPics(this.queue.flatMap((q) => [q.picture, ...q.choices.map((c) => c.picture)]).filter((p): p is Pic => !!p));
  }

  /** Puts the current question on screen and resets the board state. */
  protected abstract ask(): void;
  /** Redraws with the outcome showing, and celebrates a right answer. */
  protected abstract show(choice: string | null, right: boolean, streak: number): void;

  protected prompt(): void {
    const { prompt, picture } = this.item;
    this.host.prompt(prompt[this.host.lang], picture?.src);
  }

  protected resolve(choice: string | null, right: boolean): void {
    const q = this.item;
    this.stopTimer();
    this.busy = true;
    if (right) {
      const streak = this.host.right();
      if (!this.missed.has(q.item)) this.host.stamp(q.item);
      this.show(choice, true, streak);
      this.host.say(q.praise[this.host.lang]);
      this.after(1200, () => this.advance(true, true));
      return;
    }
    this.missed.add(q.item);
    const alive = this.host.wrong();
    this.show(choice, false, 0);
    this.jolt();
    this.host.say(q.reveal[this.host.lang]);
    this.after(2400, () => this.advance(false, alive));
  }

  private advance(right: boolean, alive: boolean): void {
    if (!alive || (right && this.queue.length === 1)) return this.host.finish();
    const item = this.queue.shift()!;
    // A missed question comes back later in the level.
    if (!right) this.queue.push({ ...item, choices: shuffle(item.choices) });
    this.ask();
  }
}
