export type ColorName = 'red' | 'white' | 'blue' | 'green' | 'black' | 'gold' | 'orange';

export const PAINTS: Record<ColorName, number> = {
  red: 0xd4142a, white: 0xffffff, blue: 0x1c3f94, green: 0x008c45,
  black: 0x111111, gold: 0xffce00, orange: 0xf4811f,
};

/** Areas in flag units: the flag is 1 wide and 1 high. */
export type Region =
  | { color: ColorName; rect: [x: number, y: number, w: number, h: number] }
  | { color: ColorName; disc: true };

const rows = (colors: ColorName[], weights = colors.map(() => 1)): Region[] => {
  const total = weights.reduce((a, b) => a + b, 0);
  let y = 0;
  return colors.map((color, i) => {
    const h = weights[i] / total;
    const region: Region = { color, rect: [0, y, 1, h] };
    y += h;
    return region;
  });
};

const columns = (...colors: ColorName[]): Region[] =>
  colors.map((color, i) => ({ color, rect: [i / colors.length, 0, 1 / colors.length, 1] }));

export const FLAG_SHAPES: Record<string, Region[]> = {
  id: rows(['red', 'white']),
  jp: [{ color: 'white', rect: [0, 0, 1, 1] }, { color: 'red', disc: true }],
  fr: columns('blue', 'white', 'red'),
  de: rows(['black', 'red', 'gold']),
  it: columns('green', 'white', 'red'),
  nl: rows(['red', 'white', 'blue']),
  ng: columns('green', 'white', 'green'),
  th: rows(['red', 'white', 'blue', 'white', 'red'], [1, 1, 2, 1, 1]),
  ru: rows(['white', 'blue', 'red']),
  co: rows(['gold', 'blue', 'red'], [2, 1, 1]),
  pe: columns('red', 'white', 'red'),
};
