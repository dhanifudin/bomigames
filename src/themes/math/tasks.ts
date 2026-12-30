/**
 * Maths asked as little missions, leading up to olympiad thinking. Each task
 * carries the working (`check`) so that tests can confirm its answer.
 */
import { t, type Text } from '../../core/i18n';
import type { Choice, Pic, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import type { LevelSpec } from '../levels';
import type { Cell } from '../logic/draw';
import { barChart, cake, clock, coins, ruler, rupiah, scatter, SIDES, tiles, type Polygon } from './draw';
import { wrongNumbers } from './sums';

export interface Task {
  prompt: Text;
  /** The number this task collects in the passport. */
  about: number;
  answer: string;
  choices: Choice[];
  board?: Question['board'];
  /** The arithmetic behind the answer, where there is some. */
  check?: string;
}

const pick = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const one = <T>(list: readonly T[]): T => sample(list, 1)[0];
const text = (value: string): Choice => ({ id: value, name: t(value, value), big: true });

/** A task answered by a number. */
function counted(spec: LevelSpec, answer: number, prompt: Text, rest: Partial<Task> = {}): Task {
  const choices = shuffle([answer, ...wrongNumbers(answer, spec.choices - 1, spec.lookalikes, answer + 6)]).map((n) => text(String(n)));
  return { prompt, about: answer, answer: String(answer), choices, check: String(answer), ...rest };
}

/** A task answered by one of several written things, such as a time or a price. */
function written(spec: LevelSpec, about: number, prompt: Text, answer: string, wrong: string[], rest: Partial<Task> = {}): Task {
  const others = sample([...new Set(wrong)].filter((w) => w !== answer), spec.choices - 1);
  return { prompt, about, answer, choices: shuffle([answer, ...others]).map(text), ...rest };
}

const WHO: [string, string][] = [['Kelinci', 'Rabbit'], ['Kucing', 'Cat'], ['Panda', 'Panda'], ['Robot', 'Robot'], ['Naga kecil', 'Little dragon']];
const WHAT: [string, string][] = [['apel', 'apples'], ['kelereng', 'marbles'], ['permata', 'gems'], ['kue', 'cookies'], ['bintang', 'stars']];

function story(): { who: Text; what: Text } {
  const [who, whoEn] = one(WHO);
  const [what, whatEn] = one(WHAT);
  return { who: t(who, whoEn), what: t(what, whatEn) };
}

/** Kindergarten: joining and taking away, then finding how many more. */
function tiny(spec: LevelSpec, picture: Pic): Task {
  const { who, what } = story();
  const total = spec.tier === 1 ? pick(3, 5) : pick(5, 10);
  const part = pick(1, total - 1);
  if (spec.tier === 3 || spec.deep) {
    return counted(spec, total - part, t(
      `${who.id} ingin punya ${total} ${what.id}. Sudah ada ${part}. Kurang berapa lagi?`,
      `${who.en} wants ${total} ${what.en} and has ${part}. How many more are needed?`,
    ), { check: `${total}-${part}`, board: { groups: [part], picture } });
  }
  const adding = Math.random() < 0.5;
  return adding
    ? counted(spec, total, t(
      `${who.id} punya ${part} ${what.id}, lalu dapat ${total - part} lagi. Jadi berapa?`,
      `${who.en} has ${part} ${what.en} and gets ${total - part} more. How many now?`,
    ), { check: `${part}+${total - part}`, board: { groups: [part, total - part], picture } })
    : counted(spec, total - part, t(
      `${who.id} punya ${total} ${what.id}, diberikan ${part}. Sisa berapa?`,
      `${who.en} has ${total} ${what.en} and gives away ${part}. How many are left?`,
    ), { check: `${total}-${part}`, board: { groups: [total], crossed: part, picture } });
}

const COINS = [100, 200, 500, 1000];

/** Grade 1: stories to 50, a hidden number, then coins. */
function first(spec: LevelSpec): Task {
  const { who, what } = story();
  const a = pick(8, spec.tier === 1 ? 20 : 30);
  const b = pick(3, Math.min(19, 50 - a));
  if (spec.tier === 3) {
    const purse = Array.from({ length: spec.deep ? 5 : 3 }, () => one(COINS));
    const total = purse.reduce((s, v) => s + v, 0);
    return written(spec, purse.length, t('Berapa uang di dompet ajaib ini?', 'How much money is in this magic purse?'), rupiah(total),
      [-200, -100, 100, 200, 300, 500, 1000].map((d) => rupiah(Math.max(100, total + d))), { board: { image: coins(purse) }, check: purse.join('+') });
  }
  if (spec.deep) {
    const c = pick(2, Math.min(9, a + b - 1));
    return counted(spec, a + b - c, t(
      `${who.id} punya ${a} ${what.id}. Dapat ${b} lagi, lalu hilang ${c}. Sekarang berapa?`,
      `${who.en} has ${a} ${what.en}, finds ${b} more, then loses ${c}. How many now?`,
    ), { check: `${a}+${b}-${c}` });
  }
  if (spec.tier === 2) {
    return counted(spec, b, t(
      `Peti rahasia! ${who.id} punya ${a} ${what.id}. Setelah peti dibuka jadi ${a + b}. Berapa isi peti?`,
      `A secret chest! ${who.en} had ${a} ${what.en}. After opening it there are ${a + b}. How many were inside?`,
    ), { check: `${a + b}-${a}`, board: { text: `${a} + ▢ = ${a + b}` } });
  }
  return Math.random() < 0.5
    ? counted(spec, a + b, t(`${who.id} memetik ${a} ${what.id}, lalu ${b} lagi. Semuanya berapa?`, `${who.en} picks ${a} ${what.en}, then ${b} more. How many altogether?`), { check: `${a}+${b}` })
    : counted(spec, a, t(`${who.id} punya ${a + b} ${what.id}, dibagikan ${b}. Sisa berapa?`, `${who.en} has ${a + b} ${what.en} and hands out ${b}. How many are left?`), { check: `${a + b}-${b}` });
}

const clockText = (minutes: number) => `${Math.floor(minutes / 60)}.${String(minutes % 60).padStart(2, '0')}`;

/** Grades 2 and 3: groups and sharing, then two steps, money, time and heads and legs. */
function upper(spec: LevelSpec): Task {
  const { who, what } = story();
  const [n, each] = [pick(3, 9), pick(3, 9)];
  if (spec.tier === 1) {
    return Math.random() < 0.5
      ? counted(spec, n * each, t(`${who.id} mengisi ${n} kotak, tiap kotak ${each} ${what.id}. Semuanya berapa?`, `${who.en} fills ${n} boxes with ${each} ${what.en} each. How many altogether?`), { check: `${n}*${each}` })
      : counted(spec, each, t(`${n * each} ${what.id} dibagi rata ke ${n} teman. Tiap teman dapat berapa?`, `${n * each} ${what.en} are shared equally among ${n} friends. How many does each get?`), { check: `${n * each}/${n}` });
  }
  if (spec.tier === 2) {
    const extra = pick(4, 15);
    return Math.random() < 0.5
      ? counted(spec, n * each + extra, t(`Ada ${n} keranjang berisi ${each} ${what.id}, dan ${extra} lagi di meja. Semuanya berapa?`, `There are ${n} baskets of ${each} ${what.en}, and ${extra} more on the table. How many in all?`), { check: `${n}*${each}+${extra}` })
      : counted(spec, n * each - extra > 0 ? n * each - extra : n * each - 1, t(
        `${who.id} membeli ${n} bungkus isi ${each} ${what.id}, lalu memakai ${n * each - extra > 0 ? extra : 1}. Sisa berapa?`,
        `${who.en} buys ${n} packs of ${each} ${what.en} and uses ${n * each - extra > 0 ? extra : 1}. How many are left?`,
      ), { check: `${n}*${each}-${n * each - extra > 0 ? extra : 1}` });
  }
  const kind = one(['change', 'time', 'legs'] as const);
  if (kind === 'change') {
    const [count, price] = [pick(2, 4), one([1500, 2000, 2500, 3000])];
    const paid = 20000;
    const change = paid - count * price;
    return written(spec, count, t(
      `Di toko bintang, ${count} balon harganya ${rupiah(price)} per buah. Kamu bayar ${rupiah(paid)}. Kembaliannya?`,
      `At the star shop you buy ${count} balloons at ${rupiah(price)} each and pay ${rupiah(paid)}. What is your change?`,
    ), rupiah(change), [change + 500, change - 500, change + 1000, change - 1000, count * price, paid - price].map(rupiah), { check: `${paid}-${count}*${price}` });
  }
  if (kind === 'time') {
    const [start, long] = [pick(7, 16) * 60 + one([15, 30, 45]), one([25, 35, 40, 50, 75])];
    const end = start + long;
    return written(spec, long % 20 || 20, t(
      `Roket berangkat pukul ${clockText(start)} dan terbang ${long} menit. Sampai pukul berapa?`,
      `The rocket leaves at ${clockText(start)} and flies for ${long} minutes. When does it land?`,
    ), clockText(end), [end - 10, end + 10, end + 60, end - 60, end + 5, start].map(clockText), { check: `${start}+${long}` });
  }
  const [chickens, goats] = [pick(2, 6), pick(2, 6)];
  return counted(spec, goats, t(
    `Di kandang ada ayam dan kambing: ${chickens + goats} kepala dan ${chickens * 2 + goats * 4} kaki. Berapa kambingnya?`,
    `A pen holds chickens and goats: ${chickens + goats} heads and ${chickens * 2 + goats * 4} legs. How many goats?`,
  ), { check: `(${chickens * 2 + goats * 4}-${chickens + goats}*2)/2` });
}

/** A story for the child's age. */
export const storyTask = (spec: LevelSpec, picture: Pic): Task =>
  spec.band === '4-5' ? tiny(spec, picture) : spec.band === '6-7' ? first(spec) : upper(spec);

/** How many of one shape hide among the others? */
function findShape(spec: LevelSpec, most: number): Task {
  const names: Record<Polygon, Text> = {
    triangle: t('segitiga', 'triangles'), square: t('persegi', 'squares'), circle: t('lingkaran', 'circles'),
    pentagon: t('segi lima', 'pentagons'), hexagon: t('segi enam', 'hexagons'),
  };
  const kinds = sample(spec.band === '4-5' ? (['triangle', 'square', 'circle'] as Polygon[]) : (Object.keys(names) as Polygon[]), 3);
  const wanted = pick(2, Math.ceil(most / 2));
  const others = Array.from({ length: pick(3, most - wanted) }, () => one(kinds.slice(1)));
  const all = shuffle([...Array<Polygon>(wanted).fill(kinds[0]), ...others]);
  return counted(spec, wanted, t(`Cari harta: ada berapa ${names[kinds[0]].id}?`, `Treasure hunt: how many ${names[kinds[0]].en}?`), { board: { image: scatter(all) } });
}

/** Which basket holds the most, or the fewest? */
function compare(spec: LevelSpec, picture: (count: number) => Pic): Task {
  const counts = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], Math.max(2, spec.choices));
  const most = Math.random() < 0.5;
  const answer = most ? Math.max(...counts) : Math.min(...counts);
  return {
    prompt: most ? t('Mana yang paling banyak?', 'Which has the most?') : t('Mana yang paling sedikit?', 'Which has the fewest?'),
    about: answer, answer: String(answer), check: `Math.${most ? 'max' : 'min'}(${counts.join(',')})`,
    choices: counts.map((n) => ({ id: String(n), name: t(String(n), String(n)), picture: picture(n) })),
  };
}

