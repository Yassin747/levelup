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

/** XP for logging meals. The first food in a meal earns it; more foods in the same meal don't. */
export const mealXp = { logged: 2, proteinBonus: 2, proteinBonusFromG: 25 } as const;

/** Limits that catch typing mistakes, not eating habits. */
export const foodLimits = {
  kcal: { min: 0, max: 10000 },
  macroG: { min: 0, max: 1000 },
  amount: { min: 0.01, max: 10000 },
  portionQty: { min: 1, max: 5000 },
} as const;
