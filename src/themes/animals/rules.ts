import { ALSO_AT_HOME, type Animal, type FoodId, type HomeId } from './data';

const PLANT_FOODS: FoodId[] = ['banana', 'bamboo', 'plants', 'corn', 'carrot', 'nuts'];
const PREY: FoodId[] = ['meat', 'fish', 'insects'];
const SEED_LIKE: FoodId[] = ['corn', 'banana'];

/**
 * Foods that may be offered as wrong. Anything a child could fairly argue for is
 * left out: grass against banana, meat against fish or insects, seeds against corn or fruit.
 */
export function wrongFoods(animal: Animal, all: FoodId[]): FoodId[] {
  return all.filter((food) => {
    if (food === animal.food) return false;
    if (animal.food === 'plants' && PLANT_FOODS.includes(food)) return false;
    if (PLANT_FOODS.includes(animal.food) && food === 'plants') return false;
    if (PREY.includes(animal.food) && PREY.includes(food)) return false;
    // Birds that eat seeds also take corn and fruit.
    if ((animal.food === 'nuts' && SEED_LIKE.includes(food)) || (food === 'nuts' && SEED_LIKE.includes(animal.food))) return false;
    return true;
  });
}

/** Homes that may be offered as wrong. */
export function wrongHomes(animal: Animal, all: HomeId[]): HomeId[] {
  return all.filter((home) => {
    if (home === animal.home) return false;
    // These live between ice and sea, and some are at home in two places.
    if ((animal.home === 'ice' && home === 'sea') || (animal.id === 'seal' && home === 'ice')) return false;
    if (ALSO_AT_HOME[animal.id]?.includes(home)) return false;
    return true;
  });
}