function corners(spec: LevelSpec): Task {
  const shapes = sample(['triangle', 'square', 'pentagon', 'hexagon'] as Polygon[], spec.deep ? 3 : 2);
  return counted(spec, shapes.reduce((s, k) => s + SIDES[k], 0), t('Berapa semua sudutnya?', 'How many corners altogether?'),
    { board: { image: scatter(shapes) }, check: shapes.map((k) => SIDES[k]).join('+') });
}

function tellTime(spec: LevelSpec, step: number): Task {
  const [hour, minute] = [pick(1, 12), pick(0, 60 / step - 1) * step];
  const at = (h: number, m: number) => `${((h + 11) % 12) + 1}.${String((m + 60) % 60).padStart(2, '0')}`;
  return written(spec, hour, t('Jam berapa di menara ini?', 'What time does the tower clock show?'), at(hour, minute),
    [at(hour + 1, minute), at(hour - 1, minute), at(hour, minute + step), at(hour, minute + 30), at(minute / 5 || 12, hour * 5)],
    { board: { image: clock(hour, minute) } });
}

/** A floor of joined tiles, filling rows from the left. */
function floor(): Cell[] {
  const rows = [pick(2, 5), pick(2, 5), ...(Math.random() < 0.5 ? [pick(1, 4)] : [])];
  return rows.flatMap((width, y) => Array.from({ length: width }, (_, x): Cell => [x, y]));
}

