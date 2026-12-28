import Dexie, { type Table } from 'dexie';
import type { Day, Food, MealItem, Profile } from '../logic/types';
import type { Storage } from './storage';

/** There is only ever one profile, so it always has the same key. */
const PROFILE_KEY = 'me';

class LevelUpDatabase extends Dexie {
  profile!: Table<Profile, string>;
  items!: Table<MealItem, string>;
  days!: Table<Day, string>;
  foods!: Table<Food, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({ profile: '' });
    this.version(2).stores({ profile: '', items: 'id', days: 'date', foods: 'id' });
  }
}

export function createDexieStorage(name = 'levelup'): Storage {
  const db = new LevelUpDatabase(name);
  return {
    async loadProfile() {
      return (await db.profile.get(PROFILE_KEY)) ?? null;
    },
    async saveProfile(profile) {
      await db.profile.put(profile, PROFILE_KEY);
    },
    async loadLog() {
      const [items, days, foods] = await Promise.all([
        db.items.toArray(),
        db.days.toArray(),
        db.foods.toArray(),
      ]);
      return { items, days, foods };
    },
    async putItems(items, day) {
      await db.transaction('rw', db.items, db.days, async () => {
        await db.days.put(day);
        await db.items.bulkPut(items);
      });
    },
    async deleteItem(id) {
      await db.items.delete(id);
    },
    async putDay(day) {
      await db.days.put(day);
    },
    async putFood(food) {
      await db.foods.put(food);
    },
    async deleteFood(id) {
      await db.foods.delete(id);
    },
  };
}
