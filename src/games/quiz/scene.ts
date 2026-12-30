import * as Phaser from 'phaser';
import type { GeoProjection } from 'd3-geo';
import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { makeQuestions, type Question } from '../../core/round';
import { shuffle } from '../../core/random';
import { BoardScene, type Card } from '../base';
import type { GameHost } from '../types';
import { centreOf, drawMap, judgeTap } from './map';

/** The choice made on the current question; null id means time ran out. */
interface Outcome { id: string | null; right: boolean }

export default class Quiz extends BoardScene {
  private queue: Question<Country>[];
  private missed = new Set<string>();
  private outcome?: Outcome;
  private projection?: GeoProjection;
  private tapAt?: [number, number];

  constructor(host: GameHost) {
    super(host);
    const { count, choices, lookalikes } = host.spec;
    this.queue = makeQuestions(COUNTRIES, choices, {
      length: count, avoidLookalikes: lookalikes === 'avoid', preferLookalikes: lookalikes === 'prefer',
    });
  }

  private get item(): Question<Country> { return this.queue[0]; }
  private get kind() { return this.host.spec.kind; }

  preload(): void {
    const codes = new Set(this.queue.flatMap((q) => q.choices.map((c) => c.code)));
    for (const code of codes) this.load.svg(code, flagUrl(code), { width: 480, height: 360 });
  }

