import type { Stats } from '../logic/trophies';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';

export const trophyXp: Record<Tier, number> = { bronze: 25, silver: 50, gold: 100, platinum: 250 };

export interface Trophy {
  id: string;
  tier: Tier;
  name: string;
  text: string;
  /** Unlocks when this number reaches the target. */
  stat: keyof Stats;
  target: number;
  /** Shown as ??? until it is unlocked. */
  hidden?: boolean;
}

/** Unlocks are saved by id, so never rename an id. Platinums are rare hunts of their own, not a prize for the rest. */
export const trophies: readonly Trophy[] = [
  { id: 'first_bite', tier: 'bronze', name: 'First Bite', text: 'Log your first meal.', stat: 'meals', target: 1 },
  { id: 'setup_complete', tier: 'bronze', name: 'Setup Complete', text: 'Set your daily goal.', stat: 'setup', target: 1 },
  { id: 'full_plate', tier: 'bronze', name: 'Full Plate', text: 'Log all four meals in one day.', stat: 'fullPlates', target: 1 },
  { id: 'home_recipe', tier: 'bronze', name: 'House Special', text: 'Save a food of your own.', stat: 'ownFoods', target: 1 },
  { id: 'beep', tier: 'bronze', name: 'Beep!', text: 'Log a food with a barcode.', stat: 'barcodes', target: 1 },
  { id: 'eating_out', tier: 'bronze', name: 'Table for One', text: 'Log something from a restaurant chain.', stat: 'chains', target: 1 },
  { id: 'first_rep', tier: 'bronze', name: 'First Rep', text: 'Log a workout.', stat: 'workoutDays', target: 1 },
  { id: 'on_the_scale', tier: 'bronze', name: 'On the Scale', text: 'Weigh in.', stat: 'weighIns', target: 1 },
  { id: 'better_late', tier: 'bronze', name: 'Better Late Than Never', text: 'Add food to a day that has already passed.', stat: 'lateAdds', target: 1, hidden: true },
  { id: 'midnight_snack', tier: 'bronze', name: 'Midnight Snack', text: 'Log a snack between midnight and 4 in the morning.', stat: 'nightSnacks', target: 1, hidden: true },

  { id: 'three_peat', tier: 'silver', name: 'Three-Peat', text: 'Log 3 days in a row.', stat: 'bestStreak', target: 3 },
  { id: 'in_the_zone', tier: 'silver', name: 'In the Zone', text: 'Finish a day on target.', stat: 'targetDays', target: 1 },
  { id: 'protein_pusher', tier: 'silver', name: 'Protein Pusher', text: 'Log 10 meals with at least 25 g of protein.', stat: 'proteinMeals', target: 10 },
  { id: 'regular', tier: 'silver', name: 'The Regular', text: 'Log 30 days in total.', stat: 'loggedDays', target: 30 },
  { id: 'taste_tester', tier: 'silver', name: 'Taste Tester', text: 'Log 50 different foods.', stat: 'differentFoods', target: 50 },
  { id: 'food_court', tier: 'silver', name: 'Food Court', text: 'Log food from 5 different restaurant chains.', stat: 'chains', target: 5 },
  { id: 'warmed_up', tier: 'silver', name: 'Warmed Up', text: 'Work out on 10 days.', stat: 'workoutDays', target: 10 },
  { id: 'new_best', tier: 'silver', name: 'New Best', text: 'Lift heavier than ever before on an exercise.', stat: 'newBests', target: 1 },
  { id: 'back_in_the_game', tier: 'silver', name: 'Back in the Game', text: 'Return after at least 5 days away.', stat: 'comebacks', target: 1, hidden: true },
  { id: 'dead_centre', tier: 'silver', name: 'Dead Centre', text: 'Finish a day within 5 kcal of your goal.', stat: 'deadCentre', target: 1, hidden: true },

  { id: 'week_warrior', tier: 'gold', name: 'Week Warrior', text: 'Log 7 days in a row.', stat: 'bestStreak', target: 7 },
  { id: 'bullseye', tier: 'gold', name: 'Bullseye', text: 'Finish 3 days in a row on target.', stat: 'targetRun', target: 3 },
  { id: 'level_5', tier: 'gold', name: 'High Five', text: 'Reach level 5.', stat: 'level', target: 5 },
  { id: 'level_10', tier: 'gold', name: 'Double Digits', text: 'Reach level 10.', stat: 'level', target: 10 },
  { id: 'full_month', tier: 'gold', name: 'Full Month', text: 'Log 30 days in a row.', stat: 'bestStreak', target: 30 },
  { id: 'sharpshooter', tier: 'gold', name: 'Sharpshooter', text: 'Finish 25 days on target.', stat: 'targetDays', target: 25 },
  { id: 'protein_machine', tier: 'gold', name: 'Protein Machine', text: 'Log 100 meals with at least 25 g of protein.', stat: 'proteinMeals', target: 100 },
  { id: 'gym_month', tier: 'gold', name: 'Month of Iron', text: 'Work out at least twice a week, 4 weeks in a row.', stat: 'gymWeeks', target: 4 },
  { id: 'fifty_workouts', tier: 'gold', name: 'Half a Hundred', text: 'Work out on 50 days.', stat: 'workoutDays', target: 50 },
  { id: 'check_in', tier: 'gold', name: 'Steady Check', text: 'Weigh in during 12 different weeks.', stat: 'weighWeeks', target: 12 },
  { id: 'triple_digits', tier: 'gold', name: 'Triple Digits', text: 'Lift 100 kg.', stat: 'heaviestKg', target: 100, hidden: true },
  { id: 'perfect_week', tier: 'gold', name: 'Perfect Week', text: 'Finish 7 days in a row on target.', stat: 'targetRun', target: 7, hidden: true },

  { id: 'unbroken', tier: 'platinum', name: 'Unbroken', text: 'Log 180 days in a row.', stat: 'bestStreak', target: 180 },
  { id: 'thousand_meals', tier: 'platinum', name: 'A Thousand Plates', text: 'Log 1,000 meals.', stat: 'meals', target: 1000 },
  { id: 'marksman', tier: 'platinum', name: 'Marksman', text: 'Finish 150 days on target.', stat: 'targetDays', target: 150 },
  { id: 'iron_year', tier: 'platinum', name: 'Forged', text: 'Work out on 150 days.', stat: 'workoutDays', target: 150 },
  { id: 'half_year_iron', tier: 'platinum', name: 'Iron Season', text: 'Work out at least 3 times a week, 26 weeks in a row.', stat: 'hardWeeks', target: 26 },
  { id: 'flawless', tier: 'platinum', name: 'Flawless', text: 'Finish 21 days in a row on target. One miss starts it over.', stat: 'targetRun', target: 21 },
];
