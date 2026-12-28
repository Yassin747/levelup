import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { makeBackup } from '../logic/backup';
import { emptyLog } from '../logic/types';
import { fakeStorage, heading, open, press, saved } from './testApp';

vi.mock('../config/trophies', () => ({ trophies: [], trophyXp: {} }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const copy = makeBackup({ ...saved, weightKg: 92 }, { ...emptyLog, weighIns: [{ date: '2026-03-10', kg: 92 }] }, '2026-03-11');
const choose = (text: string) =>
  fireEvent.change(screen.getByLabelText('Restore from a file'), { target: { files: [new File([text], 'copy.json')] } });

test('restoring asks first, then shows the restored data', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/me');
  await heading('Me');
  press('Data');
  choose(copy);
  expect(await screen.findByText(/replaces everything/)).toBeTruthy();
  press('Cancel');
  expect(storage.replaceAll).not.toHaveBeenCalled();

  choose(copy);
  await screen.findByText(/replaces everything/);

  press('Replace and restore');
  await screen.findByText('2,930 kcal');
  expect(storage.replaceAll).toHaveBeenCalledTimes(1);
});

test('a wrong file is refused and changes nothing', async () => {
  const storage = fakeStorage(saved);
  open(storage, '/me');
  await heading('Me');
  press('Data');
  choose('{"hello": 1}');
  expect((await screen.findByRole('alert')).textContent).toContain('isn’t a LevelUp copy');
  expect(storage.replaceAll).not.toHaveBeenCalled();
});

test('a new phone can start from a copy', async () => {
  const storage = fakeStorage(null);
  open(storage);
  await heading('Welcome to LevelUp');
  choose(copy);

  fireEvent.click(await screen.findByRole('button', { name: 'Restore' }));
  await heading('Home');
});

test('saving a copy hands the file to the phone', async () => {
  const share = vi.fn(async (_: { files: File[] }) => {});
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { share, canShare: () => true }));
  open(fakeStorage(saved), '/me');
  await heading('Me');
  press('Data');
  press('Save a copy');
  const file = share.mock.calls[0]![0].files[0]!;
  expect(file.name).toMatch(/^levelup-\d{4}-\d{2}-\d{2}\.json$/);
  expect(JSON.parse(await file.text()).profile.weightKg).toBe(82);
});
