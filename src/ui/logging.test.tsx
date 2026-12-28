import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { addDays, localDate } from '../logic/dates';
import { logged, rice, withProtein } from '../logic/testFood';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

// Trophies have their own tests. Without them the XP here is easier to follow.
vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const today = localDate(new Date());
const yesterday = addDays(today, -1);
const meal = (name: string) => within(screen.getByRole('region', { name }));
const dayTotal = () => screen.getByRole('region', { name: 'Total for the day' }).textContent;
const mine = { ...rice, id: 'mine-1', name: 'My biscuits', source: 'mine' as const };

test('logging a searched food fills the diary and earns XP', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/diary');
  await heading('Diary');
  follow('Add food to lunch');
  await heading('Lunch');
  type('Search foods', 'white rice cooked');
  press(/^White rice, cooked/);
  press('Add to lunch');

  await heading('Diary');
  expect(meal('Lunch').getByText('White rice, cooked')).toBeTruthy();
  expect(meal('Lunch').getByText('+2 XP')).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('+2 XP'));
  expect(storage.putItems.mock.calls[0]![1]).toEqual({ date: today, goalKcal: 2770 });

  follow('Home');
  await heading('Home');
  expect(screen.getByText('2 of 100 XP')).toBeTruthy();
});

test('a food eaten before takes two taps, with the same amount', async () => {
  const before = logged({ date: yesterday, count: 2, portion: { name: 'cup', qty: 160 }, food: mine });
  const storage = fakeStorage(saved, { items: [before], foods: [mine] });
  open(storage, `/add/${today}/dinner`);
  await heading('Dinner');
  press(/^My biscuits/);
  press('Add to dinner');
  await heading('Diary');
  expect(storage.putItems.mock.calls[0]![0][0]).toMatchObject({
    date: today,
    slot: 'dinner',
    count: 2,
    portion: { name: 'cup', qty: 160 },
  });
});

test('calories follow the amount, with Arabic digits, and an empty amount is not logged', async () => {
  const storage = fakeStorage(saved, { foods: [mine] });
  open(storage, `/add/${today}/lunch`);
  await heading('Lunch');
  type('Search foods', 'biscuits');
  press(/^My biscuits/);
  type('How much?', '١,٥');
  expect(screen.getByText('312 kcal')).toBeTruthy();
  for (const amount of ['', '0', 'some']) {
    type('How much?', amount);
    press('Add to lunch');
    expect(screen.getByText(/Enter a number/)).toBeTruthy();
  }
  expect(storage.putItems).not.toHaveBeenCalled();
});

test('a failed save says so and logs nothing', async () => {
  const storage = fakeStorage(saved, { foods: [mine] });
  storage.putItems.mockRejectedValueOnce(new Error('full'));
  open(storage, `/add/${today}/lunch`);
  await heading('Lunch');
  type('Search foods', 'biscuits');
  press(/^My biscuits/);
  press('Add to lunch');
  expect((await screen.findByRole('alert')).textContent).toContain('wasn’t saved');
  press(/Back/);
  press(/Back/);
  await heading('Diary');
  expect(screen.queryByText('My biscuits')).toBeNull();
  expect(screen.queryByText(/\+\d+ XP/)).toBeNull();
});

test('a new food is saved, then logged', async () => {
  const storage = fakeStorage(saved);
  open(storage, `/add/${today}/snack`);
  await heading('Snacks');
  type('Search foods', 'Zzbar');
  expect(screen.getByText(/Nothing found/)).toBeTruthy();
  press('New food');
  press('Save food');
  expect(storage.putFood).not.toHaveBeenCalled();
  type('Calories', '400');
  type('One packet or piece is (optional)', '50');
  press('Save food');
  await heading('Amount');
  expect(screen.getByText('200 kcal')).toBeTruthy();
  press('Add to snacks');
  await heading('Diary');
  expect(meal('Snacks').getByText('Zzbar')).toBeTruthy();
});

test('quick add logs a name and calories', async () => {
  const storage = fakeStorage(saved);
  open(storage, `/add/${today}/lunch`);
  await heading('Lunch');
  press('Quick add');
  type('Name', 'Wedding buffet');
  type('Calories', '900');
  press('Add to meal');
  await heading('Diary');
  expect(meal('Lunch').getByText('Wedding buffet')).toBeTruthy();
  expect(dayTotal()).toContain('900 of 2,770 kcal');
});

