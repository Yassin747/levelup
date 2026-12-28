import type { Profile } from '../logic/types';

/** Everything the screens may ask of storage. An online backup can sit behind this later. */
export interface Storage {
  loadProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
}
