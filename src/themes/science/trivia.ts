import { t, type Text } from '../../core/i18n';

/** Two more things worth knowing about each topic, shown in the stamp gallery. */
export const SCIENCE_TRIVIA: Record<string, Text[]> = {
  living: [
    t("Tumbuhan juga makhluk hidup, walau tidak berpindah tempat.", "Plants are living things too, though they stay in one place."),
    t("Jamur bukan tumbuhan dan bukan hewan.", "A mushroom is neither a plant nor an animal."),
  ],
  float: [
    t("Kapal baja bisa terapung karena bagian dalamnya berongga.", "A steel ship floats because it is hollow inside."),
    t("Benda lebih mudah terapung di air asin.", "Things float more easily in salty water."),
  ],
  magnet: [
    t("Magnet punya dua kutub: utara dan selatan.", "A magnet has two poles: north and south."),
    t("Jarum kompas adalah magnet kecil.", "The needle of a compass is a small magnet."),
  ],
  matter: [
    t("Es mencair menjadi air saat dihangatkan.", "Ice melts into water when it is warmed."),
    t("Udara yang kita hirup adalah gas.", "The air we breathe is a gas."),
  ],
  groups: [
    t("Mamalia menyusui anaknya.", "Mammals feed their babies with milk."),
    t("Serangga punya enam kaki.", "Insects have six legs."),
  ],
  body: [
    t("Tubuh orang dewasa punya 206 tulang.", "A grown-up's body has 206 bones."),
    t("Otak mengatur seluruh tubuh.", "The brain is in charge of the whole body."),
  ],
};
