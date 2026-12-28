import { expect, test } from 'vitest';
import { draftFromFood, emptyFoodDraft, readCount, readFoodDraft } from './foodForm';

test('reads a label, with Arabic digits and decimal commas', () => {
  const { food } = readFoodDraft({
    ...emptyFoodDraft,
    name: ' Biscuits ',
    kcal: '٤٥٠',
    proteinG: '6,5',
    portionQty: '38',
  });
  expect(food).toEqual({
    name: 'Biscuits',
    unit: 'g',
    baseQty: 100,
    nutrients: { kcal: 450, proteinG: 6.5, carbsG: null, fatG: null },
    portions: [{ name: 'packet or piece', qty: 38 }],
  });
});

test('a serving counts as one', () => {
  const { food } = readFoodDraft({ ...emptyFoodDraft, name: 'Soup', basis: 'serving', kcal: '200', portionQty: '9' });
  expect(food).toMatchObject({ unit: 'serving', baseQty: 1, portions: [] });
});

test('says what is missing or impossible', () => {
  const { food, errors } = readFoodDraft({ ...emptyFoodDraft, name: ' ', kcal: '-5', fatG: 'lots', portionQty: '0' });
  expect(food).toBeNull();
  expect(Object.keys(errors).sort()).toEqual(['fatG', 'kcal', 'name', 'portionQty']);
});

test('editing a food starts from what was saved', () => {
  const draft = { ...emptyFoodDraft, name: 'Tea', basis: 'ml' as const, kcal: '0', portionQty: '200' };
  expect(draftFromFood({ ...readFoodDraft(draft).food!, id: 'tea', source: 'mine' })).toEqual(draft);
});

test.each([
  ['1.5', 1.5],
  ['٢', 2],
  ['0', null],
  ['', null],
  ['99999', null],
])('an amount typed as "%s" reads as %s', (typed, count) => {
  expect(readCount(typed)).toBe(count);
});
