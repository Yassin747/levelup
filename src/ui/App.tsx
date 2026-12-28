import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import type { Storage } from '../data/storage';
import { calculateTarget } from '../logic/calorie';
import type { Profile } from '../logic/types';
import { formatNumber } from './labels';
import { MeScreen } from './MeScreen';
import { PixelIcon } from './PixelIcon';
import { ProfileForm } from './ProfileForm';
import { tabs } from './tabs';

type LoadState = 'loading' | 'ready' | 'failed';

export function App({ storage }: { storage: Storage }) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);

  const load = useCallback(() => {
    storage.loadProfile().then(
      (saved) => {
        setProfile(saved);
        setLoadState('ready');
      },
      () => setLoadState('failed'),
    );
  }, [storage]);
  useEffect(load, [load]);

  async function save(next: Profile) {
    await storage.saveProfile(next);
    setProfile(next);
  }

  if (loadState === 'loading') return null;
  if (loadState === 'failed') {
    return (
      <main className="screen">
        <h1>LevelUp</h1>
        <p className="panel">Your saved details couldn’t be opened. Nothing was deleted.</p>
        <button type="button" className="button" onClick={load}>
          Try again
        </button>
      </main>
    );
  }
  if (!profile) {
    return (
      <main className="app screen">
        <ProfileForm
          title="Welcome to LevelUp"
          intro="A few details set your daily calorie goal. They stay on this phone."
          saveLabel="Save and start"
          profile={null}
          onSave={save}
        />
      </main>
    );
  }

  return (
    <div className="app">
      <main className="screen">
        <Routes>
          <Route path="/" element={<HomeScreen profile={profile} />} />
          <Route path="/diary" element={<ComingNext name="Diary" text="You’ll log your meals here." />} />
          <Route
            path="/trophies"
            element={<ComingNext name="Trophies" text="The trophies you earn will be on display here." />}
          />
          <Route path="/me" element={<MeScreen profile={profile} onSave={save} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tab-bar" aria-label="Main">
        {tabs.map((tab) => (
          <NavLink key={tab.path} to={tab.path} end className="tab">
            <PixelIcon rows={tab.icon} />
            {tab.name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function HomeScreen({ profile }: { profile: Profile }) {
  const { goalKcal } = calculateTarget(profile, new Date().getFullYear());
  return (
    <>
      <h1>Home</h1>
      <section className="panel goal">
        <h2>Your daily goal</h2>
        <p className="big-number">{formatNumber(goalKcal)} kcal</p>
        <p>Your level and XP will show here once you can log meals.</p>
      </section>
    </>
  );
}

function ComingNext({ name, text }: { name: string; text: string }) {
  return (
    <>
      <h1>{name}</h1>
      <p className="panel">{text}</p>
    </>
  );
}
