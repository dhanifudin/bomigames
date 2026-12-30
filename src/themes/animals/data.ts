import { t } from '../../core/i18n';

const files = import.meta.glob(
  '/node_modules/openmoji/color/svg/{1F405,1F981,1F418,1F992,1F993,1F998,1F412,1F9A7,1F43C,1F428,1F43B,1F43B-200D-2744-FE0F,1F427,1F9AD,1F40B,1F42C,1F988,1F419,1F404,1F411,1F40E,1F414,1F407,1F986,1F332,1F33E,1F30A,1F69C,1F9CA,1F34C,1F38D,1F356,1F41F,1F33F,1F33D,1F955,1F36F}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

const pic = (code: string) => ({ src: files[`/node_modules/openmoji/color/svg/${code}.svg`], w: 360, h: 360 });

export type HomeId = 'forest' | 'grassland' | 'sea' | 'farm' | 'ice';
export type FoodId = 'banana' | 'bamboo' | 'meat' | 'fish' | 'plants' | 'corn' | 'carrot' | 'honey';

export const HOMES: Record<HomeId, { name: ReturnType<typeof t>; where: ReturnType<typeof t>; picture: ReturnType<typeof pic> }> = {
  forest: { name: t("Hutan", "Forest"), where: t("di hutan", "in the forest"), picture: pic('1F332') },
  grassland: { name: t("Padang rumput", "Grassland"), where: t("di padang rumput", "in the grassland"), picture: pic('1F33E') },
  sea: { name: t("Laut", "Sea"), where: t("di laut", "in the sea"), picture: pic('1F30A') },
  farm: { name: t("Peternakan", "Farm"), where: t("di peternakan", "on a farm"), picture: pic('1F69C') },
  ice: { name: t("Kutub", "Ice"), where: t("di kutub", "in icy places"), picture: pic('1F9CA') },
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
  /** 1 the most familiar, 3 the least. */
  tier: 1 | 2 | 3;
  /** Main food, in a child's sense. */
  food: FoodId;
  name: ReturnType<typeof t>;
  picture: ReturnType<typeof pic>;
  fact: ReturnType<typeof t>;
  /** Last hints in the animal's own words: they never name it, and say what the picture does not show. */
  clues: { simple: ReturnType<typeof t>; tricky: ReturnType<typeof t> };
}

export const ANIMALS: Animal[] = [
  { id: 'tiger', tier: 1, home: 'forest', food: 'meat', name: t("Harimau", "Tiger"), picture: pic('1F405'),
    fact: t("Setiap harimau punya pola loreng sendiri.", "Every tiger has its own special stripe pattern."),
    clues: {
      simple: t("Aku kucing besar yang suka berenang", "I am a big cat that likes to swim"),
      tricky: t("Aku berburu sendirian, kebanyakan malam hari", "I hunt alone, mostly at night"),
    } },
  { id: 'lion', tier: 1, home: 'grassland', food: 'meat', name: t("Singa", "Lion"), picture: pic('1F981'),
    fact: t("Auman singa terdengar sampai beberapa kilometer.", "A lion's roar can be heard kilometres away."),
    clues: {
      simple: t("Aumanku terdengar sampai jauh", "My roar is heard from far away"),
      tricky: t("Keluargaku disebut kawanan pride", "My family is called a pride"),
    } },
  { id: 'elephant', tier: 1, home: 'grassland', food: 'plants', name: t("Gajah", "Elephant"), picture: pic('1F418'),
    fact: t("Belalai gajah tidak punya tulang.", "An elephant's trunk has no bones."),
    clues: {
      simple: t("Aku mandi dengan semprotan dari hidungku", "I shower myself with my nose"),
      tricky: t("Aku menyedot air dengan hidung lalu menyemprotkannya ke mulut", "I suck up water with my nose, then squirt it into my mouth"),
    } },
  { id: 'giraffe', tier: 1, home: 'grassland', food: 'plants', name: t("Jerapah", "Giraffe"), picture: pic('1F992'),
    fact: t("Lidah jerapah sepanjang lengan bawah orang dewasa.", "A giraffe's tongue is as long as a grown-up's forearm."),
    clues: {
      simple: t("Aku makan daun di pucuk pohon", "I eat leaves from the tops of trees"),
      tricky: t("Lidahku lebih panjang dari lengan bawah orang dewasa", "My tongue is longer than a grown-up's forearm"),
    } },
  { id: 'zebra', tier: 2, home: 'grassland', food: 'plants', name: t("Zebra", "Zebra"), picture: pic('1F993'),
    fact: t("Di balik lorengnya, kulit zebra berwarna gelap.", "Under its stripes, a zebra has dark skin."),
    clues: {
      simple: t("Aku mirip kuda, tapi aku liar", "I look like a horse, but I am wild"),
      tricky: t("Kuda dan keledai adalah saudaraku", "Horses and donkeys are my cousins"),
    } },
  { id: 'kangaroo', tier: 3, home: 'grassland', food: 'plants', name: t("Kanguru", "Kangaroo"), picture: pic('1F998'),
    fact: t("Bayi kanguru yang baru lahir hanya beberapa sentimeter.", "A newborn kangaroo is only a few centimetres long."),
    clues: {
      simple: t("Bayiku ikut di dalam kantongku", "My baby rides in my pouch"),
      tricky: t("Bayiku yang baru lahir hanya beberapa sentimeter", "My newborn is only a few centimetres long"),
    } },
  { id: 'monkey', tier: 1, home: 'forest', food: 'banana', name: t("Monyet", "Monkey"), picture: pic('1F412'),
    fact: t("Monyet capuchin memecah kacang dengan batu.", "Capuchin monkeys use stones to crack nuts."),
    clues: {
      simple: t("Aku bermain ramai-ramai dengan kawananku", "I play in a noisy group"),
      tricky: t("Sebagian dari kami bergelantungan dengan ekor", "Some of us hang by our tails"),
    } },
  { id: 'orangutan', tier: 3, home: 'forest', food: 'banana', name: t("Orangutan", "Orangutan"), picture: pic('1F9A7'),
    fact: t("Orangutan membuat sarang tidur baru setiap malam.", "Orangutans build a new sleeping nest every night."),
    clues: {
      simple: t("Aku lebih suka sendirian, tinggi di pohon", "I mostly live alone, high in the trees"),
      tricky: t("Setiap malam aku membuat sarang tidur baru", "I build a new sleeping nest every night"),
    } },
  { id: 'panda', tier: 2, home: 'forest', food: 'bamboo', name: t("Panda", "Panda"), picture: pic('1F43C'),
    fact: t("Panda raksasa mengunyah bambu berjam-jam setiap hari.", "Giant pandas munch bamboo for many hours daily."),
    clues: {
      simple: t("Aku makan hampir seharian", "I eat for most of the day"),
      tricky: t("Aku beruang yang mengunyah berjam-jam setiap hari", "I am a bear that chews for many hours every day"),
    } },
  { id: 'koala', tier: 3, home: 'forest', food: 'plants', name: t("Koala", "Koala"), picture: pic('1F428'),
    fact: t("Koala tidur sekitar 18 jam atau lebih sehari.", "Koalas sleep about 18 hours or more a day."),
    clues: {
      simple: t("Aku tidur hampir sepanjang hari", "I sleep almost all day"),
      tricky: t("Bayiku tumbuh di dalam kantongku", "My baby grows in my pouch"),
    } },
  { id: 'bear', tier: 2, home: 'forest', food: 'plants', name: t("Beruang", "Bear"), picture: pic('1F43B'),
    fact: t("Beruang hitam pandai memanjat dengan cakar melengkung.", "Black bears are good tree climbers with curved claws."),
    clues: {
      simple: t("Aku tidur selama musim dingin", "I sleep through the winter"),
      tricky: t("Di musim gugur aku makan banyak agar gemuk", "I eat a lot in autumn to get fat"),
    } },
  { id: 'polarbear', tier: 3, home: 'ice', food: 'fish', name: t("Beruang Kutub", "Polar Bear"), picture: pic('1F43B-200D-2744-FE0F'),
    fact: t("Di balik bulu putih, kulit beruang kutub hitam.", "Under white fur, polar bears have black skin."),
    clues: {
      simple: t("Aku berburu di laut yang membeku", "I hunt on the frozen sea"),
      tricky: t("Kulitku sebenarnya berwarna hitam", "My skin is really black"),
    } },
  { id: 'penguin', tier: 2, home: 'ice', food: 'fish', name: t("Penguin", "Penguin"), picture: pic('1F427'),
    fact: t("Ayah penguin kaisar menghangatkan telur di atas kakinya.", "Emperor penguin dads warm the egg on their feet."),
    clues: {
      simple: t("Aku burung yang tidak bisa terbang", "I am a bird that cannot fly"),
      tricky: t("Di keluargaku, ayah jenis kaisar menghangatkan telur di atas kakinya", "In my family, emperor dads warm the egg on their feet"),
    } },
  { id: 'seal', tier: 3, home: 'sea', food: 'fish', name: t("Anjing Laut", "Seal"), picture: pic('1F9AD'),
    fact: t("Anjing laut pelabuhan bisa tidur di dalam air.", "Harbor seals can even sleep underwater."),
    clues: {
      simple: t("Aku suka berbaring di pantai", "I rest on the beach"),
      tricky: t("Aku berbulu dan bisa tidur di dalam air", "I have fur and can sleep underwater"),
    } },
  { id: 'whale', tier: 3, home: 'sea', food: 'fish', name: t("Paus", "Whale"), picture: pic('1F40B'),
    fact: t("Paus bungkuk jantan menyanyikan lagu yang panjang.", "Male humpback whales sing long songs."),
    clues: {
      simple: t("Sebagian dari kami adalah hewan terbesar di dunia", "Some of my kind are the biggest animals on Earth"),
      tricky: t("Jantan jenisku menyanyikan lagu yang panjang", "Males of my kind sing long songs"),
    } },
  { id: 'dolphin', tier: 2, home: 'sea', food: 'fish', name: t("Lumba-lumba", "Dolphin"), picture: pic('1F42C'),
    fact: t("Lumba-lumba hidung botol menelan ikan utuh, kepala dulu.", "Bottlenose dolphins swallow fish whole, head first."),
    clues: {
      simple: t("Aku suka melompat dari air dan bersiul", "I leap out of the water and whistle"),
      tricky: t("Setiap dari kami punya siulan sendiri, seperti nama", "Each of us has its own whistle, like a name"),
    } },
  { id: 'shark', tier: 2, home: 'sea', food: 'fish', name: t("Hiu", "Shark"), picture: pic('1F988'),
    fact: t("Hiu tidak bertulang, hanya punya tulang rawan lentur.", "Sharks have no bones, only bendy cartilage."),
    clues: {
      simple: t("Gigiku terus tumbuh baru seumur hidup", "I grow new teeth all my life"),
      tricky: t("Aku ikan yang tidak punya tulang", "I am a fish without bones"),
    } },
  { id: 'octopus', tier: 3, home: 'sea', food: 'fish', name: t("Gurita", "Octopus"), picture: pic('1F419'),
    fact: t("Gurita punya tiga jantung.", "An octopus has three hearts."),
    clues: {
      simple: t("Aku menyemburkan tinta untuk kabur", "I squirt ink to escape"),
      tricky: t("Aku punya tiga jantung", "I have three hearts"),
    } },
  { id: 'cow', tier: 1, home: 'farm', food: 'plants', name: t("Sapi", "Cow"), picture: pic('1F404'),
    fact: t("Lambung sapi punya empat bagian.", "A cow's stomach has four parts."),
    clues: {
      simple: t("Aku berkata moo dan memberi susu", "I say moo and give milk"),
      tricky: t("Bayiku disebut pedet", "My baby is called a calf"),
    } },
  { id: 'sheep', tier: 3, home: 'farm', food: 'plants', name: t("Domba", "Sheep"), picture: pic('1F411'),
    fact: t("Domba bisa mengingat wajah domba lain.", "Sheep can remember other sheep's faces."),
    clues: {
      simple: t("Buluku yang tebal jadi wol untuk baju hangat", "My woolly coat becomes sweaters"),
      tricky: t("Buluku dicukur kira-kira setahun sekali", "My coat is cut about once a year"),
    } },
  { id: 'horse', tier: 2, home: 'farm', food: 'plants', name: t("Kuda", "Horse"), picture: pic('1F40E'),
    fact: t("Kuda bisa terkantuk-kantuk sambil berdiri.", "Horses can doze while standing up."),
    clues: {
      simple: t("Orang bisa menunggangiku", "People ride me"),
      tricky: t("Aku sering memakai sepatu dari logam", "I often wear metal shoes"),
    } },
  { id: 'chicken', tier: 1, home: 'farm', food: 'corn', name: t("Ayam", "Chicken"), picture: pic('1F414'),
    fact: t("Induk ayam berkotek untuk memanggil anaknya.", "Mother hens cluck to call their chicks."),
    clues: {
      simple: t("Aku berkotek dan mengais tanah", "I cluck and scratch the ground"),
      tricky: t("Telurku menetas setelah sekitar 21 hari", "My eggs hatch after about 21 days"),
    } },
  { id: 'rabbit', tier: 1, home: 'farm', food: 'plants', name: t("Kelinci", "Rabbit"), picture: pic('1F407'),
    fact: t("Gigi kelinci tidak pernah berhenti tumbuh.", "A rabbit's teeth never stop growing."),
    clues: {
      simple: t("Aku menggali lubang di tanah", "I dig holes in the ground"),
      tricky: t("Aku mengentakkan kaki belakang kalau ada bahaya", "I thump my back foot when there is danger"),
    } },
  { id: 'duck', tier: 2, home: 'farm', food: 'corn', name: t("Bebek", "Duck"), picture: pic('1F986'),
    fact: t("Banyak bebek menyaring makanan dengan paruh lebarnya.", "Many ducks sift food with their wide bills."),
    clues: {
      simple: t("Aku bersuara kwek dan berenang", "I quack and swim"),
      tricky: t("Minyak di buluku membuatku tetap kering", "Oil on my feathers keeps me dry"),
    } },
];
