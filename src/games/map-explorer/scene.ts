import * as Phaser from 'phaser';
import { geoContains, geoEquirectangular, geoPath, type GeoProjection } from 'd3-geo';
import { COUNTRIES, type Country } from '../../data/countries';
import { flagUrl } from '../../data/flags';
import { Attempt, ROUND_LENGTH } from '../../core/round';
import { sample } from '../../core/random';
import { BoardScene } from '../base';
import type { GameHost } from '../types';
import { BOUNDS, WORLD, byNumeric, mainCentre } from './geo';

export default class MapExplorer extends BoardScene {
  private targetsLeft: Country[] = sample(COUNTRIES, ROUND_LENGTH);
  private index = 0;
  private attempt = new Attempt();
  private stamps: string[] = [];
  private found = false;
  private projection!: GeoProjection;

  constructor(host: GameHost) {
    super(host);
  }

  preload(): void {
    for (const c of this.targetsLeft) this.load.svg(c.code, flagUrl(c.code), { width: 320, height: 240 });
  }

  create(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p.x, p.y));
    this.start();
    this.ask();
  }

  private get country(): Country { return this.targetsLeft[this.index]; }

  private ask(): void {
    const name = this.country.name[this.host.lang];
    this.host.prompt(
      this.host.lang === 'id' ? `Ketuk ${name} di peta` : `Tap ${name} on the map`,
      flagUrl(this.country.code),
    );
  }

  /** Where to tap for the current country, in CSS pixels. Used by browser tests. */
  answerPoint(): { x: number; y: number } {
    const [x, y] = this.projection(mainCentre(byNumeric(this.country.numeric)!))!;
    return { x: x / this.u, y: y / this.u };
  }

  draw(): void {
    const view = this.host.level === 'hard' ? 'world' : this.country.continent;
    const [west, south, east, north] = BOUNDS[view];
    const pad = 8 * this.u;
    const lons = [west, (west + east) / 2, east];
    const lats = [south, (south + north) / 2, north];
    this.projection = geoEquirectangular()
      .rotate([-(west + east) / 2, 0])
      .fitExtent([[pad, pad], [this.w - pad, this.h - pad]], {
        type: 'MultiPoint',
        coordinates: lons.flatMap((lon) => lats.map((lat) => [lon, lat])),
      });

    if (this.textures.exists('map')) this.textures.remove('map');
    const texture = this.textures.createCanvas('map', Math.ceil(this.w), Math.ceil(this.h))!;
    const ctx = texture.getContext();
    const path = geoPath(this.projection, ctx);
    ctx.lineJoin = 'round';

    const candidates = new Set(
      this.host.level === 'easy' ? COUNTRIES.filter((c) => c.continent === this.country.continent).map((c) => c.numeric) : [],
    );
    const goal = byNumeric(this.country.numeric)!;
    for (const f of WORLD.features) {
      if (f.id === '010') continue; // Antarctica only takes space from the countries.
      const reveal = (this.found || this.attempt.needsHint) && f === goal;
      ctx.beginPath();
      path(f);
      ctx.fillStyle = reveal ? '#ffc93c' : candidates.has(String(f.id).padStart(3, '0')) ? '#a8dc8f' : '#f3f6ee';
      ctx.fill();
      ctx.strokeStyle = '#17324d';
      ctx.lineWidth = (reveal ? 3 : 1) * this.u;
      ctx.stroke();
    }
    if (this.attempt.needsHint && !this.found) {
      const [x, y] = this.projection(mainCentre(goal))!;
      ctx.beginPath();
      ctx.arc(x, y, 30 * this.u, 0, Math.PI * 2);
      ctx.strokeStyle = '#e4475b';
      ctx.lineWidth = 5 * this.u;
      ctx.stroke();
    }
    texture.refresh();
    this.add.image(0, 0, 'map').setOrigin(0);
  }

  private tap(x: number, y: number): void {
    if (this.busy) return;
    const goal = byNumeric(this.country.numeric)!;
    const lonLat = this.projection.invert!([x, y]);
    if (!lonLat) return;
    const [gx, gy] = this.projection(mainCentre(goal))!;
    // Small countries get a finger-sized tap area around their centre.
    const hit = geoContains(goal, lonLat) || Math.hypot(x - gx, y - gy) <= 28 * this.u;

    if (!hit) {
      if (!WORLD.features.some((f) => geoContains(f, lonLat))) return;
      this.attempt.miss();
      this.redraw();
      this.cameras.main.shake(200, 0.006);
      return;
    }
    this.found = true;
    this.redraw();
    this.tick(gx, gy);
    this.picture(this.country.code, gx, gy - 64 * this.u, 80 * this.u, 60 * this.u);
    this.host.say(this.country.name[this.host.lang]);
    if (this.attempt.firstTry) this.stamps.push(this.country.code);
    this.after(1600, () => this.next());
  }

  private next(): void {
    if (this.index === this.targetsLeft.length - 1) return this.host.onComplete({ stamps: this.stamps });
    this.index++;
    this.attempt = new Attempt();
    this.found = false;
    this.redraw();
    this.ask();
  }
}
