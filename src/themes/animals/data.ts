import { t } from '../../core/i18n';

const files = import.meta.glob(
  '/node_modules/openmoji/color/svg/{1F405,1F981,1F418,1F992,1F993,1F998,1F412,1F9A7,1F43C,1F428,1F43B,1F43B-200D-2744-FE0F,1F427,1F9AD,1F40B,1F42C,1F988,1F419,1F404,1F411,1F40E,1F414,1F407,1F986,1F332,1F33E,1F30A,1F69C,1F9CA,1F34C,1F38D,1F356,1F41F,1F33F,1F33D,1F955,1F36F}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

const pic = (code: string) => ({ src: files[`/node_modules/openmoji/color/svg/${code}.svg`], w: 360, h: 360 });

export type HomeId = 'forest' | 'grassland' | 'sea' | 'farm' | 'ice';
export type FoodId = 'banana' | 'bamboo' | 'meat' | 'fish' | 'plants' | 'corn' | 'carrot' | 'honey';

export const HOMES: Record<HomeId, { name: ReturnType<typeof t>; picture: ReturnType<typeof pic> }> = {
  forest: { name: t("Hutan", "Forest"), picture: pic('1F332') },
  grassland: { name: t("Padang rumput", "Grassland"), picture: pic('1F33E') },
  sea: { name: t("Laut", "Sea"), picture: pic('1F30A') },
  farm: { name: t("Peternakan", "Farm"), picture: pic('1F69C') },
  ice: { name: t("Kutub", "Ice"), picture: pic('1F9CA') },
};

export const FOODS: Record<FoodId, { name: ReturnType<typeof t>; picture: ReturnType<typeof pic> }> = {
  banana: { name: t("Pisang", "Banana"), picture: pic('1F34C') },
  bamboo: { name: t("Bambu", "Bamboo"), picture: pic('1F38D') },
  meat: { name: t("Daging", "Meat"), picture: pic('1F356') },
  fish: { name: t("Ikan", "Fish"), picture: pic('1F41F') },
  plants: { name: t("Daun dan rumput", "Leaves and grass"), picture: pic('1F33F') },
  corn: { name: t("Jagung", "Corn"), picture: pic('1F33D') },
  carrot: { name: t("Wortel", "Carrot"), picture: pic('1F955') },
  honey: { name: t("Madu", "Honey"), picture: pic('1F36F') },
};

export interface Animal {
  id: string;
  home: HomeId;
  /** Main food, in a child's sense. */
  food: FoodId;
  name: ReturnType<typeof t>;
  picture: ReturnType<typeof pic>;
  fact: ReturnType<typeof t>;
}

export const ANIMALS: Animal[] = [
  { id: 'tiger', home: 'forest', food: 'meat', name: t("Harimau", "Tiger"), picture: pic('1F405'),
    fact: t("Setiap harimau punya pola loreng sendiri.", "Every tiger has its own special stripe pattern.") },
  { id: 'lion', home: 'grassland', food: 'meat', name: t("Singa", "Lion"), picture: pic('1F981'),
    fact: t("Auman singa terdengar sampai beberapa kilometer.", "A lion's roar can be heard kilometres away.") },
  { id: 'elephant', home: 'grassland', food: 'plants', name: t("Gajah", "Elephant"), picture: pic('1F418'),
    fact: t("Belalai gajah tidak punya tulang.", "An elephant's trunk has no bones.") },
  { id: 'giraffe', home: 'grassland', food: 'plants', name: t("Jerapah", "Giraffe"), picture: pic('1F992'),
    fact: t("Lidah jerapah sepanjang lengan bawah orang dewasa.", "A giraffe's tongue is as long as a grown-up's forearm.") },
  { id: 'zebra', home: 'grassland', food: 'plants', name: t("Zebra", "Zebra"), picture: pic('1F993'),
    fact: t("Di balik lorengnya, kulit zebra berwarna gelap.", "Under its stripes, a zebra has dark skin.") },
  { id: 'kangaroo', home: 'grassland', food: 'plants', name: t("Kanguru", "Kangaroo"), picture: pic('1F998'),
    fact: t("Bayi kanguru yang baru lahir hanya beberapa sentimeter.", "A newborn kangaroo is only a few centimetres long.") },
  { id: 'monkey', home: 'forest', food: 'banana', name: t("Monyet", "Monkey"), picture: pic('1F412'),
    fact: t("Monyet capuchin memecah kacang dengan batu.", "Capuchin monkeys use stones to crack nuts.") },
  { id: 'orangutan', home: 'forest', food: 'banana', name: t("Orangutan", "Orangutan"), picture: pic('1F9A7'),
    fact: t("Orangutan membuat sarang tidur baru setiap malam.", "Orangutans build a new sleeping nest every night.") },
  { id: 'panda', home: 'forest', food: 'bamboo', name: t("Panda", "Panda"), picture: pic('1F43C'),
    fact: t("Panda raksasa mengunyah bambu berjam-jam setiap hari.", "Giant pandas munch bamboo for many hours daily.") },
  { id: 'koala', home: 'forest', food: 'plants', name: t("Koala", "Koala"), picture: pic('1F428'),
    fact: t("Koala tidur sekitar 18 jam atau lebih sehari.", "Koalas sleep about 18 hours or more a day.") },
  { id: 'bear', home: 'forest', food: 'plants', name: t("Beruang", "Bear"), picture: pic('1F43B'),
    fact: t("Beruang hitam pandai memanjat dengan cakar melengkung.", "Black bears are good tree climbers with curved claws.") },
  { id: 'polarbear', home: 'ice', food: 'fish', name: t("Beruang Kutub", "Polar Bear"), picture: pic('1F43B-200D-2744-FE0F'),
    fact: t("Di balik bulu putih, kulit beruang kutub hitam.", "Under white fur, polar bears have black skin.") },
  { id: 'penguin', home: 'ice', food: 'fish', name: t("Penguin", "Penguin"), picture: pic('1F427'),
    fact: t("Ayah penguin kaisar menghangatkan telur di atas kakinya.", "Emperor penguin dads warm the egg on their feet.") },
  { id: 'seal', home: 'sea', food: 'fish', name: t("Anjing Laut", "Seal"), picture: pic('1F9AD'),
    fact: t("Anjing laut pelabuhan bisa tidur di dalam air.", "Harbor seals can even sleep underwater.") },
  { id: 'whale', home: 'sea', food: 'fish', name: t("Paus", "Whale"), picture: pic('1F40B'),
    fact: t("Paus bungkuk jantan menyanyikan lagu yang panjang.", "Male humpback whales sing long songs.") },
  { id: 'dolphin', home: 'sea', food: 'fish', name: t("Lumba-lumba", "Dolphin"), picture: pic('1F42C'),
    fact: t("Lumba-lumba hidung botol menelan ikan utuh, kepala dulu.", "Bottlenose dolphins swallow fish whole, head first.") },
  { id: 'shark', home: 'sea', food: 'fish', name: t("Hiu", "Shark"), picture: pic('1F988'),
    fact: t("Hiu tidak bertulang, hanya punya tulang rawan lentur.", "Sharks have no bones, only bendy cartilage.") },
  { id: 'octopus', home: 'sea', food: 'fish', name: t("Gurita", "Octopus"), picture: pic('1F419'),
    fact: t("Gurita punya tiga jantung.", "An octopus has three hearts.") },
  { id: 'cow', home: 'farm', food: 'plants', name: t("Sapi", "Cow"), picture: pic('1F404'),
    fact: t("Lambung sapi punya empat bagian.", "A cow's stomach has four parts.") },
  { id: 'sheep', home: 'farm', food: 'plants', name: t("Domba", "Sheep"), picture: pic('1F411'),
    fact: t("Domba bisa mengingat wajah domba lain.", "Sheep can remember other sheep's faces.") },
  { id: 'horse', home: 'farm', food: 'plants', name: t("Kuda", "Horse"), picture: pic('1F40E'),
    fact: t("Kuda bisa terkantuk-kantuk sambil berdiri.", "Horses can doze while standing up.") },
  { id: 'chicken', home: 'farm', food: 'corn', name: t("Ayam", "Chicken"), picture: pic('1F414'),
    fact: t("Induk ayam berkotek untuk memanggil anaknya.", "Mother hens cluck to call their chicks.") },
  { id: 'rabbit', home: 'farm', food: 'plants', name: t("Kelinci", "Rabbit"), picture: pic('1F407'),
    fact: t("Gigi kelinci tidak pernah berhenti tumbuh.", "A rabbit's teeth never stop growing.") },
  { id: 'duck', home: 'farm', food: 'corn', name: t("Bebek", "Duck"), picture: pic('1F986'),
    fact: t("Banyak bebek menyaring makanan dengan paruh lebarnya.", "Many ducks sift food with their wide bills.") },
];
