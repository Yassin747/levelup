import { expect, test } from 'vitest';
import { builtInFoods } from './foods';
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
  for (const { name, nutrients, portions } of builtInFoods) {
    const { kcal, proteinG, carbsG, fatG } = nutrients;
    const expected = 4 * proteinG! + 4 * carbsG! + 9 * fatG!;
    expect(Math.abs(kcal - expected), name).toBeLessThanOrEqual(Math.max(25, kcal * 0.18));
    expect(portions.length, name).toBeGreaterThan(0);
    for (const portion of portions) expect(portion.qty, name).toBeGreaterThan(0);
  }
});
