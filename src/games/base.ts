import * as Phaser from 'phaser';
import { chime } from '../core/audio';
import type { GameHost } from './types';

export const INK = 0x17324d;
export const WHITE = 0xffffff;
export const GOOD = 0x1f9d63;
export const SUN = 0xffc93c;
export const FONT = '"Baloo 2", sans-serif';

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

  protected card(
    id: string, x: number, y: number, width: number, height: number,
    { fill = WHITE, correct = false, onTap }: { fill?: number; correct?: boolean; onTap?: () => void } = {},
  ): Card {
    const face = this.add.graphics();
    const card = this.add.container(x, y, [face]) as Card;
    card.face = face;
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
  protected tick(x: number, y: number, size = 56 * this.u): void {
    const g = this.add.graphics({ x, y });
    g.fillStyle(GOOD, 1).fillCircle(0, 0, size / 2);
    g.lineStyle(size * 0.12, WHITE, 1).beginPath()
      .moveTo(-size * 0.24, 0).lineTo(-size * 0.06, size * 0.18).lineTo(size * 0.25, -size * 0.16).strokePath();
    chime('good');
  }

  protected after(ms: number, done: () => void): void {
    this.busy = true;
    this.time.delayedCall(ms, () => { this.busy = false; done(); });
  }

  /** Splits an area into equal cells and returns their centres. */
  protected grid(count: number, cols: number, left: number, top: number, width: number, height: number) {
    const rows = Math.ceil(count / cols);
    const cw = width / cols;
    const ch = height / rows;
    return Array.from({ length: count }, (_, i) => ({
      x: left + cw * (i % cols) + cw / 2,
      y: top + ch * Math.floor(i / cols) + ch / 2,
      w: cw, h: ch,
    }));
  }
}
