import { expect, test } from 'vitest';
import { numbersFit } from './foodForm';
import { readBarcode, readProduct } from './product';

test('fills in the food form from a drink', () => {
  const product = readProduct({
    code: '5449000000996',
    product_name: 'Coca-Cola Original',
    brands: 'Coca-Cola, Coke',
    product_quantity: 330,
    product_quantity_unit: 'ml',
    serving_quantity: '330',
    serving_quantity_unit: 'ml',
    nutriments: { 'energy-kcal_100g': 44, proteins_100g: 0, carbohydrates_100g: 10.9, fat_100g: 0 },
  });
  expect(product).toEqual({
    barcode: '5449000000996',
    draft: {
      name: 'Coca-Cola Original',
      basis: 'ml',
      kcal: '44',
      proteinG: '0',
      carbsG: '10.9',
      fatG: '0',
      portionQty: '330',
    },
  });
});

test('works out calories from kilojoules, and uses a small pack as the portion', () => {
  const draft = readProduct({
    code: '1',
    product_name: 'Biscuits',
    brands: 'Bimbo',
    product_quantity: '38',
    serving_quantity: 10,
    nutriments: { energy_100g: 2000 },
  })!.draft;
  expect(draft).toMatchObject({ name: 'Biscuits (Bimbo)', basis: 'g', kcal: '478', proteinG: '', portionQty: '38' });
});

test('uses numbers per serving when there are none per 100 g', () => {
  const draft = readProduct({ code: '1', nutriments: { 'energy-kcal_serving': 90, proteins_serving: 3 } })!.draft;
  expect(draft).toMatchObject({ name: '', basis: 'serving', kcal: '90', proteinG: '3' });
});

test('leaves out what is missing or makes no sense', () => {
  const draft = readProduct({
    code: '1',
    product_name: ' ',
    product_name_ar: 'لبن',
    serving_quantity: 'abc',
    nutriments: { 'energy-kcal_100g': '', proteins_100g: -4 },
  })!.draft;
  expect(draft).toMatchObject({ name: 'لبن', kcal: '', proteinG: '', portionQty: '' });
  expect(readProduct({ product_name: 'No barcode' })).toBeNull();
});

test.each([
  ['5449000000996', '5449000000996'],
  ['5449 0000 00996', '5449000000996'],
  ['٥٤٤٩٠٠٠٠٠٠٩٩٦', '5449000000996'],
  ['036000291452', '0036000291452'],
  ['96385074', '96385074'],
  ['5449000000997', null],
  ['544900000099', null],
  ['', null],
])('the typed barcode "%s" reads as %s', (typed, barcode) => {
  expect(readBarcode(typed)).toBe(barcode);
});

test('notices numbers that don’t fit together, but not missing ones', () => {
  expect(numbersFit({ kcal: 450, proteinG: 7, carbsG: 65, fatG: 18 })).toBe(true);
  expect(numbersFit({ kcal: 45, proteinG: 7, carbsG: 65, fatG: 18 })).toBe(false);
  expect(numbersFit({ kcal: 45, proteinG: null, carbsG: 65, fatG: 18 })).toBe(true);
});
