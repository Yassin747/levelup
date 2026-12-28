/** Every number that shapes the game or the calorie goal lives here. */

export const activityFactors = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
} as const;

export const weeklyRatesKg = [0.25, 0.5, 0.75] as const;

/** About 7,700 kcal per kg of body weight, spread over 7 days. */
export const kcalPerDayPerWeeklyKg = 1100;

/** The calculated goal never goes below these. */
export const goalFloorKcal = { female: 1200, male: 1500 } as const;

export const goalRoundingKcal = 10;

/** The formula is made for adults. */
export const profileLimits = {
  age: { min: 18, max: 100 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 300 },
  manualGoalKcal: { min: 800, max: 6000 },
} as const;
