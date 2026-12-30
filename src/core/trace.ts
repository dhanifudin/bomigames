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
