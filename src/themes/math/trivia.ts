import { t, type Text } from '../../core/i18n';

/** Where each number from 1 to 20 turns up in the world. */
const AROUND: Text[] = [
  t('Kita punya satu hidung dan satu mulut.', 'We have one nose and one mouth.'),
  t('Kita punya dua mata dan dua telinga.', 'We have two eyes and two ears.'),
  t('Segitiga punya 3 sisi.', 'A triangle has 3 sides.'),
  t('Persegi punya 4 sisi yang sama panjang.', 'A square has 4 sides of the same length.'),
  t('Satu tangan punya 5 jari.', 'One hand has 5 fingers.'),
  t('Serangga punya 6 kaki.', 'Insects have 6 legs.'),
  t('Seminggu ada 7 hari.', 'A week has 7 days.'),
  t('Laba-laba punya 8 kaki.', 'A spider has 8 legs.'),
  t('9 adalah bilangan satu angka yang terbesar.', '9 is the biggest number written with one digit.'),
  t('Kedua tangan kita punya 10 jari.', 'Our two hands have 10 fingers.'),
  t('Satu tim sepak bola punya 11 pemain.', 'A football team has 11 players.'),
  t('Setahun ada 12 bulan.', 'A year has 12 months.'),
  t('13 adalah satu puluhan dan 3 satuan.', '13 is one ten and 3 ones.'),
  t('Dua minggu ada 14 hari.', 'Two weeks have 14 days.'),
  t('Seperempat jam ada 15 menit.', 'A quarter of an hour has 15 minutes.'),
  t('16 adalah 4 kali 4.', '16 is 4 times 4.'),
  t('Indonesia merdeka pada tanggal 17 Agustus.', 'Indonesia became independent on the 17th of August.'),
  t('18 adalah 2 kali 9.', '18 is 2 times 9.'),
  t('19 adalah satu kurang dari 20.', '19 is one less than 20.'),
  t('Jari tangan dan jari kaki kita semuanya 20.', 'Our fingers and toes make 20 in all.'),
];

/** More to know about a number: how it splits in two, and where it turns up. */
export function numberTrivia(n: number): Text[] {
  const half = Math.floor(n / 2);
  const split = n === 1 ? t('1 adalah bilangan pertama saat kita berhitung.', '1 is the first number when we count.')
    : n % 2 ? t(`${n} adalah ${half} ditambah ${half + 1}.`, `${n} is ${half} plus ${half + 1}.`)
      : t(`${n} adalah ${half} ditambah ${half}: dua kali ${half}.`, `${n} is ${half} plus ${half}: double ${half}.`);
  return [split, AROUND[n - 1]];
}
