/** The Sun, the planets and the Moon. Facts follow NASA's pages at science.nasa.gov/solar-system. */
import { t, type Text } from '../../core/i18n';
import type { Pic } from '../../core/question';

const files = import.meta.glob('./art/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const pic = (id: string): Pic => ({ src: files[`./art/${id}.svg`], w: 360, h: 360 });

export interface Body {
  id: string;
  /** Place from the Sun, for planets. */
  order?: number;
  group: 'rocky' | 'giant' | 'other';
  /** 1 the most familiar, 3 the least. */
  tier: 1 | 2 | 3;
  name: Text;
  picture: Pic;
  /** Finishes "Which one ...?" */
  riddle: Text;
  /** Guessing hints: what sort it is, something about it, and one only it fits. */
  hints: [Text, Text, Text];
  fact: Text;
}

const rocky = t('Aku planet batuan', 'I am a rocky planet');
const gas = t('Aku planet raksasa dari gas', 'I am a giant planet made of gas');
const ice = t('Aku planet raksasa es', 'I am an ice giant');

function body(
  id: string, group: Body['group'], tier: Body['tier'], name: [string, string], riddle: Text, hints: Body['hints'], fact: Text, order?: number,
): Body {
  return { id, group, tier, name: t(...name), picture: pic(id), riddle, hints, fact, order };
}

export const BODIES: Body[] = [
  body('sun', 'other', 1, ['Matahari', 'Sun'], t('Mana yang merupakan bintang?', 'Which one is a star?'),
    [t('Aku bukan planet', 'I am not a planet'), t('Semua planet mengelilingiku', 'All the planets go around me'), t('Aku bintang yang memberi terang siang hari', 'I am the star that lights up the day')],
    t('Matahari adalah bintang. Lebarnya kira-kira 100 kali Bumi.', 'The Sun is a star, about 100 times wider than Earth.')),
  body('mercury', 'rocky', 2, ['Merkurius', 'Mercury'], t('Mana planet yang paling kecil?', 'Which is the smallest planet?'),
    [rocky, t('Aku tidak punya bulan', 'I have no moons'), t('Aku paling kecil dan paling dekat Matahari', 'I am the smallest and the closest to the Sun')],
    t('Merkurius mengelilingi Matahari hanya dalam 88 hari.', 'Mercury goes around the Sun in just 88 days.'), 1),
  body('venus', 'rocky', 2, ['Venus', 'Venus'], t('Mana planet yang paling panas?', 'Which is the hottest planet?'),
    [rocky, t('Awanku sangat tebal', 'My clouds are very thick'), t('Aku planet paling panas', 'I am the hottest planet')],
    t('Venus berputar terbalik dibanding Bumi.', 'Venus spins backwards compared to Earth.'), 2),
  body('earth', 'rocky', 1, ['Bumi', 'Earth'], t('Di planet mana kita tinggal?', 'Which planet do we live on?'),
    [rocky, t('Aku punya satu bulan', 'I have one moon'), t('Kamu tinggal di sini', 'You live here')],
    t('Sebagian besar permukaan Bumi tertutup lautan.', 'Ocean covers most of Earth.'), 3),
  body('mars', 'rocky', 1, ['Mars', 'Mars'], t('Mana yang disebut planet merah?', 'Which is called the red planet?'),
    [rocky, t('Aku punya dua bulan kecil', 'I have two small moons'), t('Aku merah karena karat', 'I am red because of rust')],
    t('Gunung api terbesar di tata surya ada di Mars.', 'The largest volcano in the solar system is on Mars.'), 4),
  body('jupiter', 'giant', 1, ['Yupiter', 'Jupiter'], t('Mana planet yang paling besar?', 'Which is the biggest planet?'),
    [gas, t('Tubuhku bergaris-garis', 'I have stripes'), t('Aku planet paling besar', 'I am the biggest planet')],
    t('Satu hari di Yupiter hanya sekitar 10 jam.', 'A day on Jupiter is only about 10 hours.'), 5),
  body('saturn', 'giant', 1, ['Saturnus', 'Saturn'], t('Mana yang cincinnya paling indah?', 'Which one has the grandest rings?'),
    [gas, t('Bulanku banyak sekali', 'I have a great many moons'), t('Cincinku lebar dan terang', 'My rings are wide and bright')],
    t('Saturnus begitu ringan sehingga bisa mengapung di air.', 'Saturn is so light for its size that it could float in water.'), 6),
  body('uranus', 'giant', 3, ['Uranus', 'Uranus'], t('Mana planet yang berputar miring?', 'Which planet spins on its side?'),
    [ice, t('Warnaku biru kehijauan', 'I am blue-green'), t('Aku berputar miring, seperti menggelinding', 'I spin on my side, as if rolling')],
    t('Uranus berwarna biru kehijauan karena gas metana.', 'Methane gas makes Uranus blue-green.'), 7),
  body('neptune', 'giant', 3, ['Neptunus', 'Neptune'], t('Mana planet yang paling jauh?', 'Which is the farthest planet?'),
    [ice, t('Anginku sangat kencang', 'My winds are very strong'), t('Aku planet paling jauh dari Matahari', 'I am the farthest planet from the Sun')],
    t('Satu tahun di Neptunus sama dengan 165 tahun di Bumi.', 'One year on Neptune is 165 Earth years.'), 8),
  body('moon', 'other', 1, ['Bulan', 'Moon'], t('Mana yang mengelilingi Bumi?', 'Which one goes around Earth?'),
    [t('Aku bukan planet', 'I am not a planet'), t('Di permukaanku kamu terasa ringan', 'You would feel light on me'), t('Aku mengelilingi Bumi', 'I go around Earth')],
    t('Di Bulan, beratmu terasa hanya seperenam.', 'On the Moon you would weigh only one sixth as much.')),
];

/** The planets, nearest the Sun first. */
export const PLANETS = BODIES.filter((b) => b.order).sort((a, b) => a.order! - b.order!);
