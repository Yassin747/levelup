import type { Day, Food, FoodLog, MealItem, Profile } from '../logic/types';

/** Everything the screens may ask of storage. An online backup can sit behind this later. */
export interface Storage {
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  loadLog(): Promise<FoodLog>;
  /** Saves logged foods and their day together, so neither can exist without the other. */
  putItems(items: MealItem[], day: Day): Promise<void>;
  deleteItem(id: string): Promise<void>;
  putDay(day: Day): Promise<void>;
  putFood(food: Food): Promise<void>;
  deleteFood(id: string): Promise<void>;
}
