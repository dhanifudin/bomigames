import { chime } from '../../core/audio';
import type { Hunt, Found } from '../../core/mission';
import type { Pic } from '../../core/question';
import { BoardScene, GOOD, INK, WHITE } from '../base';
import type { GameHost } from '../types';

type State = 'hidden' | 'open' | 'found';

/**
 * A place to explore: things hide behind bushes. Tapping a bush is free and
 * shows what is there; tapping the thing itself says "this is one of them".
 * Picking one that does not belong costs a heart.
 */
export default class Explore extends BoardScene {
  private queue: Hunt[];
  private state = new Map<string, State>();
  private spots = new Map<string, { x: number; y: number }>();
  /** Bumped on every new hunt, so that old timers do not close new bushes. */
  private turn = 0;

  constructor(host: GameHost) {
    super(host);
    this.queue = host.game.hunts!(host.spec);
  }

  private get hunt(): Hunt { return this.queue[0]; }

  preload(): void {
    this.loadPics(this.queue.flatMap((h) => h.things.map((t) => t.picture)).filter((p): p is Pic => !!p));
  }

  create(): void {
    this.start();
    this.ask();
  }

  private ask(): void {
    this.turn++;
    this.state = new Map(this.hunt.things.map((t) => [t.id, 'hidden']));
    this.host.prompt(this.hunt.prompt[this.host.lang]);
    this.redraw();
  }

  private tap(thing: Found): void {
    const state = this.state.get(thing.id);
    if (state === 'found') return;
    if (state === 'hidden') {
      this.state.set(thing.id, 'open');
      chime('flip');
      this.host.say(thing.name[this.host.lang]);
      const { peek } = this.host.spec;
      const turn = this.turn;
      // On harder levels the bushes grow back, and what was seen has to be remembered.
      if (Number.isFinite(peek)) this.time.delayedCall(peek, () => {
        if (turn !== this.turn || this.state.get(thing.id) !== 'open') return;
        this.state.set(thing.id, 'hidden');
        if (!this.busy) this.redraw();
      });
      return this.redraw();
    }
    const spot = this.spots.get(thing.id)!;
    if (!thing.wanted) {
      const alive = this.host.wrong();
      this.state.set(thing.id, 'hidden');
      this.fail(spot.x, spot.y, 80 * this.u);
      this.host.say(this.hunt.reveal[this.host.lang]);
      return this.after(1100, () => (alive ? this.redraw() : this.host.finish()));
    }
    this.state.set(thing.id, 'found');
    const streak = this.host.right();
    this.host.stamp(this.hunt.item);
    this.redraw();
    this.celebrate(spot.x, spot.y, streak);
    if (this.hunt.things.some((t) => t.wanted && this.state.get(t.id) !== 'found')) return;
    this.host.say(this.hunt.praise[this.host.lang]);
    this.after(1500, () => {
      if (this.queue.length === 1) return this.host.finish();
      this.queue.shift();
      this.ask();
    });
  }

  draw(): void {
    const { things } = this.hunt;
    const cols = this.bestCols(things.length, this.w, this.h, 1);
    const cells = this.grid(things.length, cols, 0, 0, this.w, this.h);
    this.spots.clear();
    things.forEach((thing, i) => {
      const cell = cells[i];
      const size = Math.min(cell.w * 0.9, cell.h * 0.9, 170 * this.u);
      const state = this.state.get(thing.id)!;
      this.spots.set(thing.id, { x: cell.x, y: cell.y });
      if (state === 'hidden') return this.bush(thing, cell.x, cell.y, size);
      const card = this.card(`thing-${thing.id}`, cell.x, cell.y, size, size, state === 'found' ? {} : { onTap: () => this.tap(thing) });
      if (thing.picture) card.add(this.picture(thing.picture.src, 0, 0, size * 0.82, size * 0.82));
      else card.add(this.label(0, 0, thing.name[this.host.lang], size * 0.2, size * 0.88));
      if (state !== 'found') return;
      this.paint(card, size, size, WHITE, GOOD);
      const s = size * 0.26;
      const g = this.add.graphics({ x: cell.x + size / 2 - s * 0.5, y: cell.y - size / 2 + s * 0.5 });
      g.fillStyle(GOOD, 1).fillCircle(0, 0, s / 2);
      g.lineStyle(s * 0.12, WHITE, 1).beginPath().moveTo(-s * 0.24, 0).lineTo(-s * 0.06, s * 0.18).lineTo(s * 0.25, -s * 0.16).strokePath();
    });
  }

  private bush(thing: Found, x: number, y: number, size: number): void {
    const card = this.card(`bush-${thing.id}`, x, y, size, size, { onTap: () => this.tap(thing) });
    card.face.clear();
    const g = card.face;
    const r = size * 0.3;
    const puffs = [[-0.75, 0.35], [0.75, 0.35], [-0.4, -0.35], [0.4, -0.35], [0, 0.1]];
    g.fillStyle(INK, 1);
    for (const [px, py] of puffs) g.fillCircle(px * r, py * r, r * 0.82 + 3 * this.u);
    g.fillStyle(0x5fb760, 1);
    for (const [px, py] of puffs) g.fillCircle(px * r, py * r, r * 0.82);
    card.add(this.label(0, 0, '?', size * 0.34, size, '#ffffff'));
  }

  /** The next helpful tap, in CSS pixels. Used by browser tests. */
  answerPoint(): { x: number; y: number } | null {
    const next = this.hunt.things.find((t) => t.wanted && this.state.get(t.id) !== 'found');
    const spot = next && this.spots.get(next.id);
    return spot ? { x: spot.x / this.u, y: spot.y / this.u } : null;
  }
}
