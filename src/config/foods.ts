import { foldText } from '../logic/foodSearch';
import type { Food } from '../logic/types';
import chains from './chains.json';
import list from './foods.json';

/**
 * Everyday foods and dishes. "usda" values come from the US Department of Agriculture's FoodData
 * Central (public domain; fdcId is the entry there). "estimate" values are worked out from typical
 * recipes.
 */
const everydayFoods: readonly Food[] = list.map(({ per100, fdcId: _, ...food }) => ({
  ...food,
  unit: food.unit as Food['unit'],
  source: food.source as Food['source'],
  baseQty: 100,
  nutrients: { kcal: per100[0]!, proteinG: per100[1]!, carbsG: per100[2]!, fatG: per100[3]! },
}));

/**
 * Menu items from restaurant chains found in Egypt, per item as sold. Only a chain that publishes
 * numbers for Egypt counts as exact. The rest use the chain's numbers from another country.
 */
const chainFoods: readonly Food[] = chains.flatMap(({ id, name: chain, also, valuesFrom, local, items }) =>
  (items as [string, number, number, number, number][]).map(([name, kcal, proteinG, carbsG, fatG]) => ({
    id: `${id}-${foldText(name).replaceAll(' ', '-')}`,
    name: `${name} (${chain})`,
    also,
    valuesFrom,
    unit: 'serving',
    baseQty: 1,
    nutrients: { kcal, proteinG, carbsG, fatG },
    portions: [],
    source: local ? 'chain' : 'estimate',
  })),
);

export const builtInFoods: readonly Food[] = [...everydayFoods, ...chainFoods];
