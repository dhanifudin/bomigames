import { t, type Text } from '../core/i18n';

export type Continent = 'asia' | 'europe' | 'africa' | 'northAmerica' | 'southAmerica' | 'oceania';

export const CONTINENTS: Record<Continent, Text> = {
  asia: t('Asia', 'Asia'), europe: t('Eropa', 'Europe'), africa: t('Afrika', 'Africa'),
  northAmerica: t('Amerika Utara', 'North America'), southAmerica: t('Amerika Selatan', 'South America'),
  oceania: t('Oseania', 'Oceania'),
};

export interface Country {
  code: string;
  /** ISO 3166-1 numeric, used to find the shape on the map. */
  numeric: string;
  continent: Continent;
  /** 1 the most familiar, 3 the least. */
  tier: 1 | 2 | 3;
  name: Text;
  capital: Text;
  fact: Text;
}

export const COUNTRIES: Country[] = [
  { code: 'id', numeric: '360', continent: 'asia', tier: 1, name: t("Indonesia", "Indonesia"), capital: t("Jakarta", "Jakarta"),
    fact: t("Komodo liar hanya hidup di pulau-pulau Indonesia.", "Komodo dragons live wild only on Indonesian islands.") },
  { code: 'my', numeric: '458', continent: 'asia', tier: 1, name: t("Malaysia", "Malaysia"), capital: t("Kuala Lumpur", "Kuala Lumpur"),
    fact: t("Menara Kembar Kuala Lumpur dihubungkan oleh jembatan.", "Kuala Lumpur's Twin Towers are joined by a skybridge.") },
  { code: 'th', numeric: '764', continent: 'asia', tier: 2, name: t("Thailand", "Thailand"), capital: t("Bangkok", "Bangkok"),
    fact: t("Gajah adalah hewan nasional Thailand.", "The elephant is Thailand's national animal.") },
  { code: 'jp', numeric: '392', continent: 'asia', tier: 1, name: t("Jepang", "Japan"), capital: t("Tokyo", "Tokyo"),
    fact: t("Kereta peluru pertama Jepang mulai berjalan tahun 1964.", "Japan's first bullet trains started running in 1964.") },
  { code: 'cn', numeric: '156', continent: 'asia', tier: 1, name: t("Tiongkok", "China"), capital: t("Beijing", "Beijing"),
    fact: t("Panda raksasa liar hidup di Tiongkok dan suka bambu.", "Wild giant pandas live in China and love bamboo.") },
  { code: 'kr', numeric: '410', continent: 'asia', tier: 2, name: t("Korea Selatan", "South Korea"), capital: t("Seoul", "Seoul"),
    fact: t("Raja Sejong ikut menciptakan huruf Korea, Hangeul.", "King Sejong helped create Korea's alphabet, Hangeul.") },
  { code: 'in', numeric: '356', continent: 'asia', tier: 1, name: t("India", "India"), capital: t("New Delhi", "New Delhi"),
    fact: t("Merak yang berwarna-warni adalah burung nasional India.", "The colorful peacock is India's national bird.") },
  { code: 'sa', numeric: '682', continent: 'asia', tier: 1, name: t("Arab Saudi", "Saudi Arabia"), capital: t("Riyadh", "Riyadh"),
    fact: t("Pohon palem ada di lambang negara Arab Saudi.", "A palm tree appears on Saudi Arabia's national emblem.") },
  { code: 'tr', numeric: '792', continent: 'asia', tier: 3, name: t("Turki", "Turkey"), capital: t("Ankara", "Ankara"),
    fact: t("Kota Istanbul berada di Eropa dan juga Asia.", "The city of Istanbul sits in both Europe and Asia.") },
  { code: 'au', numeric: '036', continent: 'oceania', tier: 1, name: t("Australia", "Australia"), capital: t("Canberra", "Canberra"),
    fact: t("Bayi kanguru dibesarkan di kantong induknya.", "Baby kangaroos grow up in their mother's pouch.") },
  { code: 'nz', numeric: '554', continent: 'oceania', tier: 3, name: t("Selandia Baru", "New Zealand"), capital: t("Wellington", "Wellington"),
    fact: t("Kiwi adalah burung yang tidak bisa terbang.", "The kiwi is a bird that cannot fly.") },
  { code: 'fr', numeric: '250', continent: 'europe', tier: 2, name: t("Prancis", "France"), capital: t("Paris", "Paris"),
    fact: t("Menara Eiffel selesai dibangun pada tahun 1889.", "The Eiffel Tower was finished in 1889.") },
  { code: 'de', numeric: '276', continent: 'europe', tier: 3, name: t("Jerman", "Germany"), capital: t("Berlin", "Berlin"),
    fact: t("Permen beruang Haribo yang terkenal berasal dari Jerman.", "The famous Haribo gummy bears began in Germany.") },
  { code: 'it', numeric: '380', continent: 'europe', tier: 2, name: t("Italia", "Italy"), capital: t("Roma", "Rome"),
    fact: t("Menara Pisa yang terkenal berdiri miring.", "The famous Tower of Pisa leans to one side.") },
  { code: 'gb', numeric: '826', continent: 'europe', tier: 2, name: t("Inggris Raya", "United Kingdom"), capital: t("London", "London"),
    fact: t("Big Ben awalnya nama lonceng raksasa, bukan menaranya.", "Big Ben first meant a giant bell, not the tower.") },
  { code: 'nl', numeric: '528', continent: 'europe', tier: 3, name: t("Belanda", "Netherlands"), capital: t("Amsterdam", "Amsterdam"),
    fact: t("Kincir angin Belanda membantu memompa air dari daratan.", "Dutch windmills helped pump water off the land.") },
  { code: 'eg', numeric: '818', continent: 'africa', tier: 2, name: t("Mesir", "Egypt"), capital: t("Kairo", "Cairo"),
    fact: t("Piramida Giza adalah makam raja-raja zaman dahulu.", "The pyramids of Giza were tombs for ancient kings.") },
  { code: 'za', numeric: '710', continent: 'africa', tier: 3, name: t("Afrika Selatan", "South Africa"), capital: t("Pretoria", "Pretoria"),
    fact: t("Penguin hidup di beberapa pantai di Afrika Selatan.", "Penguins live on some beaches in South Africa.") },
  { code: 'ng', numeric: '566', continent: 'africa', tier: 3, name: t("Nigeria", "Nigeria"), capital: t("Abuja", "Abuja"),
    fact: t("Industri film Nigeria yang ramai disebut Nollywood.", "Nigeria's busy movie industry is called Nollywood.") },
  { code: 'us', numeric: '840', continent: 'northAmerica', tier: 1, name: t("Amerika Serikat", "United States"), capital: t("Washington, D.C.", "Washington, D.C."),
    fact: t("Patung Liberty adalah hadiah dari Prancis.", "The Statue of Liberty was a gift from France.") },
  { code: 'ca', numeric: '124', continent: 'northAmerica', tier: 2, name: t("Kanada", "Canada"), capital: t("Ottawa", "Ottawa"),
    fact: t("Bendera Kanada bergambar daun mapel merah.", "Canada's flag has a red maple leaf.") },
  { code: 'mx', numeric: '484', continent: 'northAmerica', tier: 3, name: t("Meksiko", "Mexico"), capital: t("Kota Meksiko", "Mexico City"),
    fact: t("Orang Meksiko kuno menikmati minuman dari kakao.", "Ancient people in Mexico enjoyed drinks made from cacao.") },
  { code: 'br', numeric: '076', continent: 'southAmerica', tier: 2, name: t("Brasil", "Brazil"), capital: t("Brasília", "Brasília"),
    fact: t("Sebagian besar hutan hujan Amazon ada di Brasil.", "Most of the Amazon rainforest is in Brazil.") },
  { code: 'ar', numeric: '032', continent: 'southAmerica', tier: 3, name: t("Argentina", "Argentina"), capital: t("Buenos Aires", "Buenos Aires"),
    fact: t("Tari tango berasal dari Argentina dan Uruguay.", "The tango dance comes from Argentina and Uruguay.") },
  { code: 'sg', numeric: '702', continent: 'asia', tier: 1, name: t("Singapura", "Singapore"), capital: t("Singapura", "Singapore"),
    fact: t("Singapura adalah negara sekaligus kota di sebuah pulau.", "Singapore is a country and a city on one island.") },
  { code: 'ph', numeric: '608', continent: 'asia', tier: 1, name: t("Filipina", "Philippines"), capital: t("Manila", "Manila"),
    fact: t("Filipina terdiri dari lebih dari 7.000 pulau.", "The Philippines has more than 7,000 islands.") },
  { code: 'vn', numeric: '704', continent: 'asia', tier: 1, name: t("Vietnam", "Vietnam"), capital: t("Hanoi", "Hanoi"),
    fact: t("Topi caping berbentuk kerucut terkenal di Vietnam.", "Cone-shaped leaf hats are famous in Vietnam.") },
  { code: 'bn', numeric: '096', continent: 'asia', tier: 1, name: t("Brunei", "Brunei"), capital: t("Bandar Seri Begawan", "Bandar Seri Begawan"),
    fact: t("Brunei berada di Pulau Kalimantan.", "Brunei lies on the island of Borneo.") },
  { code: 'pk', numeric: '586', continent: 'asia', tier: 2, name: t("Pakistan", "Pakistan"), capital: t("Islamabad", "Islamabad"),
    fact: t("K2, gunung tertinggi kedua di dunia, ada di Pakistan.", "K2, the second highest mountain on Earth, is in Pakistan.") },
  { code: 'ae', numeric: '784', continent: 'asia', tier: 2, name: t("Uni Emirat Arab", "United Arab Emirates"), capital: t("Abu Dhabi", "Abu Dhabi"),
    fact: t("Burj Khalifa di Dubai adalah gedung tertinggi di dunia.", "The Burj Khalifa in Dubai is the tallest building in the world.") },
  { code: 'qa', numeric: '634', continent: 'asia', tier: 1, name: t("Qatar", "Qatar"), capital: t("Doha", "Doha"),
    fact: t("Qatar menjadi tuan rumah Piala Dunia sepak bola tahun 2022.", "Qatar hosted the football World Cup in 2022.") },
  { code: 'es', numeric: '724', continent: 'europe', tier: 1, name: t("Spanyol", "Spain"), capital: t("Madrid", "Madrid"),
    fact: t("Flamenco adalah tarian terkenal dari Spanyol.", "Flamenco is a famous dance from Spain.") },
  { code: 'pt', numeric: '620', continent: 'europe', tier: 2, name: t("Portugal", "Portugal"), capital: t("Lisbon", "Lisbon"),
    fact: t("Pelaut Portugis dulu berlayar sampai ke Indonesia.", "Portuguese sailors once sailed all the way to Indonesia.") },
  { code: 'ch', numeric: '756', continent: 'europe', tier: 2, name: t("Swiss", "Switzerland"), capital: t("Bern", "Bern"),
    fact: t("Bendera Swiss berbentuk persegi.", "The flag of Switzerland is a square.") },
  { code: 'se', numeric: '752', continent: 'europe', tier: 2, name: t("Swedia", "Sweden"), capital: t("Stockholm", "Stockholm"),
    fact: t("Di Swedia utara, matahari tidak terbenam saat musim panas.", "In northern Sweden the sun does not set in summer.") },
  { code: 'gr', numeric: '300', continent: 'europe', tier: 2, name: t("Yunani", "Greece"), capital: t("Athena", "Athens"),
    fact: t("Olimpiade kuno pertama diadakan di Yunani.", "The first ancient Olympic Games were held in Greece.") },
  { code: 'ru', numeric: '643', continent: 'asia', tier: 1, name: t("Rusia", "Russia"), capital: t("Moskow", "Moscow"),
    fact: t("Rusia adalah negara terluas di dunia.", "Russia is the largest country in the world.") },
  { code: 'ma', numeric: '504', continent: 'africa', tier: 2, name: t("Maroko", "Morocco"), capital: t("Rabat", "Rabat"),
    fact: t("Maroko ada di ujung barat laut Afrika.", "Morocco is at the north-west tip of Africa.") },
  { code: 'ke', numeric: '404', continent: 'africa', tier: 3, name: t("Kenya", "Kenya"), capital: t("Nairobi", "Nairobi"),
    fact: t("Banyak pelari jarak jauh terbaik dunia berasal dari Kenya.", "Many of the world's best long-distance runners come from Kenya.") },
  { code: 'gh', numeric: '288', continent: 'africa', tier: 3, name: t("Ghana", "Ghana"), capital: t("Accra", "Accra"),
    fact: t("Ghana adalah salah satu penghasil kakao terbesar di dunia.", "Ghana is one of the world's biggest growers of cocoa.") },
  { code: 'dz', numeric: '012', continent: 'africa', tier: 3, name: t("Aljazair", "Algeria"), capital: t("Aljir", "Algiers"),
    fact: t("Aljazair adalah negara terluas di Afrika.", "Algeria is the largest country in Africa.") },
  { code: 'cu', numeric: '192', continent: 'northAmerica', tier: 3, name: t("Kuba", "Cuba"), capital: t("Havana", "Havana"),
    fact: t("Kuba adalah pulau terbesar di Laut Karibia.", "Cuba is the largest island in the Caribbean Sea.") },
  { code: 'jm', numeric: '388', continent: 'northAmerica', tier: 3, name: t("Jamaika", "Jamaica"), capital: t("Kingston", "Kingston"),
    fact: t("Musik reggae berasal dari Jamaika.", "Reggae music comes from Jamaica.") },
  { code: 'pe', numeric: '604', continent: 'southAmerica', tier: 3, name: t("Peru", "Peru"), capital: t("Lima", "Lima"),
    fact: t("Machu Picchu adalah kota kuno di pegunungan Peru.", "Machu Picchu is an ancient city in the mountains of Peru.") },
  { code: 'cl', numeric: '152', continent: 'southAmerica', tier: 3, name: t("Cile", "Chile"), capital: t("Santiago", "Santiago"),
    fact: t("Cile adalah negara yang sangat panjang dan sempit.", "Chile is a very long and narrow country.") },
  { code: 'co', numeric: '170', continent: 'southAmerica', tier: 2, name: t("Kolombia", "Colombia"), capital: t("Bogotá", "Bogotá"),
    fact: t("Kolombia terkenal dengan kopinya.", "Colombia is famous for its coffee.") },
  { code: 'pg', numeric: '598', continent: 'oceania', tier: 1, name: t("Papua Nugini", "Papua New Guinea"), capital: t("Port Moresby", "Port Moresby"),
    fact: t("Papua Nugini berbagi pulau dengan Papua, Indonesia.", "Papua New Guinea shares an island with Papua, Indonesia.") },
  { code: 'fj', numeric: '242', continent: 'oceania', tier: 3, name: t("Fiji", "Fiji"), capital: t("Suva", "Suva"),
    fact: t("Fiji terdiri dari ratusan pulau di Samudra Pasifik.", "Fiji is made of hundreds of islands in the Pacific Ocean.") },
];

/** Countries on two continents, never asked about by continent. */
export const TWO_CONTINENTS = ['tr', 'ru'];

/** Countries too small to tap on the map of the world, missing from it, or too far north for its views. */
export const OFF_MAP = ['sg', 'bn', 'qa', 'jm', 'fj', 'ru'];
