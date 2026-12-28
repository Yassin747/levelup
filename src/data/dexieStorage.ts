import Dexie, { type Table } from 'dexie';
import type { Profile } from '../logic/types';
import type { Storage } from './storage';

/** There is only ever one profile, so it always has the same key. */
const PROFILE_KEY = 'me';

class LevelUpDatabase extends Dexie {
  profile!: Table<Profile, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({ profile: '' });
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
  };
}