  create(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tapMap(p.x, p.y));
    this.start();
    this.ask();
  }

  private ask(): void {
    const { answer } = this.item;
    const kind = this.kind;
    const name = answer.name[this.host.lang];
    const id = this.host.lang === 'id';
    const text = {
      flag: id ? `Mana bendera ${name}?` : `Where is the flag of ${name}?`,
      capital: id ? `Apa ibu kota ${name}?` : `What is the capital of ${name}?`,
      map: id ? `Ketuk ${name} di peta` : `Tap ${name} on the map`,
    }[kind];
    this.host.prompt(text, kind === 'map' ? flagUrl(answer.code) : undefined);
    this.startTimer(this.host.spec.seconds, () => this.answer(null, false));
  }

  draw(): void {
    if (this.kind === 'flag') this.drawFlags();
    else if (this.kind === 'map') this.drawWorld();
    else this.drawCapitals();
  }

  private drawFlags(): void {
    const { choices } = this.item;
    const cols = this.w > this.h ? Math.ceil(choices.length / (choices.length > 3 ? 2 : 1)) : choices.length > 2 ? 2 : 1;
    const cells = this.grid(choices.length, cols, 0, 0, this.w, this.h);
    choices.forEach((country, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.86, cell.h * 0.82 * 1.33);
      const card = this.choice(country, cell.x, cell.y, width, width / 1.33, 0xc3cfdb);
      card.addAt(this.picture(country.code, 0, 0, width * 0.86, (width / 1.33) * 0.86), 1);
      this.mark(country, card, cell.x, cell.y, width / 1.33);
    });
  }

  /** A flag on top, written capitals below. */
  private drawCapitals(): void {
    const { answer, choices } = this.item;
    const flagH = Math.min(this.h * 0.26, 170 * this.u);
    this.picture(answer.code, this.w / 2, flagH / 2 + 4 * this.u, flagH * 1.34, flagH);
    const cols = choices.length > 3 ? 2 : 1;
    const cells = this.grid(choices.length, cols, 0, flagH + 8 * this.u, this.w, this.h - flagH - 8 * this.u);
    choices.forEach((country, i) => {
      const cell = cells[i];
      const width = Math.min(cell.w * 0.92, 420 * this.u);
      const height = Math.min(cell.h * 0.82, 96 * this.u);
      const card = this.choice(country, cell.x, cell.y, width, height, 0xffffff);
      card.addAt(this.label(0, 0, country.capital[this.host.lang], Math.min(height * 0.42, 30 * this.u), width * 0.9), 1);
      this.mark(country, card, cell.x, cell.y, height);
    });
  }

  private choice(country: Country, x: number, y: number, width: number, height: number, fill: number): Card {
    return this.card(country.code, x, y, width, height, {
      fill,
      correct: country.code === this.item.answer.code,
      onTap: () => this.answer(country.code, country.code === this.item.answer.code),
    });
  }

  /** Shows what was picked and where the right answer is. */
  private mark(country: Country, card: Card, x: number, y: number, size: number): void {
    if (!this.outcome) return;
    if (country.code === this.outcome.id && !this.outcome.right) {
      // The Saudi flag carries sacred text, so its cross goes in the corner, not across it.
      if (country.code === 'sa') this.crack(x + card.width / 2, y - card.height / 2, size * 0.5);
      else this.crack(x, y, size);
    }
    if (country.code !== this.item.answer.code) {
      card.setAlpha(country.code === this.outcome.id ? 1 : 0.4);
    } else if (!this.outcome.right) {
      this.glow(card);
      this.label(x, y + card.height / 2 - 14 * this.u, country.name[this.host.lang], 20 * this.u, card.width).setStroke('#ffffff', 6 * this.u);
    }
  }

  private drawWorld(): void {
    if (this.textures.exists('map')) this.textures.remove('map');
    const texture = this.textures.createCanvas('map', Math.ceil(this.w), Math.ceil(this.h))!;
    this.projection = drawMap(texture.getContext(), this.item.answer, {
      width: this.w, height: this.h, unit: this.u, highlight: this.host.spec.highlight, world: this.host.spec.world, reveal: !!this.outcome,
    });
    texture.refresh();
    this.add.image(0, 0, 'map').setOrigin(0);
    if (!this.outcome) return;
    const [x, y] = centreOf(this.projection, this.item.answer);
    if (this.tapAt && !this.outcome.right) this.crack(...this.tapAt, 90 * this.u);
    this.add.circle(x, y, 30 * this.u).setStrokeStyle(5 * this.u, 0xe4475b);
    this.picture(this.item.answer.code, x, y - 62 * this.u, 72 * this.u, 54 * this.u);
  }

  private tapMap(x: number, y: number): void {
    if (this.busy || this.kind !== 'map') return;
    const hit = judgeTap(this.projection!, this.item.answer, x, y, this.u);
    if (hit === null) return;
    this.tapAt = [x, y];
    this.answer(this.item.answer.code, hit);
  }

  /** Where to tap for the right answer on a map question, in CSS pixels. Used by browser tests. */
  answerPoint(): { x: number; y: number } | null {
    if (this.kind !== 'map') return null;
    const [x, y] = centreOf(this.projection!, this.item.answer);
    return { x: x / this.u, y: y / this.u };
  }

  private answer(id: string | null, right: boolean): void {
    if (this.busy) return;
    this.stopTimer();
    this.busy = true;
    const { answer } = this.item;
    this.outcome = { id, right };
    if (right) {
      const streak = this.host.right();
      if (!this.missed.has(answer.code)) this.host.stamp(answer.code);
      this.redraw();
      const target = this.children.list.find((c) => c.name === answer.code) as Card | undefined;
      const at: [number, number] = this.kind === 'map' ? centreOf(this.projection!, answer) : [target!.x, target!.y];
      this.celebrate(...at, streak);
      this.host.say(this.kind === 'capital' ? answer.capital[this.host.lang] : answer.name[this.host.lang]);
      this.after(1200, () => this.advance(true, true));
      return;
    }
    this.missed.add(answer.code);
    const alive = this.host.wrong();
    this.redraw();
    this.jolt();
    const name = answer.name[this.host.lang];
    const capital = answer.capital[this.host.lang];
    this.host.say(this.kind === 'capital'
      ? (this.host.lang === 'id' ? `Ibu kota ${name} adalah ${capital}` : `The capital of ${name} is ${capital}`)
      : (this.host.lang === 'id' ? `Yang benar: ${name}` : `This is ${name}`));
    this.after(2400, () => this.advance(false, alive));
  }

  private advance(right: boolean, alive: boolean): void {
    if (!alive) return this.host.finish();
    if (right && this.queue.length === 1) return this.host.finish();
    const item = this.queue.shift()!;
    // A missed question comes back later in the level.
    if (!right) this.queue.push({ ...item, choices: shuffle(item.choices) });
    this.outcome = this.tapAt = undefined;
    this.ask();
    this.redraw();
  }
}
