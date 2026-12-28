import Dexie, { type Table } from 'dexie';
import { earnedBonuses } from '../logic/game';
import type { Day, Food, MealItem, Profile, StreakBonus, Unlock } from '../logic/types';
import type { Storage } from './storage';

/** There is only ever one profile, so it always has the same key. */
const PROFILE_KEY = 'me';

class LevelUpDatabase extends Dexie {
  profile!: Table<Profile, string>;
  items!: Table<MealItem, string>;
  days!: Table<Day, string>;
  foods!: Table<Food, string>;
  bonuses!: Table<StreakBonus, [string, number]>;
  unlocks!: Table<Unlock, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({ profile: '' });
    this.version(2).stores({ profile: '', items: 'id', days: 'date', foods: 'id' });
    // Streaks from before bonuses existed still earn them.
    this.version(3)
      .stores({ bonuses: '[date+days]' })
      .upgrade(async (tx) => {
        const items: MealItem[] = await tx.table('items').toArray();
        await tx.table('bonuses').bulkPut(earnedBonuses(items, []));
      });
    this.version(4).stores({ unlocks: 'id' });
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
      const [items, days, foods, bonuses, unlocks] = await Promise.all([
        db.items.toArray(),
        db.days.toArray(),
        db.foods.toArray(),
        db.bonuses.toArray(),
        db.unlocks.toArray(),
      ]);
      return { items, days, foods, bonuses, unlocks };
    },
    async putItems(items, day, bonuses) {
      await db.transaction('rw', db.items, db.days, db.bonuses, async () => {
        await db.days.put(day);
        await db.items.bulkPut(items);
        await db.bonuses.bulkPut(bonuses);
      });
    },
    async deleteItem(id) {
      await db.items.delete(id);
    },
    async putDay(day) {
      await db.days.put(day);
    },
    async putUnlocks(unlocks) {
      await db.unlocks.bulkPut(unlocks);
    },
    async putFood(food) {
      await db.foods.put(food);
    },
    async deleteFood(id) {
      await db.foods.delete(id);
    },
  };
}
