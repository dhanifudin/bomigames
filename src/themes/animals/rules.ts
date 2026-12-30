import type { Animal, FoodId, HomeId } from './data';

const PLANT_FOODS: FoodId[] = ['banana', 'bamboo', 'plants', 'corn', 'carrot'];

/**
 * Foods that may be offered as wrong. Anything a child could fairly argue for is
 * left out: grass against banana, meat against fish, and a bear's honey.
 */
export function wrongFoods(animal: Animal, all: FoodId[]): FoodId[] {
  return all.filter((food) => {
    if (food === animal.food) return false;
    if (animal.food === 'plants' && PLANT_FOODS.includes(food)) return false;
    if (PLANT_FOODS.includes(animal.food) && food === 'plants') return false;
    if ((animal.food === 'meat' || animal.food === 'fish') && (food === 'meat' || food === 'fish')) return false;
    return true;
  });
}

/** Homes that may be offered as wrong. */
export function wrongHomes(animal: Animal, all: HomeId[]): HomeId[] {
  return all.filter((home) => {
    if (home === animal.home) return false;
    // These live between ice and sea, and elephants in forests too.
    if ((animal.home === 'ice' && home === 'sea') || (animal.id === 'seal' && home === 'ice')) return false;
    if (animal.id === 'elephant' && home === 'forest') return false;
    return true;
  });
}
