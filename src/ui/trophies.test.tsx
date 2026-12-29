import { cleanup, fireEvent, screen, within } from '@testing-library/react';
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

test('tapping a trophy shows its progress, and hidden trophies stay secret', async () => {
  open(fakeStorage(saved, { unlocks: had }), '/trophies');
  await heading('Trophies');
  press('All trophies');
  const details = () => screen.getByRole('region', { name: 'Selected trophy' }).textContent;
  press('Setup Complete, unlocked');
  expect(details()).toMatch(/Unlocked today/);
  press('Unbroken');
  expect(details()).toContain('0 of 180');
  expect(screen.queryByRole('button', { name: 'Midnight Snack' })).toBeNull();
  const hidden = screen.getAllByRole('button', { name: 'Hidden trophy' });
  expect(hidden.length).toBe(6);
  fireEvent.click(hidden[0]!);
  expect(details()).toContain('???');
});

test('the cabinet holds only trophies that are won, the best first, and tells about the one tapped', async () => {
  const unlocks = [...had, { id: 'week_warrior', date: '2026-01-02' }];
  open(fakeStorage(saved, { unlocks }), '/trophies');
  await heading('Trophies');
  const plate = () => screen.getByRole('region', { name: 'Selected trophy' }).textContent;
  expect(plate()).toContain('Setup Complete');
  const cups = [...document.querySelectorAll('.cabinet-shelf button')].map((cup) => cup.getAttribute('aria-label'));
  expect(cups).toEqual(['Week Warrior', 'Setup Complete']);
  press('Week Warrior');
  expect(plate()).toContain('Log 7 days in a row.');
  expect(screen.getByText('2 of 38 trophies')).toBeTruthy();
});
