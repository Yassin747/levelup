import { expect, test } from 'vitest';
import { sharpen } from './sharpen';

const picture = (grays: number[]) => new Uint8ClampedArray(grays.flatMap((gray) => [gray, gray, gray, 255]));
const row = [100, 100, 110, 140, 150, 150];

test('makes a soft edge steeper and keeps flat parts', () => {
  const result = sharpen(picture([...row, ...row, ...row]), 6, 3);
  const middle = row.map((_, x) => result[(6 + x) * 4]);
  expect(middle).toEqual([100, 90, 90, 160, 160, 150]);
  expect(result[3]).toBe(255);
});