export function around(cells: readonly Cell[]): number {
  const has = new Set(cells.map(String));
  return cells.reduce((sum, [x, y]) => sum + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !has.has(String([x + dx, y + dy]))).length, 0);
}

function measure(spec: LevelSpec): Task {
  const cells = floor();
  const edge = spec.deep || Math.random() < 0.5;
  return counted(spec, edge ? around(cells) : cells.length, edge
    ? t('Semut berjalan mengelilingi lantai ini. Berapa sisi ubin yang dilewati?', 'An ant walks all around this floor. How many tile edges does it pass?')
    : t('Berapa ubin yang menutup lantai ini?', 'How many tiles cover this floor?'), { board: { image: tiles(cells) } });
}

function slices(spec: LevelSpec): Task {
  const parts = one(spec.deep ? [6, 8] : [2, 3, 4]);
  const iced = pick(1, parts - 1);
  const value = `${iced}/${parts}`;
  const wrong = [`${parts - iced}/${parts}`, `${iced}/${parts - iced}`, `${iced + 1}/${parts}`, `1/${parts}`, `${iced}/${parts + 1}`, `${parts}/${parts}`];
  return written(spec, iced, t('Berapa bagian kue yang diberi selai?', 'What part of the cake has jam?'), value, wrong, { board: { image: cake(parts, iced) } });
}

