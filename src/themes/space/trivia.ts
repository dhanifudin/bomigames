import { t, type Text } from '../../core/i18n';

/** Two more things worth knowing about each body, shown in the stamp gallery. Facts follow NASA's pages at science.nasa.gov/solar-system. */
export const SPACE_TRIVIA: Record<string, Text[]> = {
  sun: [
    t("Cahaya Matahari butuh sekitar 8 menit untuk sampai ke Bumi.", "Sunlight takes about 8 minutes to reach Earth."),
    t("Matahari adalah bintang yang paling dekat dengan Bumi.", "The Sun is the star nearest to Earth."),
  ],
  mercury: [
    t("Merkurius adalah planet terkecil di tata surya.", "Mercury is the smallest planet in the solar system."),
    t("Merkurius tidak punya bulan.", "Mercury has no moons."),
  ],
  venus: [
    t("Venus adalah planet terpanas di tata surya.", "Venus is the hottest planet in the solar system."),
    t("Venus tampak sangat terang di langit dan sering disebut bintang kejora.", "Venus shines very brightly in the sky and is often called the morning star."),
  ],
  earth: [
    t("Bumi adalah satu-satunya tempat yang kita tahu ada kehidupan.", "Earth is the only place we know of that has life."),
    t("Bumi berputar sekali dalam sehari.", "Earth spins round once a day."),
  ],
  mars: [
    t("Mars punya dua bulan kecil.", "Mars has two small moons."),
    t("Mars tampak merah karena besi berkarat di tanahnya.", "Mars looks red because of rusty iron in its soil."),
  ],
  jupiter: [
    t("Bintik Merah Besar di Yupiter adalah badai raksasa.", "Jupiter's Great Red Spot is a giant storm."),
    t("Yupiter punya puluhan bulan.", "Jupiter has dozens of moons."),
  ],
  saturn: [
    t("Cincin Saturnus terbuat dari bongkahan es dan batu.", "Saturn's rings are made of chunks of ice and rock."),
    t("Titan, bulan terbesar Saturnus, lebih besar daripada planet Merkurius.", "Titan, Saturn's biggest moon, is bigger than the planet Mercury."),
  ],
  uranus: [
    t("Uranus berputar miring, seperti bola yang menggelinding.", "Uranus spins on its side, like a rolling ball."),
    t("Uranus punya cincin yang redup.", "Uranus has faint rings."),
  ],
  neptune: [
    t("Angin di Neptunus sangat kencang, lebih kencang daripada suara.", "Winds on Neptune blow faster than the speed of sound."),
    t("Neptunus tidak terlihat tanpa teleskop.", "Neptune cannot be seen without a telescope."),
  ],
  moon: [
    t("Manusia pertama kali berjalan di Bulan pada tahun 1969.", "People first walked on the Moon in 1969."),
    t("Dari Bumi kita selalu melihat sisi Bulan yang sama.", "From Earth we always see the same side of the Moon."),
  ],
};
