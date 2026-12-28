import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { localDate } from '../logic/dates';
import { logged } from '../logic/testFood';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

afterEach(cleanup);

const today = localDate(new Date());
const had = [{ id: 'setup_complete', date: today }];

test('the first meal unlocks a trophy with a pop-up and XP, once', async () => {
  const storage = fakeStorage(saved, { unlocks: had });
  open(storage, `/add/${today}/lunch`);
  await heading('Lunch');
  press('Quick add');
  type('Name', 'Soup');
  type('Calories', '300');
  press('Add to meal');
  const popup = within(await screen.findByRole('dialog', { name: 'Trophy unlocked!' }));
  expect(popup.getByText('First Bite')).toBeTruthy();
  expect(popup.getByText('+25 XP')).toBeTruthy();
  expect(storage.putUnlocks.mock.calls).toEqual([[[{ id: 'first_bite', date: today }]]]);
  press('Nice!');
  expect(screen.queryByRole('dialog')).toBeNull();
  follow('Home');
  expect(screen.getByText('52 of 100 XP')).toBeTruthy();
});

test('trophies earned before the update arrive together', async () => {
  open(fakeStorage(saved, { items: [logged({ date: today, addedAt: Date.now() })] }));
  const popup = within(await screen.findByRole('dialog', { name: '2 trophies unlocked!' }));
  expect(popup.getByText('Setup Complete')).toBeTruthy();
});

test('the trophy screen shows progress, and keeps hidden trophies secret', async () => {
  open(fakeStorage(saved, { unlocks: had }), '/trophies');
  await heading('Trophies');
  const row = (name: string) => screen.getByText(name).closest('li')!.textContent;
  expect(row('Setup Complete')).toMatch(/Unlocked today/);
  expect(row('Unbroken')).toContain('0 of 180');
  expect(screen.queryByText('Midnight Snack')).toBeNull();
  expect(screen.getAllByText('???').length).toBeGreaterThan(2);
});
