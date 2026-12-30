import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { Attempt, makeQuestions, type Question } from '../../core/round';
import { BoardScene } from '../base';
import type { GameHost } from '../types';

const CHOICES = { easy: 2, medium: 4, hard: 6 };

export default class FlagMatch extends BoardScene {
  private questions: Question<Country>[];
  private index = 0;
  private attempt = new Attempt();
  private stamps: string[] = [];

  constructor(host: GameHost) {
    super(host);
    this.questions = makeQuestions(COUNTRIES, CHOICES[host.level], { avoidLookalikes: host.level === 'easy' });
  }

  preload(): void {
    for (const q of this.questions) {
      for (const c of q.choices) this.load.svg(c.code, flagUrl(c.code), { width: 480, height: 360 });
    }
  }

  create(): void {
    this.start();
    this.ask();
  }

  private ask(): void {
    const name = this.questions[this.index].answer.name[this.host.lang];
    this.host.prompt(this.host.lang === 'id' ? `Mana bendera ${name}?` : `Where is the flag of ${name}?`);
  }

  draw(): void {
    const { answer, choices } = this.questions[this.index];
    const cols = this.w > this.h ? Math.ceil(choices.length / (choices.length > 4 ? 2 : 1)) : choices.length > 2 ? 2 : 1;
    const cells = this.grid(choices.length, cols, 0, 0, this.w, this.h);
    choices.forEach((country, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.86, cell.h * 0.8 * 1.33);
      const height = width / 1.33;
      const card = this.card(country.code, cell.x, cell.y, width, height, {
        fill: 0xc3cfdb,
        correct: country.code === answer.code,
        onTap: () => {
          if (country.code !== answer.code) {
            this.attempt.miss();
            this.wobble(card);
            if (this.attempt.needsHint) this.redraw();
            return;
          }
          this.tick(cell.x, cell.y);
          this.host.say(answer.name[this.host.lang]);
          if (this.attempt.firstTry) this.stamps.push(answer.code);
          this.after(1200, () => this.next());
        },
      });
      card.add(this.picture(country.code, 0, 0, width * 0.86, height * 0.86));
      if (this.attempt.needsHint && country.code === answer.code) this.glow(card);
    });
  }

  private next(): void {
    if (this.index === this.questions.length - 1) return this.host.onComplete({ stamps: this.stamps });
    this.index++;
    this.attempt = new Attempt();
    this.redraw();
    this.ask();
  }
}
