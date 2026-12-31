/**
 * First science: what is alive, what floats, what a magnet pulls, the states
 * of matter, groups of animals and what the parts of the body do.
 */
import { t, type Text } from '../../core/i18n';
import type { Bin, Hunt, Mission } from '../../core/mission';
import type { Pair, Pic, Question } from '../../core/question';
import { sample, shuffle } from '../../core/random';
import { art } from '../art';
import type { LevelSpec } from '../levels';
import type { Game, World } from '../types';
import { SCIENCE_TRIVIA } from './trivia';

const files = import.meta.glob(
  '/node_modules/openmoji/color/svg/{1F408,1F333,1F337,1F426,1F41F,1F98B,1F344,1F438,1F41C,1FAA8,1F697,26BD,1FA91,1F4D6,1F511,2702,270F,1F944,26F5,1F388,1F343,1FAB6,1F9CA,1F34E,1FAB5,1FA99,1F529,2693,1F528,1F4CE,1F9F7,1F527,1FAA1,1F4C4,1F9E6,1F415,1F404,1F40B,1F987,1F42C,1F418,1F40E,1F985,1F989,1F99C,1F427,1F414,1F986,1F420,1F988,1F40D,1F40A,1F422,1F98E,1F41D,1F41E,1F441,1F442,1F443,1F445,270B,1F9B5,1F9B7,1FAC0,1FAC1,1F9E0,1F9B4,1F9F2,1F4A7}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;
const pic = (code: string): Pic => ({ src: files[`/node_modules/openmoji/color/svg/${code}.svg`], w: 360, h: 360 });

interface Thing { id: string; name: Text; picture?: Pic; /** Only for older children: it is not what it seems. */ tricky?: boolean }
const thing = (id: string, code: string | null, idName: string, en: string, tricky = false): Thing =>
  ({ id, name: t(idName, en), picture: code ? pic(code) : undefined, tricky });

interface Group { id: string; label: Text; /** As in "find all the ...". */ all: Text; /** As in "jump for ...". */ one: Text; things: Thing[] }
export interface Topic { id: string; name: Text; picture: Pic; fact: Text; ask: Text; groups: Group[] }

const rock = thing('rock', '1FAA8', 'batu', 'rock');
const key = thing('key', '1F511', 'kunci', 'key');
const scissors = thing('scissors', '2702', 'gunting', 'scissors');
const spoon = thing('spoon', '1F944', 'sendok', 'spoon');
const ball = thing('ball', '26BD', 'bola', 'ball');
const book = thing('book', '1F4D6', 'buku', 'book');
const pencil = thing('pencil', '270F', 'pensil', 'pencil');
const balloon = thing('balloon', '1F388', 'balon', 'balloon');
const leaf = thing('leaf', '1F343', 'daun', 'leaf');
const apple = thing('apple', '1F34E', 'apel', 'apple');
const wood = thing('wood', '1FAB5', 'kayu', 'wood');
const bolt = thing('bolt', '1F529', 'baut besi', 'iron bolt');
const cat = thing('cat', '1F408', 'kucing', 'cat');
const fish = thing('fish', '1F41F', 'ikan', 'fish');
const butterfly = thing('butterfly', '1F98B', 'kupu-kupu', 'butterfly');
const ant = thing('ant', '1F41C', 'semut', 'ant');
const bird = thing('bird', '1F426', 'burung', 'bird');

export const TOPICS: Record<string, Topic> = {
  living: {
    id: 'living', name: t('Hidup atau tidak', 'Living or not'), picture: pic('1F333'),
    ask: t('Mana yang hidup, mana yang benda mati?', 'Which are alive, and which are not?'),
    fact: t('Makhluk hidup tumbuh, bernapas, dan butuh makanan.', 'Living things grow, breathe and need food.'),
    groups: [
      { id: 'alive', label: t('Makhluk hidup', 'Living'), all: t('makhluk hidup', 'living things'), one: t('makhluk hidup', 'a living thing'),
        things: [cat, thing('tree', '1F333', 'pohon', 'tree'), thing('flower', '1F337', 'bunga', 'flower'), bird, fish, butterfly,
          thing('mushroom', '1F344', 'jamur', 'mushroom'), thing('frog', '1F438', 'katak', 'frog'), ant] },
      { id: 'notalive', label: t('Benda mati', 'Non-living'), all: t('benda mati', 'non-living things'), one: t('benda mati', 'a non-living thing'),
        things: [rock, thing('car', '1F697', 'mobil', 'car'), ball, thing('chair', '1FA91', 'kursi', 'chair'), book, key, scissors, pencil, spoon] },
    ],
  },
  float: {
    id: 'float', name: t('Terapung atau tenggelam', 'Float or sink'), picture: pic('26F5'),
    ask: t('Kalau masuk air: terapung atau tenggelam?', 'In water: does it float or sink?'),
    fact: t('Kayu dan es terapung di air; batu dan besi tenggelam.', 'Wood and ice float on water; stone and iron sink.'),
    groups: [
      { id: 'floats', label: t('Terapung', 'Floats'), all: t('yang terapung di air', 'things that float'), one: t('yang terapung di air', 'something that floats'),
        things: [thing('boat', '26F5', 'perahu', 'boat'), balloon, leaf, ball, thing('feather', '1FAB6', 'bulu', 'feather'),
          thing('ice', '1F9CA', 'es batu', 'ice cube'), apple, wood] },
      { id: 'sinks', label: t('Tenggelam', 'Sinks'), all: t('yang tenggelam di air', 'things that sink'), one: t('yang tenggelam di air', 'something that sinks'),
        things: [rock, key, thing('coin', '1FA99', 'koin', 'coin'), spoon, bolt, thing('anchor', '2693', 'jangkar', 'anchor'), scissors,
          thing('hammer', '1F528', 'palu', 'hammer')] },
    ],
  },
  magnet: {
    id: 'magnet', name: t('Magnet', 'Magnets'), picture: pic('1F9F2'),
    ask: t('Mana yang ditarik magnet?', 'Which does a magnet pull?'),
    fact: t('Magnet menarik benda dari besi dan baja.', 'A magnet pulls things made of iron and steel.'),
    groups: [
      { id: 'pulled', label: t('Ditarik magnet', 'Pulled'), all: t('yang ditarik magnet', 'things a magnet pulls'), one: t('yang ditarik magnet', 'something a magnet pulls'),
        things: [bolt, thing('clip', '1F4CE', 'klip kertas', 'paper clip'), scissors, thing('pin', '1F9F7', 'peniti', 'safety pin'),
          thing('wrench', '1F527', 'kunci pas', 'wrench'), thing('needle', '1FAA1', 'jarum', 'needle')] },
      { id: 'notpulled', label: t('Tidak ditarik', 'Not pulled'), all: t('yang tidak ditarik magnet', 'things a magnet does not pull'), one: t('yang tidak ditarik magnet', 'something a magnet does not pull'),
        things: [wood, book, ball, balloon, pencil, leaf, thing('paper', '1F4C4', 'kertas', 'paper'), thing('sock', '1F9E6', 'kaus kaki', 'sock'), apple] },
    ],
  },
  matter: {
    id: 'matter', name: t('Padat, cair, gas', 'Solid, liquid, gas'), picture: pic('1F4A7'),
    ask: t('Padat, cair, atau gas?', 'Solid, liquid or gas?'),
    fact: t('Air bisa menjadi es yang padat dan uap yang berupa gas.', 'Water can become solid ice, and steam, which is a gas.'),
    groups: [
      { id: 'solid', label: t('Padat', 'Solid'), all: t('benda padat', 'solids'), one: t('benda padat', 'a solid'),
        things: [['batu', 'rock'], ['es batu', 'ice'], ['buku', 'book'], ['kursi', 'chair'], ['kunci', 'key'], ['sendok', 'spoon']].map(([i, e]) => thing(`m-${e}`, null, i, e)) },
      { id: 'liquid', label: t('Cair', 'Liquid'), all: t('benda cair', 'liquids'), one: t('benda cair', 'a liquid'),
        things: [['air', 'water'], ['susu', 'milk'], ['jus', 'juice'], ['madu', 'honey'], ['minyak goreng', 'cooking oil'], ['teh', 'tea']].map(([i, e]) => thing(`m-${e}`, null, i, e)) },
      { id: 'gas', label: t('Gas', 'Gas'), all: t('gas', 'gases'), one: t('gas', 'a gas'),
        things: [['udara', 'air'], ['uap air', 'steam'], ['oksigen', 'oxygen'], ['helium', 'helium'], ['karbon dioksida', 'carbon dioxide']].map(([i, e]) => thing(`m-${e}`, null, i, e)) },
    ],
  },
  groups: {
    id: 'groups', name: t('Kelompok hewan', 'Animal groups'), picture: pic('1F985'),
    ask: t('Masukkan hewan ke kelompoknya!', 'Put each animal in its group!'),
    fact: t('Paus dan kelelawar adalah mamalia; penguin adalah burung.', 'Whales and bats are mammals; penguins are birds.'),
    groups: [
      { id: 'mammal', label: t('Mamalia', 'Mammals'), all: t('mamalia', 'mammals'), one: t('mamalia', 'a mammal'),
        things: [cat, thing('dog', '1F415', 'anjing', 'dog'), thing('cow', '1F404', 'sapi', 'cow'), thing('elephant', '1F418', 'gajah', 'elephant'),
          thing('horse', '1F40E', 'kuda', 'horse'), thing('whale', '1F40B', 'paus', 'whale', true), thing('bat', '1F987', 'kelelawar', 'bat', true),
          thing('dolphin', '1F42C', 'lumba-lumba', 'dolphin', true)] },
      { id: 'bird', label: t('Burung', 'Birds'), all: t('burung', 'birds'), one: t('burung', 'a bird'),
        things: [bird, thing('eagle', '1F985', 'elang', 'eagle'), thing('owl', '1F989', 'burung hantu', 'owl'), thing('parrot', '1F99C', 'nuri', 'parrot'),
          thing('chicken', '1F414', 'ayam', 'chicken'), thing('duck', '1F986', 'bebek', 'duck'), thing('penguin', '1F427', 'penguin', 'penguin', true)] },
      { id: 'insect', label: t('Serangga', 'Insects'), all: t('serangga', 'insects'), one: t('serangga', 'an insect'),
        things: [butterfly, ant, thing('bee', '1F41D', 'lebah', 'bee'), thing('ladybug', '1F41E', 'kumbang koksi', 'ladybird')] },
      { id: 'reptile', label: t('Reptil', 'Reptiles'), all: t('reptil', 'reptiles'), one: t('reptil', 'a reptile'),
        things: [thing('snake', '1F40D', 'ular', 'snake'), thing('crocodile', '1F40A', 'buaya', 'crocodile'), thing('turtle', '1F422', 'kura-kura', 'turtle'),
          thing('lizard', '1F98E', 'kadal', 'lizard')] },
      { id: 'fishes', label: t('Ikan', 'Fish'), all: t('ikan', 'fish'), one: t('ikan', 'a fish'),
        things: [fish, thing('tropical', '1F420', 'ikan hias', 'tropical fish'), thing('shark', '1F988', 'hiu', 'shark')] },
    ],
  },
};

/** What each part of the body is for. */
export const BODY: { id: string; picture: Pic; job: Text; tier: 1 | 2 | 3 }[] = ([
  ['eye', '1F441', 'melihat', 'seeing', 1], ['ear', '1F442', 'mendengar', 'hearing', 1], ['nose', '1F443', 'mencium bau', 'smelling', 1],
  ['tongue', '1F445', 'mengecap rasa', 'tasting', 1], ['hand', '270B', 'meraba', 'touching', 1], ['leg', '1F9B5', 'berjalan', 'walking', 1],
  ['tooth', '1F9B7', 'mengunyah', 'chewing', 2], ['brain', '1F9E0', 'berpikir', 'thinking', 2], ['heart', '1FAC0', 'memompa darah', 'pumping blood', 3],
  ['lungs', '1FAC1', 'bernapas', 'breathing', 3], ['bone', '1F9B4', 'menopang tubuh', 'holding the body up', 3],
] as [string, string, string, string, 1 | 2 | 3][]).map(([id, code, job, en, tier]) => ({ id, picture: pic(code), job: t(job, en), tier }));

const BY_AGE: Record<LevelSpec['band'], string[]> = {
  '4-5': ['living', 'float', 'groups'], '6-7': ['float', 'magnet', 'groups'], '8-10': ['magnet', 'matter', 'groups'],
};
const itemFor = (topic: Topic) => `sc-${topic.id}`;
const one = <T>(list: readonly T[]): T => sample(list, 1)[0];

/** The newest topic of the level, or now and then an earlier one. */
function topicFor(spec: LevelSpec): Topic {
  const open = BY_AGE[spec.band].slice(0, spec.tier);
  return TOPICS[Math.random() < 0.6 ? open[open.length - 1] : one(open)];
}

/** Whether a thing may be asked about at this age and level. */
const fair = (spec: LevelSpec) => (x: Thing) => !x.tricky || (spec.band !== '4-5' && spec.tier === 3);

/** Groups of a topic that have at least `least` fair things, as many as the board has room for. */
function groupsFor(topic: Topic, spec: LevelSpec, most: number, least = 1): Group[] {
  const full = topic.groups.filter((g) => g.things.filter(fair(spec)).length >= least);
  // The youngest sort animals into the two or three best-known groups.
  const known = topic.id === 'groups' && spec.band === '4-5' ? full.filter((g) => ['mammal', 'bird', 'insect'].includes(g.id)) : full;
  return sample(known, Math.max(2, Math.min(most, known.length)));
}

/** Things from several groups, none of which belongs to two of them. */
function dealt(groups: Group[], spec: LevelSpec, count: number): { thing: Thing; group: Group }[] {
  const once = (x: Thing) => groups.filter((g) => g.things.includes(x)).length === 1;
  const all = groups.flatMap((group) => group.things.filter(fair(spec)).filter(once).map((x) => ({ thing: x, group })));
  const first = groups.map((group) => one(all.filter((x) => x.group === group)));
  return shuffle([...first, ...sample(all.filter((x) => !first.includes(x)), Math.max(0, count - first.length))]);
}

function sorting(spec: LevelSpec): Mission[] {
  return Array.from({ length: spec.count }, (): Mission => {
    const topic = topicFor(spec);
    const groups = groupsFor(topic, spec, spec.bins);
    return {
      item: itemFor(topic), prompt: topic.ask,
      bins: groups.map((g): Bin => ({ id: g.id, label: g.label })),
      pieces: dealt(groups, spec, spec.choices).map(({ thing: x, group }) => ({
        id: x.id, home: group.id, picture: x.picture, text: x.picture ? undefined : x.name.id,
      })),
      praise: topic.fact, reveal: topic.ask,
    };
  });
}

function hunts(spec: LevelSpec): Hunt[] {
  return Array.from({ length: spec.rounds }, (): Hunt => {
    for (;;) {
      const topic = topicFor(spec);
      const groups = groupsFor(topic, spec, topic.groups.length, 1);
      const target = one(groups);
      const all = dealt(groups, spec, 99);
      const wanted = sample(all.filter((x) => x.group === target), spec.finds);
      const rest = sample(all.filter((x) => x.group !== target), spec.choices - spec.finds);
      if (wanted.length < spec.finds || rest.length < Math.min(3, spec.choices - spec.finds)) continue;
      return {
        item: itemFor(topic),
        prompt: t(`Cari semua ${target.all.id}!`, `Find all the ${target.all.en}!`),
        praise: topic.fact, reveal: t(`Bukan. Cari ${target.all.id}.`, `Not that one. Look for ${target.all.en}.`),
        things: shuffle([...wanted, ...rest]).map(({ thing: x, group }) => ({ id: x.id, name: x.name, picture: x.picture, wanted: group === target })),
      };
    }
  });
}

function running(spec: LevelSpec): Question[] {
  return Array.from({ length: spec.count }, (): Question => {
    for (;;) {
      const topic = topicFor(spec);
      const groups = groupsFor(topic, spec, topic.groups.length);
      const target = one(groups);
      const all = dealt(groups, spec, 99);
      const right = all.find((x) => x.group === target);
      const others = sample(all.filter((x) => x.group !== target), spec.choices - 1);
      if (!right || others.length < spec.choices - 1) continue;
      return {
        item: itemFor(topic), answer: right.thing.id,
        prompt: t(`Lompat ke ${target.one.id}!`, `Jump for ${target.one.en}!`),
        choices: shuffle([right, ...others]).map(({ thing: x }) => ({ id: x.id, name: x.name, picture: x.picture })),
        praise: t(`Benar, ${right.thing.name.id}!`, `Right, the ${right.thing.name.en}!`),
        reveal: t(`Jawabannya ${right.thing.name.id}.`, `It was the ${right.thing.name.en}.`),
      };
    }
  });
}

/** Each part of the body joined to what it does. */
function body(spec: LevelSpec): Pair[] {
  const pool = BODY.filter((b) => b.tier <= spec.tier);
  return sample(pool, spec.count).map((b) => ({ id: 'sc-body', key: b.id, name: b.job, picture: b.picture }));
}

const GAMES: Game[] = [
  {
    id: 'science-sort', mechanic: 'drag', missions: sorting, from: '4-5', color: '#a8dc8f',
    title: t('Lab Pilah', 'Sorting Lab'), blurb: t('Seret ke kelompoknya', 'Drag each to its group'),
    art: art('<g fill="#fff"><rect x="8" y="46" width="48" height="36" rx="8"/><rect x="64" y="46" width="48" height="36" rx="8"/></g><path fill="#8fd3f4" d="M52 8h16v14l10 18H42l10-18z"/><path d="M48 8h24" fill="none"/>'),
  },
  {
    id: 'science-explore', mechanic: 'explore', hunts, from: '4-5', color: '#d7efb9',
    title: t('Jelajah Kebun', 'Garden Search'), blurb: t('Buka semak, cari yang cocok', 'Open the bushes and find them'),
    art: art('<g fill="#5fb760"><circle cx="30" cy="56" r="20"/><circle cx="60" cy="46" r="24"/><circle cx="90" cy="56" r="20"/></g><circle cx="60" cy="48" r="13" fill="#fff"/><path d="m70 58 12 12" fill="none"/>'),
  },
  {
    id: 'science-run', mechanic: 'run', questions: running, from: '4-5', color: '#c5e8b7',
    title: t('Lari Sains', 'Science Run'), blurb: t('Lompat ke jawabannya', 'Jump for the answer'),
    art: art('<path fill="#a8dc8f" d="M0 74h120v16H0z"/><circle cx="34" cy="56" r="16" fill="#ffc93c"/><circle cx="84" cy="24" r="17" fill="#fff"/><path d="M52 44q10-14 18-14M6 74h108" fill="none"/>'),
  },
  {
    id: 'science-body', mechanic: 'join', pairs: body, covers: (item) => item === 'sc-body', from: '6-7', color: '#f7b7c3',
    title: t('Tubuhku', 'My Body'), blurb: t('Tarik garis ke gunanya', 'Draw a line to what it does'),
    art: art('<circle cx="60" cy="22" r="14" fill="#ffc93c"/><path fill="#fff" d="M40 40h40v28H40z"/><path d="M40 46 22 58m58-12 18 12M50 68v16m20-16v16" fill="none"/>'),
  },
];

export const SCIENCE_WORLD: World = {
  id: 'science', title: t('Dunia Sains', 'Science World'), color: '#bfe8c9',
  story: [
    t("Profesor Bomi kehilangan catatan percobaannya. Bantu dia mencarinya!", "Professor Bomi has lost the notes from the lab. Help find them!"),
    t("Satu halaman ketemu! Laboratorium mulai rapi lagi.", "One page found! The lab is getting tidy again."),
    t("Tinggal sedikit lagi. Percobaan besar sudah menunggu.", "Not far now. The big experiment is waiting."),
    t("Semua catatan kembali. Kamu ilmuwan sejati!", "Every note is back. You are a real scientist!"),
  ],
  art: art('<path fill="#fff" d="M48 10h24v24l22 40q4 8-6 8H32q-10 0-6-8l22-40z"/><path fill="#8fd3f4" d="M38 58h44l12 16q4 8-6 8H32q-10 0-6-8z"/><path d="M44 10h32" fill="none"/><circle cx="56" cy="68" r="4" fill="#fff"/>'),
  games: GAMES,
  groups: { 1: t('Percobaan', 'Experiments') },
  items: [
    ...Object.values(TOPICS).map((topic) => ({
      id: itemFor(topic), group: '1', name: topic.name, picture: topic.picture, about: topic.ask, fact: topic.fact, trivia: SCIENCE_TRIVIA[topic.id],
    })),
    {
      id: 'sc-body', group: '1', name: t('Tubuhku', 'My body'), picture: pic('1F9E0'),
      about: t('Setiap bagian tubuh punya tugasnya.', 'Every part of the body has a job.'),
      fact: t('Jantung memompa darah, paru-paru untuk bernapas.', 'The heart pumps blood, and the lungs are for breathing.'),
      trivia: SCIENCE_TRIVIA.body,
    },
  ],
};
