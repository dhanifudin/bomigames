import * as Phaser from 'phaser';
import { COUNTRIES, type Country } from '../../data/countries';
import { flagPic } from '../../themes/countries';
import { sample, shuffle } from '../../core/random';
import { drawAnswers } from '../../core/round';
import { BoardScene, INK, SUN, type Card } from '../base';
import type { GameHost } from '../types';
import { FLAG_SHAPES, PAINTS, type ColorName } from './shapes';

export default class Painter extends BoardScene {
  private flags: Country[];
  private index = 0;
  private painted = new Set<number>();
  private brush?: ColorName;
  private palette: ColorName[] = [];
  private mistakes = 0;
  private misses = 0;
  private showModel = true;
  private hideTimer?: Phaser.Time.TimerEvent;

  constructor(host: GameHost) {
    super(host);
    const paintable = COUNTRIES.filter((c) => c.code in FLAG_SHAPES && (!host.spec.threeParts || FLAG_SHAPES[c.code].length >= 3));
    this.flags = drawAnswers(paintable, host.spec.tier, host.spec.count);
  }

  preload(): void {
    this.loadPics(this.flags.map((c) => flagPic(c.code)));
  }

  create(): void {
    this.setUp();
    this.start();
    this.ask();
  }

  private get country(): Country { return this.flags[this.index]; }
  private get regions() { return FLAG_SHAPES[this.country.code]; }
  private get hint(): boolean { return this.misses >= 2; }

  private setUp(): void {
    const needed = [...new Set(this.regions.map((r) => r.color))];
    const extra = sample((Object.keys(PAINTS) as ColorName[]).filter((c) => !needed.includes(c)), this.host.spec.decoys);
    this.palette = shuffle([...needed, ...extra]);
    this.painted.clear();
    this.brush = undefined;
    this.mistakes = this.misses = 0;
    const { peek } = this.host.spec;
    this.showModel = peek > 0;
    this.hideTimer?.remove();
    if (peek > 0 && Number.isFinite(peek)) {
      this.hideTimer = this.time.delayedCall(peek * 1000, () => { this.showModel = false; this.redraw(); });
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

    if (this.showModel) this.picture(flagPic(this.country.code).src, areaW / 2, modelH / 2, modelH * 1.34, modelH * 0.9);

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
      if (this.brush !== color) return;
      if (this.hint) this.glow(card);
      this.paint(card, size, size, PAINTS[color], SUN);
      card.setScale(1.15);
    });
  }

  private drawFlag(x: number, y: number, w: number, h: number): void {
    const g = this.add.graphics();
    const hasDisc = this.regions.some((r) => 'disc' in r);
    const spot = (region: (typeof this.regions)[number]) => {
      if ('disc' in region) return { cx: x + w / 2, cy: y + h / 2, zw: h * 0.6, zh: h * 0.6 };
      const [rx, ry, rw, rh] = region.rect;
      return { cx: x + (rx + rw / 2) * w, cy: y + (ry + rh / 2) * h, zw: rw * w, zh: rh * h };
    };

    this.regions.forEach((region, i) => {
      const done = this.painted.has(i);
      g.fillStyle(done ? PAINTS[region.color] : 0xe3e8ee, 1).lineStyle(3 * this.u, INK, 1);
      const { cx, cy, zw, zh } = spot(region);
      if ('disc' in region) g.fillCircle(cx, cy, h * 0.3).strokeCircle(cx, cy, h * 0.3);
      else g.fillRect(cx - zw / 2, cy - zh / 2, zw, zh).strokeRect(cx - zw / 2, cy - zh / 2, zw, zh);
      // Keep the mark on a white field clear of the disc drawn on top of it.
      if (!done) this.label(hasDisc && !('disc' in region) ? x + w * 0.12 : cx, cy, '?', 26 * this.u, w, '#8494a7');
    });

    // Tap areas come after all drawing, so the disc wins over the field below it.
    this.regions.forEach((region, i) => {
      if (this.painted.has(i)) return;
      const { cx, cy, zw, zh } = spot(region);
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
    if (!this.brush) return this.wobble(zone);
    if (region.color !== this.brush) {
      this.mistakes++;
      this.misses++;
      const alive = this.host.wrong();
      if (alive && this.hint) {
        this.brush = region.color;
        this.redraw();
      }
      this.fail(zone.x, zone.y, Math.min(zone.width, zone.height, 120 * this.u));
      if (!alive) this.after(1400, () => this.host.finish());
      return;
    }
    this.painted.add(i);
    this.misses = 0;
    this.redraw();
    if (this.painted.size < this.regions.length) return;

    const streak = this.host.right();
    this.celebrate(this.w / 2, this.h / 2, streak);
    this.host.say(this.country.name[this.host.lang]);
    if (this.mistakes === 0) this.host.stamp(this.country.code);
    this.after(1600, () => this.next());
  }

  private next(): void {
    if (this.index === this.flags.length - 1) return this.host.finish();
    this.index++;
    this.setUp();
    this.redraw();
    this.ask();
  }
}
