import * as Phaser from 'phaser';
import { chime } from '../core/audio';
import type { Pic } from '../core/question';
import type { GameHost } from './types';

export const INK = 0x17324d;
export const WHITE = 0xffffff;
export const GOOD = 0x1f9d63;
export const SUN = 0xffc93c;
export const BAD = 0xd4142a;
export const FONT = '"Baloo 2", sans-serif';
export const ARABIC = '"Scheherazade New", serif';

export interface Target { id: string; x: number; y: number; correct: boolean }

export interface Card extends Phaser.GameObjects.Container {
  face: Phaser.GameObjects.Graphics;
}

/**
 * Shared board behaviour. Subclasses implement draw(), which rebuilds the board
 * from their own state, so a resize or rotation never loses progress.
 */
export abstract class BoardScene extends Phaser.Scene {
  private targets = new Map<string, { object: Card; correct: boolean }>();
  protected busy = false;

  constructor(protected host: GameHost) {
    super('board');
  }

  /** Device pixels per CSS pixel. */
  get u(): number { return this.registry.get('dpr') as number; }
  get w(): number { return this.scale.width; }
  get h(): number { return this.scale.height; }

  abstract draw(): void;

  /** Seconds for the current question; 0 means no timer. */
  private limit = 0;
  private left = 0;
  private onTimeout?: () => void;

  protected startTimer(seconds: number, onTimeout: () => void): void {
    this.limit = this.left = seconds * 1000;
    this.onTimeout = onTimeout;
    this.host.time(seconds ? 1 : null);
  }

  protected stopTimer(): void {
    this.limit = 0;
  }

  update(_: number, delta: number): void {
    if (!this.limit || this.busy) return;
    this.left = Math.max(0, this.left - delta);
    this.host.time(this.left / this.limit);
    if (this.left > 0) return;
    this.limit = 0;
    this.onTimeout?.();
  }

  protected get calm(): boolean {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Crack and cross over a wrong choice, plus a jolt of the whole board. */
  protected crack(x: number, y: number, size: number) {
    const g = this.add.graphics({ x, y });
    g.lineStyle(3 * this.u, INK, 1).beginPath().moveTo(-size * 0.1, -size * 0.5).lineTo(size * 0.08, -size * 0.2)
      .lineTo(-size * 0.12, size * 0.05).lineTo(size * 0.1, size * 0.28).lineTo(-size * 0.04, size * 0.5).strokePath();
    const r = size * 0.24;
    g.fillStyle(BAD, 1).fillCircle(0, 0, r);
    g.lineStyle(r * 0.28, WHITE, 1).lineBetween(-r * 0.45, -r * 0.45, r * 0.45, r * 0.45).lineBetween(-r * 0.45, r * 0.45, r * 0.45, -r * 0.45);
    return g;
  }

  protected jolt(): void {
    chime('bad');
    if (!this.calm) this.cameras.main.shake(300, 0.012);
  }

  protected fail(x: number, y: number, size: number): void {
    this.jolt();
    const mark = this.crack(x, y, size);
    this.tweens.add({ targets: mark, alpha: 0, delay: 700, duration: 400, onComplete: () => mark.destroy() });
  }

  /** Tick, confetti and the streak bonus. */
  protected celebrate(x: number, y: number, streak: number): void {
    this.tick(x, y, 56 * this.u, streak);
    if (this.calm) return;
    const colors = [SUN, 0xe4475b, 0x1667b7, GOOD, 0x8fd3f4];
    const count = streak >= 3 ? 36 : 16;
    for (let i = 0; i < count; i++) {
      const bit = this.add.rectangle(x, y, 9 * this.u, 14 * this.u, colors[i % colors.length]);
      const angle = (Math.PI * 2 * i) / count;
      const reach = (90 + Math.random() * 90) * this.u;
      this.tweens.add({
        targets: bit, x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach + 60 * this.u,
        angle: 360, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => bit.destroy(),
      });
    }
    if (streak >= 3) {
      const text = this.label(x, y - 56 * this.u, `x2  ${streak}!`, 34 * this.u, this.w, '#c4304a').setStroke('#ffffff', 8 * this.u);
      this.tweens.add({ targets: text, y: text.y - 40 * this.u, alpha: 0, delay: 300, duration: 700, onComplete: () => text.destroy() });
    }
  }

  protected start(): void {
    const redraw = () => this.redraw();
    this.scale.on(Phaser.Scale.Events.RESIZE, redraw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, redraw));
    this.redraw();
  }

