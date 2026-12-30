/** Puzzle pictures, drawn as SVG addresses so that every game can show them. */
import type { Pic } from '../../core/question';

const INK = '#17324d';

export const COLORS = {
  red: '#e4475b', blue: '#1667b7', yellow: '#ffc93c', green: '#22a05b', purple: '#8e6bd1',
} as const;
export type Color = keyof typeof COLORS;
export const SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond'] as const;
export type Shape = (typeof SHAPES)[number];

export interface Figure { shape: Shape; color: Color; /** 1 fills its place. */ size?: number }

/** The loader reads data addresses only in base64, which takes plain ASCII. */
export function pic(width: number, height: number, body: string): Pic {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  const ascii = svg.replace(/[^\x20-\x7e]/g, (c) => `&#${c.codePointAt(0)};`);
  return { src: `data:image/svg+xml;base64,${btoa(ascii)}`, w: width * 3, h: height * 3 };
}

/** One shape centred in a square of 100 at (x, y). */
function shape({ shape: kind, color, size = 1 }: Figure, x: number, y: number): string {
  const paint = `fill="${COLORS[color]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  const r = 40 * size;
  const cx = x + 50;
  const cy = y + 50;
  const points = (list: number[][]) => `<polygon points="${list.map(([a, b]) => `${cx + a * r},${cy + b * r}`).join(' ')}" ${paint}/>`;
  if (kind === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${r}" ${paint}/>`;
  if (kind === 'square') return points([[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]);
  if (kind === 'triangle') return points([[0, -1], [1, 0.8], [-1, 0.8]]);
  if (kind === 'diamond') return points([[0, -1.1], [0.8, 0], [0, 1.1], [-0.8, 0]]);
  return points(Array.from({ length: 10 }, (_, i) => {
    const length = i % 2 ? 0.48 : 1.1;
    return [Math.sin((i * Math.PI) / 5) * length, -Math.cos((i * Math.PI) / 5) * length];
  }));
}

export const words = (x: number, y: number, size: number, text: string | number) =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="700" font-size="${size}" fill="${INK}" text-anchor="middle" dominant-baseline="central">${text}</text>`;

const box = (x: number, y: number, w: number, h: number, fill = '#fff') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" stroke="${INK}" stroke-width="4"/>`;

export const figure = (f: Figure): Pic => pic(100, 100, shape(f, 0, 0));

/** A count of the same shape, set out like dots on a die. */
export function cluster(f: Figure, count: number): Pic {
  const cols = count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const step = 100 / Math.max(cols, rows);
  const body = Array.from({ length: count }, (_, i) => {
    const x = (100 - step * cols) / 2 + (i % cols) * step;
    const y = (100 - step * rows) / 2 + Math.floor(i / cols) * step;
    return `<g transform="translate(${x} ${y}) scale(${step / 100})">${shape(f, 0, 0)}</g>`;
  });
  return pic(100, 100, body.join(''));
}

export const numberPic = (n: number): Pic => pic(100, 100, words(50, 52, n > 99 ? 40 : 56, n));

/** A row that ends in a question mark: what comes next? */
export function row(cells: (Figure | number)[]): Pic {
  const all = [...cells, null];
  const body = all.map((cell, i) => {
    const x = i * 110 + 5;
    if (cell === null) return box(x, 5, 100, 100, '#ffc93c') + words(x + 50, 58, 60, '?');
    if (typeof cell === 'number') return box(x, 5, 100, 100) + words(x + 50, 58, cell > 99 ? 40 : 52, cell);
    return box(x, 5, 100, 100) + shape(cell, x, 5);
  });
  return pic(all.length * 110, 110, body.join(''));
}

export interface Scale { left: Figure[]; right: Figure[]; /** -1 left side down, 1 right side down, 0 level. */ tilt: -1 | 0 | 1 }

/** One or more balance scales, one under another, and below them what is asked: one `big` is how many `small`? */
export function scales(list: Scale[], ask?: { big: Figure; small: Figure }): Pic {
  const body = list.map(({ left, right, tilt }, i) => {
    const top = i * 190;
    const drop = 22;
    const [ly, ry] = [top + 108 - tilt * drop, top + 108 + tilt * drop];
    const pan = (things: Figure[], cx: number, y: number) => {
      const each = Math.min(70, 210 / things.length);
      const from = cx - (each * things.length) / 2;
      return things.map((f, n) => `<g transform="translate(${from + n * each} ${y - each * 0.9}) scale(${each / 100})">${shape(f, 0, 0)}</g>`).join('')
        + `<path d="M${cx - 112} ${y}h224" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;
    };
    return `<path d="M130 ${ly}L370 ${ry}" stroke="${INK}" stroke-width="7" fill="none"/>`
      + `<path fill="#c3cfdb" stroke="${INK}" stroke-width="5" d="M250 ${top + 108}l34 68h-68z"/>`
      + pan(left, 130, ly) + pan(right, 370, ry);
  });
  const top = list.length * 190;
  if (ask) {
    body.push(box(70, top + 4, 360, 110, '#fff3cf') + shape(ask.big, 85, top + 9) + words(225, top + 61, 64, '=')
      + words(290, top + 61, 70, '?') + shape(ask.small, 320, top + 9));
  }
  return pic(500, top + (ask ? 120 : 0), body.join(''));
}

export type Cell = [number, number];

/** A figure made of squares on a grid of five. */
export function blocks(cells: readonly Cell[], color: Color): Pic {
  const w = Math.max(...cells.map(([x]) => x)) + 1;
  const h = Math.max(...cells.map(([, y]) => y)) + 1;
  const [ox, oy] = [(100 - w * 19) / 2, (100 - h * 19) / 2];
  return pic(100, 100, cells.map(([x, y]) =>
    `<rect x="${ox + x * 19}" y="${oy + y * 19}" width="19" height="19" fill="${COLORS[color]}" stroke="${INK}" stroke-width="3"/>`).join(''));
}

/** Where the front of a line is. */
export const flag = (): Pic => pic(100, 100, `<path d="M24 92V10" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M28 14h58L70 33l16 19H28z" fill="#22a05b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);

/** What is known about a line. The front is on the left. */
export type Clue =
  | { kind: 'before' | 'just'; a: number; b: number }
  | { kind: 'first' | 'last' | 'notFirst'; a: number };

export function clueCard(list: Clue[], things: Figure[]): Pic {
  const cols = list.length > 2 ? 2 : 1;
  const body = list.map((clue, i) => {
    const x = (i % cols) * 320;
    const y = Math.floor(i / cols) * 120;
    const at = (f: Figure, dx: number) => shape(f, x + dx, y + 8);
    const frame = box(x + 6, y + 6, 308, 106);
    const front = (dx: number) => `<path d="M${x + dx} ${y + 100}V${y + 22}h40l-10 15 10 15h-40" fill="#22a05b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    if (clue.kind === 'first') return frame + front(60) + at(things[clue.a], 130);
    if (clue.kind === 'last') return frame + front(40) + words(x + 135, y + 60, 46, '…') + at(things[clue.a], 180) + `<path d="M${x + 290} ${y + 25}v72" stroke="${INK}" stroke-width="8"/>`;
    if (clue.kind === 'notFirst') return frame + front(60) + at(things[clue.a], 130) + `<path d="M${x + 135} ${y + 15}l90 90m0-90l-90 90" stroke="#e4475b" stroke-width="10" stroke-linecap="round"/>`;
    // Joined in yellow means next to each other; an arrow means anywhere further back.
    if (clue.kind === 'just') return frame + `<rect x="${x + 58}" y="${y + 14}" width="200" height="90" rx="45" fill="#ffc93c"/>` + at(things[clue.a], 62) + at(things[clue.b], 150);
    return frame + at(things[clue.a], 20) + words(x + 160, y + 60, 56, '→') + at(things[(clue as { b: number }).b], 200);
  });
  return pic(cols * 320, Math.ceil(list.length / cols) * 120, body.join(''));
}

/** A square puzzle grid with some numbers filled in and one square asked about. */
export function gridPic(cells: (number | null)[], n: number, ask: number, boxed: boolean): Pic {
  const c = 100;
  const body = cells.map((value, i) => {
    const [x, y] = [(i % n) * c + 6, Math.floor(i / n) * c + 6];
    const fill = i === ask ? '#ffc93c' : '#fff';
    return `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`
      + (i === ask ? words(x + c / 2, y + c / 2 + 4, 60, '?') : value ? words(x + c / 2, y + c / 2 + 4, 60, value) : '');
  });
  const half = (n / 2) * c + 6;
  const lines = boxed ? `<path d="M${half} 6V${n * c + 6}M6 ${half}H${n * c + 6}" stroke="${INK}" stroke-width="9"/>` : '';
  return pic(n * c + 12, n * c + 12, body.join('') + lines
    + `<rect x="6" y="6" width="${n * c}" height="${n * c}" fill="none" stroke="${INK}" stroke-width="9"/>`);
}

/** A board with a hole in it, the squares that are left drawn in one colour. */
export function holed(width: number, height: number, hole: readonly Cell[], color: Color): Pic {
  const gone = new Set(hole.map(String));
  const body: string[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      body.push(`<rect x="${x * 60 + 6}" y="${y * 60 + 6}" width="60" height="60" fill="${gone.has(String([x, y])) ? '#fff' : COLORS[color]}" stroke="${INK}" stroke-width="${gone.has(String([x, y])) ? 0 : 3}"/>`);
    }
  }
  return pic(width * 60 + 12, height * 60 + 12, body.join('')
    + `<rect x="6" y="6" width="${width * 60}" height="${height * 60}" fill="none" stroke="${INK}" stroke-width="7"/>`);
}
