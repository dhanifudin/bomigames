/**
 * Judging a traced shape. Everything is measured in a unit square: `samples`
 * are points spread over the shape, and a stroke is the path of the finger.
 */
export interface Pt { x: number; y: number }

const near = (a: Pt, b: Pt, reach: number): boolean => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= reach * reach;

/** A path with points added so that none is further than `step` from the next. */
export function dense(path: readonly Pt[], step = 0.02): Pt[] {
  const out: Pt[] = [];
  path.forEach((p, i) => {
    const from = path[i - 1];
    const parts = from ? Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / step)) : 1;
    for (let n = 1; n <= parts; n++) out.push(from ? { x: from.x + ((p.x - from.x) * n) / parts, y: from.y + ((p.y - from.y) * n) / parts } : p);
  });
  return out;
}

/** The samples a stroke passes over. */
export const touched = (samples: readonly Pt[], stroke: readonly Pt[], reach: number): number[] =>
  samples.flatMap((s, i) => (stroke.some((p) => near(s, p, reach)) ? [i] : []));

/** The share of a stroke that is away from the shape. */
export function astray(samples: readonly Pt[], stroke: readonly Pt[], reach: number): number {
  if (!stroke.length) return 0;
  return stroke.filter((p) => !samples.some((s) => near(s, p, reach))).length / stroke.length;
}

/** How far a stroke travels away from the shape, all its wanderings added up. */
export function excursion(samples: readonly Pt[], stroke: readonly Pt[], reach: number): number {
  let away = 0, never = stroke.length > 0;
  stroke.forEach((p, i) => {
    if (samples.some((s) => near(s, p, reach))) { never = false; return; }
    if (i) away += Math.hypot(p.x - stroke[i - 1].x, p.y - stroke[i - 1].y);
  });
  // A stroke that never comes near is wrong however short.
  return never ? Infinity : away;
}

/** Strokes that pass over every sample, lifting the pen where the shape has a gap. */
export function route(samples: readonly Pt[], gap: number): Pt[][] {
  const left = [...samples];
  const strokes: Pt[][] = [];
  let at: Pt | undefined;
  while (left.length) {
    let best = 0;
    if (at) {
      for (let i = 1; i < left.length; i++) {
        if (Math.hypot(left[i].x - at.x, left[i].y - at.y) < Math.hypot(left[best].x - at.x, left[best].y - at.y)) best = i;
      }
    }
    const [next] = left.splice(best, 1);
    if (!at || !near(at, next, gap)) strokes.push([]);
    strokes[strokes.length - 1].push(next);
    at = next;
  }
  return strokes;
}

/** The separate pieces of a shape: samples that neighbour each other, at most `gap` apart. */
export function parts(samples: readonly Pt[], gap: number): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  samples.forEach((_, start) => {
    if (seen.has(start)) return;
    const part = [start];
    seen.add(start);
    for (let n = 0; n < part.length; n++) {
      samples.forEach((s, i) => {
        if (!seen.has(i) && near(samples[part[n]], s, gap)) { seen.add(i); part.push(i); }
      });
    }
    out.push(part);
  });
  return out;
}

/** A shape to be written: its large strokes, and its dots and other small marks. */
export interface Shape {
  samples: readonly Pt[];
  body: number[][];
  /** `room` is how many dots the mark holds: two dots side by side are one mark. */
  marks: { at: number[]; room: number }[];
}

export interface Rules {
  /** The share of the body that must be written over. */
  need: number;
  /** How far from the shape the finger may be. */
  reach: number;
  /** How far a stroke may travel, in all, while further away than that. */
  stray: number;
}

/** How near the finger must pass to a point of the shape to count it as written. */
export const COVER = 0.075;
/** A stroke no larger than this is a dot. */
const TAP = 0.07;
/** A part no larger than this, and small beside the largest part, is a mark. */
const MARK = 0.3;

const box = (points: readonly Pt[]) => {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  return { w, h, x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2 };
};

/**
 * `points` cover the whole thickness of the shape and are at most `gap` apart
 * where they belong together. With `core`, only those points are kept to judge
 * by: the middle of each stroke, so that a fat letter is not a wide target.
 */
export function shapeOf(points: readonly Pt[], gap: number, core?: (i: number) => boolean): Shape {
  const all = parts(points, gap);
  const largest = Math.max(0, ...all.map((p) => p.length));
  const kept = points.map((_, i) => !core || core(i));
  const index = new Map<number, number>();
  const samples = points.filter((_, i) => kept[i] && index.set(i, index.size));
  const shape: Shape = { samples, body: [], marks: [] };
  for (const part of all) {
    const { w, h } = box(part.map((i) => points[i]));
    const at = part.filter((i) => kept[i]).map((i) => index.get(i)!);
    if (!at.length) continue;
    if (part.length === largest || Math.max(w, h) > MARK || part.length > largest * 0.35) { shape.body.push(at); continue; }
    shape.marks.push({ at, room: Math.max(1, Math.round(Math.max(w, h) / Math.max(Math.min(w, h), 0.06))) });
  }
  return shape;
}

const share = (shape: Shape, at: readonly number[], ink: readonly Pt[], reach: number): number =>
  at.filter((i) => ink.some((p) => near(shape.samples[i], p, reach))).length / at.length;

/**
 * Judges what has been written when the finger lifts: `strokes` are all the
 * strokes so far, the last one just finished. A shape is done when its body is
 * written over and every mark has its dots; a stroke is wrong when it leaves
 * the shape, or is a dot where the shape has none or has enough already.
 */
export function judge(shape: Shape, strokes: readonly (readonly Pt[])[], rules: Rules): 'more' | 'done' | 'wrong' {
  const { samples } = shape;
  const isTap = (stroke: readonly Pt[]) => { const b = box(stroke); return Math.max(b.w, b.h) <= TAP; };
  // Dots, with two dabs on one spot counted once, and the sample each lies nearest to.
  const dots: { x: number; y: number; on: number }[] = [];
  for (const stroke of strokes) {
    if (!stroke.length || !isTap(stroke)) continue;
    const c = box(stroke);
    if (dots.some((d) => near(d, c, 0.03))) continue;
    // A dot belongs to the mark it is nearest to; on a stroke of the body it is only a touch-up.
    const nearest = (among: readonly number[], reach: number) => among.reduce((best, i) =>
      (near(samples[i], c, reach) && (best < 0 || Math.hypot(samples[i].x - c.x, samples[i].y - c.y) < Math.hypot(samples[best].x - c.x, samples[best].y - c.y)) ? i : best), -1);
    let on = nearest(shape.marks.flatMap((m) => m.at), rules.reach);
    if (on < 0) on = nearest(shape.body.flat(), 0.05);
    dots.push({ x: c.x, y: c.y, on });
  }
  const dotsOn = (mark: Shape['marks'][number]) => dots.filter((d) => mark.at.includes(d.on)).length;

  const last = strokes[strokes.length - 1];
  if (last?.length) {
    if (isTap(last)) {
      if (dots.some((d) => d.on < 0) || shape.marks.some((m) => dotsOn(m) > m.room)) return 'wrong';
    } else if (excursion(samples, last, rules.reach) > rules.stray) return 'wrong';
  }

  const ink = strokes.flat();
  if (!ink.length) return 'more';
  if (shape.marks.some((m) => dotsOn(m) < m.room && share(shape, m.at, ink, 0.05) < 0.6)) return 'more';
  if (shape.body.some((part) => share(shape, part, ink, COVER) < 0.5)) return 'more';
  return share(shape, shape.body.flat(), ink, COVER) >= rules.need ? 'done' : 'more';
}