test('copying a meal brings in all of it, once', async () => {
  const items = [
    logged({ date: yesterday, slot: 'dinner', food: withProtein(20) }),
    logged({ date: yesterday, slot: 'dinner', food: withProtein(5) }),
  ];
  const storage = fakeStorage(saved, { items });
  open(storage, '/diary');
  await heading('Diary');
  follow('Copy a meal to dinner');
  press(/^Dinner, yesterday/);
  await heading('Diary');
  expect(meal('Dinner').getByText('+4 XP')).toBeTruthy();
  expect(dayTotal()).toContain('260 of');
  const copies = storage.putItems.mock.calls[0]![0];
  expect(copies.map((item) => item.id)).not.toContain(items[0]!.id);
  expect(storage.putItems).toHaveBeenCalledTimes(1);
});

test('changing and removing a logged food', async () => {
  const item = logged({ date: today });
  const storage = fakeStorage(saved, { items: [item] });
  open(storage, '/diary');
  await heading('Diary');
  press(/^White rice/);
  await heading('Amount');
  type('How much?', '200');
  press('Save changes');
  await heading('Diary');
  expect(dayTotal()).toContain('260 of');

  press(/^White rice/);
  await heading('Amount');
  press('Remove');
  await heading('Diary');
  expect(storage.deleteItem).toHaveBeenCalledWith(item.id);
  expect(dayTotal()).toContain('0 of');
  expect(screen.queryByText(/\+\d+ XP/)).toBeNull();
});

test('a missed day can be filled in, and the future can’t be opened', async () => {
  const storage = fakeStorage(saved);
  open(storage, `/diary/${addDays(today, 1)}`);
  await heading('Diary');
  expect(screen.getByRole('heading', { name: 'Today' })).toBeTruthy();
  expect((screen.getByRole('button', { name: 'Day after' }) as HTMLButtonElement).disabled).toBe(true);

  press('Day before');
  await screen.findByRole('heading', { name: 'Yesterday' });
  follow('Add food to breakfast');
  type('Search foods', 'apple');
  press(/^Apple\d/);
  press('Add to breakfast');
  await screen.findByRole('heading', { name: 'Yesterday' });
  expect(storage.putItems.mock.calls[0]![1].date).toBe(yesterday);
});

test('a new goal counts today, but earlier days keep theirs', async () => {
  const items = [logged({ date: yesterday }), logged({ date: today })];
  const days = [
    { date: yesterday, goalKcal: 2000 },
    { date: today, goalKcal: 2770 },
  ];
  const storage = fakeStorage(saved, { items, days });
  open(storage, '/me');
  await heading('Me');
  press('Edit details');
  type('Weight', '92');
  press('Save changes');
  await heading('Me');
  follow('Diary');
  expect(await screen.findByText(/of 2,930 kcal/)).toBeTruthy();
  press('Day before');
  expect(await screen.findByText(/of 2,000 kcal/)).toBeTruthy();
  expect(storage.putDay.mock.calls).toEqual([[{ date: today, goalKcal: 2930 }]]);
});

test('correcting or deleting a saved food leaves logged days alone', async () => {
  const storage = fakeStorage(saved, { items: [logged({ date: today, food: mine })], foods: [mine] });
  open(storage, '/me');
  await heading('Me');
  follow('My foods');
  press(/^My biscuits/);
  type('Calories', '500');
  press('Save food');
  await heading('My foods');
  expect(screen.getByText('500 kcal')).toBeTruthy();
  press(/^My biscuits/);
  press('Delete this food');
  expect(await screen.findByText(/only type a label once/)).toBeTruthy();
  press(/Back/);
  follow('Diary');
  await heading('Diary');
  expect(meal('Lunch').getByText('My biscuits')).toBeTruthy();
  expect(dayTotal()).toContain('130 of');
});

test('the diary moves on when the app stays open past midnight', async () => {
  const storage = fakeStorage(saved, { items: [logged({ date: today })] });
  open(storage, '/diary');
  await heading('Diary');
  expect(dayTotal()).toContain('130 of');
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 86_400_000 });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  expect(dayTotal()).toContain('0 of');
});
