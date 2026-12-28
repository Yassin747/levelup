import type { Day, Food, FoodLog, MealItem, Profile, StreakBonus, Unlock, WeighIn, Workout } from '../logic/types';

/** Everything the screens may ask of storage. An online backup can sit behind this later. */
export interface Storage {
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  loadLog(): Promise<FoodLog>;
  /** Saves logged foods, their day and any bonuses they earned together, so none can exist without the others. */
  putItems(items: MealItem[], day: Day, bonuses: StreakBonus[]): Promise<void>;
  deleteItem(id: string): Promise<void>;
  putDay(day: Day): Promise<void>;
  putUnlocks(unlocks: Unlock[]): Promise<void>;
  putWorkout(workout: Workout): Promise<void>;
  deleteWorkout(id: string): Promise<void>;
  putWeighIns(weighIns: WeighIn[]): Promise<void>;
  deleteWeighIn(date: string): Promise<void>;
  putFood(food: Food): Promise<void>;
  deleteFood(id: string): Promise<void>;
  /** Swaps everything for a restored copy, or changes nothing if that fails. */
  replaceAll(profile: Profile, log: FoodLog): Promise<void>;
}
