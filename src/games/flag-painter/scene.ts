import * as Phaser from 'phaser';
import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { Attempt, ROUND_LENGTH } from '../../core/round';
import { sample, shuffle } from '../../core/random';
import { BoardScene, INK, SUN, type Card } from '../base';
import type { GameHost } from '../types';
import { FLAG_SHAPES, PAINTS, type ColorName } from './shapes';

export default class FlagPainter extends BoardScene {
  private flags: Country[] = sample(COUNTRIES.filter((c) => c.code in FLAG_SHAPES), ROUND_LENGTH);
  private index = 0;
  private painted = new Set<number>();
  private brush?: ColorName;
  private palette: ColorName[] = [];
  private attempt = new Attempt();
  private mistakes = 0;
  private stamps: string[] = [];
  private showModel = true;
  private hideTimer?: Phaser.Time.TimerEvent;

  constructor(host: GameHost) {
    super(host);
  }

  preload(): void {
    for (const c of this.flags) this.load.svg(c.code, flagUrl(c.code), { width: 320, height: 240 });
  }

  create(): void {
    this.setUp();
    this.start();
    this.ask();
  }

  private get country(): Country { return this.flags[this.index]; }
  private get regions() { return FLAG_SHAPES[this.country.code]; }

  private setUp(): void {
    const needed = [...new Set(this.regions.map((r) => r.color))];
    const extra = sample((Object.keys(PAINTS) as ColorName[]).filter((c) => !needed.includes(c)), 2);
    this.palette = shuffle([...needed, ...extra]);
    this.painted.clear();
    this.brush = undefined;
    this.attempt = new Attempt();
    this.mistakes = 0;
    this.showModel = this.host.level !== 'hard';
    this.hideTimer?.remove();
    if (this.host.level === 'medium') {
      this.hideTimer = this.time.delayedCall(4000, () => { this.showModel = false; this.redraw(); });
    }
  }

  private ask(): void {
    const name = this.country.name[this.host.lang];
    this.host.prompt(this.host.lang === 'id' ? `Warnai bendera ${name}` : `Paint the flag of ${name}`);
  }

  draw(): void {
    const wide = this.w > this.h * 1.2;
    const paletteSize = wide ? Math.min(this.w * 0.24, 200 * this.u) : Math.min(this.h * 0.3, 190 * this.u);
    const areaW = wide ? this.w - paletteSize : this.w;
    const areaH = wide ? this.h : this.h - paletteSize;
    const modelH = Math.min(areaH * 0.24, 110 * this.u);

    if (this.showModel) this.picture(this.country.code, areaW / 2, modelH / 2, modelH * 1.34, modelH * 0.9);

    const fw = Math.min(areaW * 0.9, (areaH - modelH) * 0.9 * 1.5);
    const fh = fw / 1.5;
    this.drawFlag((areaW - fw) / 2, modelH + (areaH - modelH - fh) / 2, fw, fh);

    const cells = wide
      ? this.grid(this.palette.length, 2, areaW, 0, paletteSize, this.h)
      : this.grid(this.palette.length, Math.ceil(this.palette.length / (this.w < 560 * this.u ? 2 : 1)), 0, areaH, this.w, paletteSize);
    this.palette.forEach((color, i) => {
      const cell = cells[i];
      const size = Math.min(cell.w, cell.h) * 0.8;
      const wanted = this.regions.some((r, n) => !this.painted.has(n) && r.color === color);
      const card: Card = this.card(`paint-${color}`, cell.x, cell.y, size, size, {
        fill: PAINTS[color],
        correct: wanted,
        onTap: () => { this.brush = color; this.redraw(); },
      });
      if (this.attempt.needsHint && this.brush === color) this.glow(card);
      if (this.brush === color) this.paint(card, size, size, PAINTS[color], SUN);
      if (this.brush === color) card.setScale(1.15);
    });
  }

  private drawFlag(x: number, y: number, w: number, h: number): void {
    const g = this.add.graphics();
    this.regions.forEach((region, i) => {
      const done = this.painted.has(i);
      const fill = done ? PAINTS[region.color] : 0xe3e8ee;
      let cx: number, cy: number;
      if ('disc' in region) {
        cx = x + w / 2; cy = y + h / 2;
        g.fillStyle(fill, 1).fillCircle(cx, cy, h * 0.3).lineStyle(3 * this.u, INK, 1).strokeCircle(cx, cy, h * 0.3);
      } else {
        const [rx, ry, rw, rh] = region.rect;
        cx = x + (rx + rw / 2) * w; cy = y + (ry + rh / 2) * h;
        g.fillStyle(fill, 1).fillRect(x + rx * w, y + ry * h, rw * w, rh * h);
        g.lineStyle(3 * this.u, INK, 1).strokeRect(x + rx * w, y + ry * h, rw * w, rh * h);
        // Keep the tap point of the white field clear of the disc drawn on top of it.
        if (this.regions.some((r) => 'disc' in r)) cx = x + w * 0.12;
      }
      if (!done) this.label(cx, cy, '?', 26 * this.u, w, '#8494a7');
    });

    // One tap area for the whole flag, so the disc wins over the field below it.
    this.regions.forEach((region, i) => {
      if (this.painted.has(i)) return;
      let cx: number, cy: number, zw: number, zh: number;
      if ('disc' in region) {
        cx = x + w / 2; cy = y + h / 2; zw = zh = h * 0.6;
      } else {
        const [rx, ry, rw, rh] = region.rect;
        cx = x + (rx + rw / 2) * w; cy = y + (ry + rh / 2) * h; zw = rw * w; zh = rh * h;
      }
      const hasDisc = this.regions.some((r) => 'disc' in r);
      const zone: Card = this.card(`region-${i}`, cx, cy, zw, zh, {
        correct: region.color === this.brush,
        onTap: () => this.fill(i, zone),
      });
      zone.face.clear();
      // The disc sits on top of the middle of the field, so tests tap the field beside it.
      if (hasDisc && !('disc' in region)) zone.setData('testX', x + w * 0.12);
    });
  }

  private fill(i: number, zone: Card): void {
    const region = this.regions[i];
    if (!this.brush || region.color !== this.brush) {
      this.attempt.miss();
      this.mistakes++;
      this.wobble(zone);
      if (this.attempt.needsHint) {
        this.brush = region.color;
        this.redraw();
      }
      return;
    }
    this.painted.add(i);
    this.attempt = new Attempt();
    this.redraw();
    if (this.painted.size < this.regions.length) return;

    this.tick(this.w / 2, this.h / 2, 90 * this.u);
    this.host.say(this.country.name[this.host.lang]);
    if (this.mistakes === 0) this.stamps.push(this.country.code);
    this.after(1600, () => this.next());
  }

  private next(): void {
    if (this.index === this.flags.length - 1) return this.host.onComplete({ stamps: this.stamps });
    this.index++;
    this.setUp();
    this.redraw();
    this.ask();
  }
}
