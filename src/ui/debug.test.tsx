import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { yardItems } from '../config/backyard';
import { trophies } from '../config/trophies';
import { atLevel, brandNew, withEverything } from '../logic/debug';
import { levelFor, xpFrom } from '../logic/game';
import { emptyLog } from '../logic/types';
import { fakeStorage, follow, heading, open, press, saved, type } from './testApp';

afterEach(cleanup);

const today = '2026-03-10';
const unlocks = [{ id: 'setup_complete', date: '2026-01-05' }];

async function start() {
  const storage = fakeStorage(saved, { unlocks });
  open(storage, '/me');
  await heading('Me');
  press('Data');
  follow('Debug menu');
  await heading('Debug menu');
  type('Password', '1234');
  press('Start test mode');
  await screen.findByRole('group', { name: 'Test mode' });
  return storage;
}

function expectNothingSaved(storage: ReturnType<typeof fakeStorage>) {
  const { loadProfile: _, loadLog: __, ...writes } = storage;
  for (const write of Object.values(writes)) expect(write).not.toHaveBeenCalled();
}

test('a wrong password keeps the menu closed', async () => {
  open(fakeStorage(saved, { unlocks }), '/debug');
  await heading('Debug menu');
  type('Password', '4321');
  press('Start test mode');
  expect(screen.getByRole('alert').textContent).toContain('isn’t the password');
  expect(screen.queryByRole('button', { name: 'Level up' })).toBeNull();
});

test('nothing done in test mode is saved, and leaving brings the real data back', async () => {
  const storage = await start();
  press('Level up');
  await screen.findByRole('heading', { name: 'Level 2' });
  press('Unlock all');
  await screen.findByRole('heading', { name: 'Level 12' });
  expect(screen.getByRole('img', { name: /golden statue/ })).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Most muscular'));
  await waitFor(() => expect((screen.getByLabelText('Most muscular') as HTMLInputElement).checked).toBe(true));
  press('Brand new');
  await screen.findByRole('heading', { name: 'Level 1' });
  press('Gold');
  expect(within(await screen.findByRole('dialog')).getByText('Week Warrior')).toBeTruthy();
  press('Nice!');
  expect(screen.getByRole('img', { name: /fairy lights/ })).toBeTruthy();

  press('Exit');
  await heading('Home');
  expect(screen.queryByRole('group', { name: 'Test mode' })).toBeNull();
  expect(screen.getByRole('img', { name: 'You in your backyard.' })).toBeTruthy();
  expectNothingSaved(storage);
});

test('shows the result of a made-up day', async () => {
  const storage = await start();
  press('On target');
  expect(await screen.findByText('On target!')).toBeTruthy();
  expectNothingSaved(storage);
});

test('copies can’t be saved or restored in test mode', async () => {
  await start();
  press(/Back/);
  await heading('Me');
  press('Data');
  expect(screen.queryByRole('button', { name: 'Save a copy' })).toBeNull();
  expect(screen.queryByLabelText('Restore from a file')).toBeNull();
});

test('levels can be set up and down', () => {
  const level = (log: typeof emptyLog) => levelFor(xpFrom(log)).level;
  expect(level(atLevel(emptyLog, 9, today))).toBe(9);
  expect(level(atLevel(atLevel(emptyLog, 9, today), 3, today))).toBe(3);
  expect(xpFrom(brandNew(today))).toBe(0);
  const all = withEverything(emptyLog, today);
  expect(all.unlocks).toHaveLength(trophies.length);
  expect(level(all)).toBeGreaterThanOrEqual(Math.max(...yardItems.map(({ needs }) => ('level' in needs ? needs.level : 0))));
});
