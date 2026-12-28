import { describe, expect, test } from 'vitest';
import { type CalorieInputs, calculateTarget } from './calorie';

const YEAR = 2026;
const man: CalorieInputs = {
  sex: 'male',
  birthYear: YEAR - 30,
  heightCm: 178,
  weightKg: 82,
  activity: 'moderate',
  goalType: 'maintain',
  weeklyRateKg: 0.5,
  manualGoalKcal: null,
};
const woman: CalorieInputs = {
  sex: 'female',
  birthYear: YEAR - 25,
  heightCm: 163,
  weightKg: 64,
  activity: 'light',
  goalType: 'lose',
  weeklyRateKg: 0.75,
  manualGoalKcal: null,
};

describe('calculateTarget', () => {
  // Worked by hand: 820 + 1112.5 - 150 + 5 = 1787.5, times 1.55 = 2770.625
  test('maintaining uses what the body burns, and ignores the weekly rate', () => {
    const target = calculateTarget(man, YEAR);
    expect(target.bmr).toBeCloseTo(1787.5);
    expect(target.tdee).toBeCloseTo(2770.625);
    expect(target.goalKcal).toBe(2770);
    expect(target.floorApplied).toBe(false);
  });

  test('losing 0.5 kg a week takes 550 kcal off, gaining adds it', () => {
    expect(calculateTarget({ ...man, goalType: 'lose' }, YEAR).goalKcal).toBe(2220);
    expect(calculateTarget({ ...man, goalType: 'gain' }, YEAR).goalKcal).toBe(3320);
  });

  // Worked by hand: 1372.75 * 1.375 - 825 = 1062.5, under the floor
  test('the calculated goal stops at the floor', () => {
    const target = calculateTarget(woman, YEAR);
    expect(target.goalKcal).toBe(1200);
    expect(target.floorApplied).toBe(true);
    const smallMan = { ...woman, sex: 'male' as const, activity: 'sedentary' as const };
    expect(calculateTarget(smallMan, YEAR).goalKcal).toBe(1500);
  });

  test('matches the original imperial example: 70 in, 180 lb', () => {
    const target = calculateTarget({ ...man, heightCm: 70 * 2.54, weightKg: 180 * 0.45359237 }, YEAR);
    expect(Math.round(target.tdee)).toBe(2763);
    expect(target.goalKcal).toBe(2760);
  });

  test('your own number wins, and is flagged when it is under the floor', () => {
    const low = calculateTarget({ ...woman, manualGoalKcal: 1100 }, YEAR);
    expect(low).toMatchObject({ goalKcal: 1100, calculatedKcal: 1200, manualBelowFloor: true });
    expect(calculateTarget({ ...woman, manualGoalKcal: 1200 }, YEAR).manualBelowFloor).toBe(false);
  });
});
