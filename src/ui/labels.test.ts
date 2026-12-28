import { expect, test } from 'vitest';
import { formatDayInText } from './labels';

test('only today and yesterday lose their capital inside a sentence', () => {
  const day = (date: string) => formatDayInText(date, '2026-12-28');
  expect(['2026-12-28', '2026-12-27', '2026-12-24', '2026-12-22'].map(day)).toEqual([
    'today', 'yesterday', 'Thu 24 Dec', 'Tue 22 Dec',
  ]);
});
