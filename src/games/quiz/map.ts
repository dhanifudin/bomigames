import { geoContains, geoEquirectangular, geoPath, type GeoProjection } from 'd3-geo';
import { COUNTRIES, type Country } from '../../data/countries';
import { BOUNDS, WORLD, byNumeric, mainCentre } from './geo';

export interface MapOptions {
  width: number;
  height: number;
  unit: number;
  highlight: boolean;
  world: boolean;
  reveal: boolean;
}

export function drawMap(ctx: CanvasRenderingContext2D, goal: Country, o: MapOptions): GeoProjection {
  const [west, south, east, north] = BOUNDS[o.world ? 'world' : goal.continent];
  const pad = 8 * o.unit;
  const projection = geoEquirectangular()
    .rotate([-(west + east) / 2, 0])
    .fitExtent([[pad, pad], [o.width - pad, o.height - pad]], {
      type: 'MultiPoint',
      coordinates: [west, (west + east) / 2, east].flatMap((lon) => [south, (south + north) / 2, north].map((lat) => [lon, lat])),
    });
  const path = geoPath(projection, ctx);
  const candidates = new Set(o.highlight ? COUNTRIES.filter((c) => c.continent === goal.continent).map((c) => c.numeric) : []);
  const target = byNumeric(goal.numeric)!;
  ctx.lineJoin = 'round';
  for (const f of WORLD.features) {
    if (f.id === '010') continue; // Antarctica only takes space from the countries.
    const shown = o.reveal && f === target;
    ctx.beginPath();
    path(f);
    ctx.fillStyle = shown ? '#ffc93c' : candidates.has(String(f.id).padStart(3, '0')) ? '#a8dc8f' : '#f3f6ee';
    ctx.fill();
    ctx.strokeStyle = '#17324d';
    ctx.lineWidth = (shown ? 3 : 1) * o.unit;
    ctx.stroke();
  }
  return projection;
}

/** Judges a tap: the goal, another country, or open sea (null). */
export function judgeTap(projection: GeoProjection, goal: Country, x: number, y: number, unit: number): boolean | null {
  const lonLat = projection.invert!([x, y]);
  if (!lonLat) return null;
  const target = byNumeric(goal.numeric)!;
  const [gx, gy] = projection(mainCentre(target))!;
  // Small countries get a finger-sized tap area around their centre.
  if (geoContains(target, lonLat) || Math.hypot(x - gx, y - gy) <= 28 * unit) return true;
  return WORLD.features.some((f) => geoContains(f, lonLat)) ? false : null;
}

export const centreOf = (projection: GeoProjection, goal: Country): [number, number] =>
  projection(mainCentre(byNumeric(goal.numeric)!))!;