/** Count every square, of every size, in a small grid. */
function squares(spec: LevelSpec): Task {
  const [w, h] = spec.deep ? [pick(3, 4), 3] : [pick(2, 4), 2];
  let total = 0;
  for (let size = 1; size <= Math.min(w, h); size++) total += (w - size + 1) * (h - size + 1);
  const cells = Array.from({ length: w * h }, (_, i): Cell => [i % w, Math.floor(i / w)]);
  return counted(spec, total, t('Jebakan! Ada berapa persegi semuanya, besar dan kecil?', 'A trick! How many squares are there, big and small?'), { board: { image: tiles(cells) } });
}

/** How long is the pencil? Later it does not start at zero. */
function pencil(spec: LevelSpec): Task {
  const from = spec.band === '6-7' && spec.tier < 3 ? 0 : pick(1, 5);
  const length = pick(2, 12 - from);
  return counted(spec, length, t('Berapa sentimeter panjang pensil ini?', 'How many centimetres long is this pencil?'),
    { board: { image: ruler(from, from + length) }, check: `${from + length} - ${from}` });
}

const BARS: [string, string][] = [['merah', 'red'], ['biru', 'blue'], ['kuning', 'yellow'], ['hijau', 'green']];

/** Read a bar chart: one bar, then two compared, then all of them on a scale that skips. */
function chart(spec: LevelSpec): Task {
  const young = spec.band === '4-5';
  const scale = spec.band === '8-10' ? one(spec.deep ? [5, 10] : [2, 5]) : spec.band === '6-7' && spec.deep ? 2 : 1;
  const values = sample([1, 2, 3, 4, 5, 6, 7], young ? 3 : 4).map((n) => n * scale);
  const board = { board: { image: barChart(values, scale) } };
  const [a, b] = sample(values.map((_, i) => i), 2).sort((x, y) => values[y] - values[x]);
  if (young) {
    return counted(spec, values[a], t(`Batang ${BARS[a][0]} tingginya berapa?`, `How tall is the ${BARS[a][1]} bar?`), board);
  }
  if (spec.band === '6-7' || !spec.deep) {
    return counted(spec, values[a] - values[b],
      t(`Batang ${BARS[a][0]} lebih tinggi berapa daripada batang ${BARS[b][0]}?`, `How much taller is the ${BARS[a][1]} bar than the ${BARS[b][1]} bar?`),
      { ...board, check: `${values[a]} - ${values[b]}` });
  }
  return counted(spec, values.reduce((x, y) => x + y, 0), t('Berapa jumlah semua batang?', 'What do all the bars add up to?'),
    { ...board, check: values.join(' + ') });
}

/** Something to look at and work out, for the child's age. */
export function lookTask(spec: LevelSpec, cluster: (count: number) => Pic, counting: () => Task): Task {
  if (spec.band === '4-5') return spec.tier === 1 ? counting() : spec.tier === 2 ? compare(spec, cluster) : one([() => findShape(spec, 10), () => chart(spec)])();
  if (spec.band === '6-7') return spec.tier === 1 ? findShape(spec, 15) : spec.tier === 2 ? one([() => tellTime(spec, spec.level >= 5 ? 30 : 60), () => pencil(spec)])() : one([corners, pencil, chart])(spec);
  if (spec.tier === 1) return one([() => tellTime(spec, 5), () => pencil(spec), () => chart(spec)])();
  return (spec.tier === 2 ? one([measure, slices, chart]) : one([measure, slices, squares, chart]))(spec);
}
