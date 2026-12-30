import { geoArea, geoCentroid } from 'd3-geo';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import type { Continent } from '../../data/countries';

const topology = world as unknown as Topology;

export const WORLD = feature(topology, topology.objects.countries as GeometryCollection) as FeatureCollection<Polygon | MultiPolygon>;

export const byNumeric = (numeric: string): Feature<Polygon | MultiPolygon> | undefined =>
  WORLD.features.find((f) => String(f.id).padStart(3, '0') === numeric);

/** Centre of the biggest landmass, so France is not pulled towards South America. */
export function mainCentre(f: Feature<Polygon | MultiPolygon>): [number, number] {
  const polygons: Position[][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const shapes: Polygon[] = polygons.map((coordinates) => ({ type: 'Polygon', coordinates }));
  return geoCentroid(shapes.reduce((a, b) => (geoArea(a) >= geoArea(b) ? a : b)));
}

export const BOUNDS: Record<Continent | 'world', [west: number, south: number, east: number, north: number]> = {
  asia: [25, -12, 148, 55],
  europe: [-11, 36, 30, 60],
  africa: [-20, -36, 52, 38],
  northAmerica: [-168, 8, -52, 72],
  southAmerica: [-82, -56, -34, 13],
  oceania: [110, -48, 180, -8],
  world: [-180, -58, 180, 80],
};

type Bounds = (typeof BOUNDS)['world'];

/**
 * Parts of the world for screens too small to show all of it. They are fixed,
 * so where the view sits says little about where the country is.
 */
const AMERICAS: Bounds = [-168, -56, -34, 72];
const EUROPE_AFRICA: Bounds = [-20, -36, 55, 62];
const ASIA_PACIFIC: Bounds = [25, -48, 180, 56];
export const REGIONS: Record<Continent, Bounds> = {
  northAmerica: AMERICAS, southAmerica: AMERICAS, europe: EUROPE_AFRICA, africa: EUROPE_AFRICA,
  asia: ASIA_PACIFIC, oceania: ASIA_PACIFIC,
};

/** Below this many screen pixels per degree, small countries are specks on a world map. */
const SPECKS = 1.7;

/** What a map question shows on a board of this size, in screen pixels. */
export function viewFor(continent: Continent, world: boolean, width: number, height: number): Bounds {
  if (!world) return BOUNDS[continent];
  const [west, south, east, north] = BOUNDS.world;
  return Math.min(width / (east - west), height / (north - south)) < SPECKS ? REGIONS[continent] : BOUNDS.world;
}
