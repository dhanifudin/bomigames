import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { chime } from '../../core/audio';
import { Attempt, makeQuestions, type Question } from '../../core/round';
import { BoardScene, INK, SUN, WHITE, type Card } from '../base';
import type { GameHost } from '../types';

const CHOICES = { easy: 2, medium: 3, hard: 4 };

export default class CapitalRocket extends BoardScene {
  private questions: Question<Country>[];
  private index = 0;
  private fuel = 0;
  private attempt = new Attempt();
  private stamps: string[] = [];
  private launching = false;

  constructor(host: GameHost) {
    super(host);
    this.questions = makeQuestions(COUNTRIES, CHOICES[host.level]);
  }

  preload(): void {
    for (const q of this.questions) this.load.svg(q.answer.code, flagUrl(q.answer.code), { width: 320, height: 240 });
  }

  create(): void {
    this.start();
    this.ask();
  }

  private ask(): void {
    const name = this.questions[this.index].answer.name[this.host.lang];
    this.host.prompt(this.host.lang === 'id' ? `Apa ibu kota ${name}?` : `What is the capital of ${name}?`);
  }

  draw(): void {
    const { answer, choices } = this.questions[this.index];
    const rocketW = Math.min(this.w * 0.3, 190 * this.u);
    const areaW = this.w - rocketW;
    const flagH = Math.min(this.h * 0.28, 170 * this.u);
    this.picture(answer.code, areaW / 2, flagH / 2 + 6 * this.u, flagH * 1.34, flagH);

    const cells = this.grid(choices.length, 1, 0, flagH + 12 * this.u, areaW, this.h - flagH - 12 * this.u);
    choices.forEach((country, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.9, 420 * this.u);
      const height = Math.min(cell.h * 0.8, 96 * this.u);
      const card: Card = this.card(country.code, cell.x, cell.y, width, height, {
        correct: country.code === answer.code,
        onTap: () => {
          if (country.code !== answer.code) {
            this.attempt.miss();
            this.wobble(card);
            if (this.attempt.needsHint) this.redraw();
            return;
          }
          if (this.attempt.firstTry) this.stamps.push(answer.code);
          this.fuel++;
          this.host.say(answer.capital[this.host.lang]);
          this.redraw();
          this.tick(cell.x, cell.y, height * 0.8);
          this.after(1200, () => this.next());
        },
      });
      card.add(this.label(0, 0, country.capital[this.host.lang], Math.min(height * 0.42, 34 * this.u), width * 0.9));
      if (this.attempt.needsHint && country.code === answer.code) this.glow(card);
    });

    this.drawRocket(areaW + rocketW / 2, this.h / 2, Math.min(rocketW * 0.7, this.h * 0.28));
  }

  private drawRocket(x: number, y: number, size: number): void {
    const g = this.add.graphics();
    const line = 3 * this.u;
    const s = size;
    g.fillStyle(0xe4475b, 1).fillTriangle(-s * 0.5, s * 0.8, -s * 0.25, s * 0.2, -s * 0.25, s * 0.75)
      .fillTriangle(s * 0.5, s * 0.8, s * 0.25, s * 0.2, s * 0.25, s * 0.75)
      .fillTriangle(0, -s * 1.3, -s * 0.3, -s * 0.7, s * 0.3, -s * 0.7);
    g.fillStyle(WHITE, 1).fillRect(-s * 0.3, -s * 0.7, s * 0.6, s * 1.45);
    const level = (s * 1.45 * this.fuel) / this.questions.length;
    g.fillStyle(SUN, 1).fillRect(-s * 0.3, s * 0.75 - level, s * 0.6, level);
    g.lineStyle(line, INK, 1).strokeRect(-s * 0.3, -s * 0.7, s * 0.6, s * 1.45);
    for (let i = 1; i < this.questions.length; i++) {
      const at = s * 0.75 - (s * 1.45 * i) / this.questions.length;
      g.lineBetween(-s * 0.3, at, -s * 0.14, at);
    }
    g.fillStyle(0x8fd3f4, 1).fillCircle(0, -s * 0.35, s * 0.17).strokeCircle(0, -s * 0.35, s * 0.17);
    if (this.launching) g.fillStyle(0xf4811f, 1).fillTriangle(-s * 0.25, s * 0.78, s * 0.25, s * 0.78, 0, s * 1.5);
    const rocket = this.add.container(x, y, [g]);
    if (this.launching) this.tweens.add({ targets: rocket, y: -s * 2, duration: 1400, ease: 'Quad.easeIn' });
  }

  private next(): void {
    if (this.index === this.questions.length - 1) {
      this.launching = true;
      chime('win');
      this.redraw();
      this.after(1600, () => this.host.onComplete({ stamps: this.stamps }));
      return;
    }
    this.index++;
    this.attempt = new Attempt();
    this.redraw();
    this.ask();
  }
}
