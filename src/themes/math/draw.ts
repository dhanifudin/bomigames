/** Pictures for maths missions: clocks, coins, tiles and cakes. */
import type { Pic } from '../../core/question';
import { COLORS, pic, words, type Cell } from '../logic/draw';

const INK = '#17324d';
const line = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;

export function clock(hour: number, minute: number): Pic {
  const hand = (turn: number, length: number, width: number) =>
    `<line x1="100" y1="100" x2="${100 + Math.sin(turn * 2 * Math.PI) * length}" y2="${100 - Math.cos(turn * 2 * Math.PI) * length}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round"/>`;
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) / 12) * 2 * Math.PI;
    return words(100 + Math.sin(a) * 74, 100 - Math.cos(a) * 74, 19, i + 1);
  }).join('');
  return pic(200, 200, `<circle cx="100" cy="100" r="94" fill="#fff" stroke="${INK}" stroke-width="7"/>${numbers}`
    + `${hand((hour % 12) / 12 + minute / 720, 42, 9)}${hand(minute / 60, 62, 5)}<circle cx="100" cy="100" r="7" fill="${INK}"/>`);
}

export const rupiah = (n: number): string => `Rp${n.toLocaleString('id-ID')}`;

export function coins(values: number[]): Pic {
  const cols = Math.min(values.length, 4);
  const body = values.map((v, i) => {
    const [x, y] = [(i % cols) * 110 + 55, Math.floor(i / cols) * 110 + 55];
    return `<circle cx="${x}" cy="${y}" r="50" fill="${v >= 1000 ? '#ffc93c' : '#d8dde6'}" ${line}/>${words(x, y, 30, v)}`;
  });
  return pic(cols * 110, Math.ceil(values.length / cols) * 110, body.join(''));
}

/** A floor of square tiles. */
export function tiles(cells: readonly Cell[]): Pic {
  const w = Math.max(...cells.map(([x]) => x)) + 1;
  const h = Math.max(...cells.map(([, y]) => y)) + 1;
  return pic(w * 40 + 8, h * 40 + 8, cells.map(([x, y]) =>
    `<rect x="${x * 40 + 4}" y="${y * 40 + 4}" width="40" height="40" fill="#8fd3f4" ${line}/>`).join(''));
}

/** A cake cut into equal slices, some with icing. */
export function cake(parts: number, iced: number): Pic {
  const point = (i: number) => `${50 + Math.sin((i / parts) * 2 * Math.PI) * 45} ${50 - Math.cos((i / parts) * 2 * Math.PI) * 45}`;
  return pic(100, 100, Array.from({ length: parts }, (_, i) =>
    `<path d="M50 50L${point(i)}A45 45 0 0 1 ${point(i + 1)}Z" fill="${i < iced ? COLORS.red : '#fff3cf'}" ${line}/>`).join(''));
}

export type Polygon = 'triangle' | 'square' | 'pentagon' | 'hexagon' | 'circle';
export const SIDES: Record<Polygon, number> = { circle: 0, triangle: 3, square: 4, pentagon: 5, hexagon: 6 };

function polygon(kind: Polygon, cx: number, cy: number, r: number, fill: string): string {
  if (kind === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${line}/>`;
  const n = SIDES[kind];
  const turn = kind === 'square' ? Math.PI / 4 : 0;
  const points = Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * 2 * Math.PI;
    return `${cx + Math.sin(a) * r},${cy - Math.cos(a) * r}`;
  });
  return `<polygon points="${points.join(' ')}" fill="${fill}" ${line}/>`;
}

/** Shapes spread over a few rows, in the given order and colours. */
export function scatter(shapes: Polygon[]): Pic {
  const cols = Math.min(shapes.length, 5);
  const fills = Object.values(COLORS);
  const body = shapes.map((kind, i) =>
    polygon(kind, (i % cols) * 100 + 50 + (i % 2 ? 6 : -6), Math.floor(i / cols) * 100 + 50 + ((i * 7) % 3) * 4, 38, fills[(i * 3 + 1) % fills.length]));
  return pic(cols * 100, Math.ceil(shapes.length / cols) * 108, body.join(''));
}

/** A number line: ticks with a number, a letter to fill in, or nothing. */
export function numberLine(marks: (number | string | null)[]): Pic {
  const gap = 640 / (marks.length - 1);
  const body = marks.map((mark, i) => {
    const x = 50 + i * gap;
    const tick = `<path d="M${x} 40v44" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    if (mark === null) return tick;
    if (typeof mark === 'number') return tick + words(x, 136, String(mark).length > 3 ? 38 : String(mark).length > 2 ? 44 : 54, mark);
    return tick + `<circle cx="${x}" cy="136" r="38" fill="#ffc93c" ${line}/>` + words(x, 138, 46, mark);
  });
  return pic(740, 190, `<path d="M14 62h712" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`
    + `<path d="M726 62l-18-12v24zM14 62l18-12v24z" fill="${INK}"/>` + body.join(''));
}

/** A ruler in centimetres with a pencil lying along it. */
export function ruler(from: number, to: number, length = 12): Pic {
  const cm = 600 / length;
  const x = (n: number) => 40 + n * cm;
  const ticks = Array.from({ length: length + 1 }, (_, n) =>
    `<path d="M${x(n)} 116v34" stroke="${INK}" stroke-width="5"/>` + words(x(n), 184, 36, n)).join('');
  const pencil = `<path d="M${x(from)} 34h${(to - from) * cm - 40}l40 26-40 26H${x(from)}z" fill="#ffc93c" ${line}/>`
    + `<path d="M${x(to) - 14} 51l14 9-14 9z" fill="${INK}"/><rect x="${x(from)}" y="34" width="20" height="52" fill="#f08aa0" ${line}/>`;
  return pic(680, 230, `<rect x="12" y="116" width="656" height="102" rx="10" fill="#fff" ${line}/>` + ticks + pencil);
}

export const BAR_COLORS = ['#e4475b', '#3b9fe0', '#ffc93c', '#22a05b'];

/** A bar chart: one bar a colour, with a numbered scale up the side. */
export function barChart(values: number[], scale: number): Pic {
  const top = Math.max(...values.map((v) => Math.ceil(v / scale))) + 1;
  const row = 300 / top;
  const lines = Array.from({ length: top + 1 }, (_, n) => {
    const y = 330 - n * row;
    return `<path d="M70 ${y}h${values.length * 110 + 20}" stroke="${n ? '#c3cfdb' : INK}" stroke-width="${n ? 2 : 5}"/>` + words(40, y + 2, 26, n * scale);
  }).join('');
  const bars = values.map((v, i) =>
    `<rect x="${95 + i * 110}" y="${330 - (v / scale) * row}" width="70" height="${(v / scale) * row}" fill="${BAR_COLORS[i]}" ${line}/>`).join('');
  return pic(values.length * 110 + 110, 350, lines + bars + `<path d="M70 20v310" stroke="${INK}" stroke-width="5"/>`);
}
