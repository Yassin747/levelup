import { expect, test } from 'vitest';
import { builtInFoods } from './foods';
import chains from './chains.json';
import list from './foods.json';

test('every built-in food has its own id and name', () => {
  expect(new Set(builtInFoods.map((food) => food.id)).size).toBe(builtInFoods.length);
  expect(new Set(builtInFoods.map((food) => food.name)).size).toBe(builtInFoods.length);
});

test('every built-in food says where its numbers come from', () => {
  for (const food of list) {
    expect(food.source === 'usda' ? 'fdcId' in food : food.source === 'estimate', food.name).toBe(true);
    expect(food.nameAr, food.name).toMatch(/[\u0600-\u06ff]/);
    expect(['g', 'ml'], food.name).toContain(food.unit);
  }
});

test('calories fit the protein, carbs and fat', () => {
  for (const { name, nutrients, portions, unit } of builtInFoods) {
    const { kcal, proteinG, carbsG, fatG } = nutrients;
    const expected = 4 * proteinG! + 4 * carbsG! + 9 * fatG!;
    expect(Math.abs(kcal - expected), name).toBeLessThanOrEqual(Math.max(25, kcal * 0.18));
    if (unit !== 'serving') expect(portions.length, name).toBeGreaterThan(0);
    for (const portion of portions) expect(portion.qty, name).toBeGreaterThan(0);
  }
});

test('restaurant items say whose menu they come from, and only Egyptian numbers count as exact', () => {
  const items = builtInFoods.filter((food) => food.valuesFrom);
  expect(items).toHaveLength(chains.flatMap((chain) => chain.items).length);
  for (const { name, source, valuesFrom } of items) {
    expect(source, name).toBe(valuesFrom === "McDonald's Egypt" ? 'chain' : 'estimate');
  }
});