  redraw(): void {
    this.tweens.killAll();
    // Destroy, not just remove: a removed card stays tappable and swallows taps meant for new ones.
    for (const child of [...this.children.list]) child.destroy();
    this.targets.clear();
    this.draw();
  }

  /** Positions of tappable things in CSS pixels, used by browser tests. */
  targetList(): Target[] {
    return [...this.targets].map(([id, t]) => ({ id, x: ((t.object.data?.get('testX') as number) ?? t.object.x) / this.u, y: t.object.y / this.u, correct: t.correct }));
  }

  /** Loads pictures under their address as the key. */
  protected loadPics(pics: readonly Pic[]): void {
    for (const p of new Map(pics.map((pic) => [pic.src, pic])).values()) this.load.svg(p.src, p.src, { width: p.w, height: p.h });
  }

  protected card(
    id: string, x: number, y: number, width: number, height: number,
    { fill = WHITE, correct = false, onTap }: { fill?: number; correct?: boolean; onTap?: () => void } = {},
  ): Card {
    const face = this.add.graphics();
    const card = this.add.container(x, y, [face]) as Card;
    card.face = face;
    card.name = id;
    this.paint(card, width, height, fill);
    card.setSize(width, height);
    if (onTap) {
      card.setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => { if (!this.busy) onTap(); });
      this.targets.set(id, { object: card, correct });
    }
    return card;
  }

  protected paint(card: Card, width: number, height: number, fill: number, edge = INK): void {
    const r = Math.min(18 * this.u, height / 3);
    const g = card.face.clear();
    g.fillStyle(INK, 0.18).fillRoundedRect(-width / 2, -height / 2 + 6 * this.u, width, height, r);
    g.fillStyle(fill, 1).fillRoundedRect(-width / 2, -height / 2, width, height, r);
    g.lineStyle(3 * this.u, edge, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, r);
  }

  protected label(x: number, y: number, text: string, size: number, maxWidth: number, color = '#17324d') {
    const item = this.add.text(x, y, text, {
      fontFamily: FONT, fontSize: `${Math.round(size)}px`, color, align: 'center',
      wordWrap: { width: maxWidth },
    }).setOrigin(0.5);
    if (item.width > maxWidth) item.setScale(maxWidth / item.width);
    return item;
  }

  /** Arabic text, with room for the marks above and below the letters. */
  protected arabic(x: number, y: number, text: string, size: number, maxWidth: number) {
    const item = this.add.text(x, y, text, {
      fontFamily: ARABIC, fontStyle: '700', fontSize: `${Math.round(size)}px`, color: '#17324d',
      // Phaser takes the line height from this sample, so it needs deep tails and tall marks.
      testString: 'أَعُخٍجِ', padding: { x: Math.round(size * 0.1), y: Math.round(size * 0.15) },
    }).setOrigin(0.5);
    if (item.width > maxWidth) item.setScale(maxWidth / item.width);
    return item;
  }

  /** A loudspeaker, for a card that is only a sound. */
  protected speaker(size: number) {
    const g = this.add.graphics();
    const s = size / 2;
    g.fillStyle(INK, 1).fillPoints([[-0.8, -0.3], [-0.45, -0.3], [0, -0.75], [0, 0.75], [-0.45, 0.3], [-0.8, 0.3]]
      .map(([x, y]) => ({ x: x * s, y: y * s })) as Phaser.Math.Vector2[], true);
    g.lineStyle(s * 0.14, INK, 1);
    for (const r of [0.35, 0.7]) g.beginPath().arc(s * 0.12, 0, s * r, -0.8, 0.8).strokePath();
    return g;
  }

  /** A number as that many dots, in rows of up to five or six. */
  protected dots(count: number, width: number, height: number) {
    const g = this.add.graphics();
    const cols = count <= 3 ? count : count <= 4 ? 2 : count <= 9 ? 3 : 4;
    const rows = Math.ceil(count / cols);
    const step = Math.min(width / cols, height / rows);
    g.fillStyle(INK, 1);
    for (let i = 0; i < count; i++) {
      g.fillCircle((i % cols - (cols - 1) / 2) * step, (Math.floor(i / cols) - (rows - 1) / 2) * step, step * 0.34);
    }
    return g;
  }

  /** The pattern on the back of a face-down card. */
  protected cardBack(card: Card, height: number): void {
    const g = this.add.graphics();
    g.lineStyle(3 * this.u, INK, 1).strokeCircle(0, 0, height * 0.28)
      .strokeEllipse(0, 0, height * 0.28, height * 0.56)
      .lineBetween(-height * 0.28, 0, height * 0.28, 0);
    card.add(g);
  }

  /** Picture scaled to fit inside a box without stretching. */
  protected picture(key: string, x: number, y: number, maxW: number, maxH: number) {
    const image = this.add.image(x, y, key);
    image.setScale(Math.min(maxW / image.width, maxH / image.height));
    return image;
  }

  protected wobble(card: Card): void {
    chime('bad');
    const x = card.x;
    this.tweens.add({
      targets: card, x: x + 10 * this.u, duration: 60, yoyo: true, repeat: 2,
      onComplete: () => { card.x = x; },
    });
  }

  protected glow(card: Card): void {
    const ring = this.add.graphics({ x: card.x, y: card.y });
    const pad = 8 * this.u;
    ring.lineStyle(7 * this.u, SUN, 1)
      .strokeRoundedRect(-card.width / 2 - pad, -card.height / 2 - pad, card.width + pad * 2, card.height + pad * 2, 22 * this.u);
    this.tweens.add({ targets: ring, alpha: 0.25, duration: 450, yoyo: true, repeat: -1 });
  }

  /** A tick, so success never depends on colour alone. */
  protected tick(x: number, y: number, size = 56 * this.u, streak = 0) {
    const g = this.add.graphics({ x, y });
    g.fillStyle(GOOD, 1).fillCircle(0, 0, size / 2);
    g.lineStyle(size * 0.12, WHITE, 1).beginPath()
      .moveTo(-size * 0.24, 0).lineTo(-size * 0.06, size * 0.18).lineTo(size * 0.25, -size * 0.16).strokePath();
    chime('good', streak);
    return g;
  }

  protected after(ms: number, done: () => void): void {
    this.busy = true;
    this.time.delayedCall(ms, () => { this.busy = false; done(); });
  }

  /** The column count that makes cards of one shape (width over height) as big as possible. */
  protected bestCols(count: number, width: number, height: number, ratio: number): number {
    let best = { cols: 1, size: 0 };
    for (let cols = 1; cols <= count; cols++) {
      const size = Math.min(width / cols, (height / Math.ceil(count / cols)) * ratio);
      if (size > best.size) best = { cols, size };
    }
    return best.cols;
  }

  /** Splits an area into equal cells and returns their centres. */
  protected grid(count: number, cols: number, left: number, top: number, width: number, height: number) {
    const rows = Math.ceil(count / cols);
    const cw = width / cols;
    const ch = height / rows;
    // A short last row sits in the middle instead of hugging the left.
    const short = rows * cols - count;
    return Array.from({ length: count }, (_, i) => ({
      x: left + cw * (i % cols) + cw / 2 + (Math.floor(i / cols) === rows - 1 ? (short * cw) / 2 : 0),
      y: top + ch * Math.floor(i / cols) + ch / 2,
      w: cw, h: ch,
    }));
  }
}
