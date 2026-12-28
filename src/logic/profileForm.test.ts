import { expect, test } from 'vitest';
import { localDate } from './dates';
import { draftFromProfile, emptyDraft, parseNumber, type ProfileDraft, readDraft } from './profileForm';

const YEAR = 2026;
const filled: ProfileDraft = {
  ...emptyDraft,
  sex: 'male',
  birthYear: '1996',
  heightCm: '178',
  weightKg: '82.5',
  activity: 'light',
  goalType: 'lose',
};

test.each([
  ['82.5', 82.5],
  ['82,5', 82.5],
  [' 82 ', 82],
  ['٨٢٫٥', 82.5],
  ['', null],
  ['8 2', null],
  ['-5', null],
  ['1.2.3', null],
])('parseNumber(%j) is %j', (text, expected) => {
  expect(parseNumber(text)).toBe(expected);
});

test('an empty form reports every missing answer', () => {
  const { inputs, errors } = readDraft(emptyDraft, YEAR);
  expect(inputs).toBeNull();
  expect(Object.keys(errors).sort()).toEqual(
    ['activity', 'birthYear', 'goalType', 'heightCm', 'sex', 'weightKg'].sort(),
  );
});

test('a complete form becomes calculator inputs', () => {
  expect(readDraft(filled, YEAR)).toEqual({
    errors: {},
    inputs: {
      sex: 'male',
      birthYear: 1996,
      heightCm: 178,
      weightKg: 82.5,
      activity: 'light',
      goalType: 'lose',
      weeklyRateKg: 0.5,
      manualGoalKcal: null,
    },
  });
});

test.each([
  ['birthYear', '96'],
  ['birthYear', '2030'],
  ['birthYear', '2010'],
  ['heightCm', '1.78'],
  ['heightCm', '231'],
  ['weightKg', '34'],
] as const)('rejects %s of %s', (field, value) => {
  expect(Object.keys(readDraft({ ...filled, [field]: value }, YEAR).errors)).toEqual([field]);
});

test('18 is old enough, 17 is not', () => {
  expect(readDraft({ ...filled, birthYear: '2008' }, YEAR).errors.birthYear).toBeUndefined();
  expect(readDraft({ ...filled, birthYear: '2009' }, YEAR).errors.birthYear).toBeDefined();
});

test('your own goal is only checked while it is switched on', () => {
  expect(readDraft({ ...filled, ownGoalKcal: '5' }, YEAR).inputs?.manualGoalKcal).toBeNull();
  expect(readDraft({ ...filled, useOwnGoal: true }, YEAR).errors.ownGoalKcal).toBeDefined();
  expect(readDraft({ ...filled, useOwnGoal: true, ownGoalKcal: '2100' }, YEAR).inputs?.manualGoalKcal).toBe(2100);
});

test('a saved profile fills the form back in', () => {
  const draft = { ...filled, useOwnGoal: true, ownGoalKcal: '2100' };
  const profile = { ...readDraft(draft, YEAR).inputs!, createdOn: '2026-01-05' };
  expect(draftFromProfile(profile)).toEqual(draft);
});

test('localDate uses the local calendar', () => {
  expect(localDate(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
});
