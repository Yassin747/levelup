import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { openFoodFacts, type ProductSource } from '../data/openFoodFacts';
import type { Storage } from '../data/storage';
import type { Backup } from '../logic/backup';
import { calculateTarget } from '../logic/calorie';
import { namesForLevels } from '../logic/backyard';
import { forgetful } from '../logic/debug';
import { isDate, localDate } from '../logic/dates';
import { levelFor, unfinishedDays } from '../logic/game';
import { emptyLog, type FoodLog, type MealItem, type MealSlot, mealSlots, type Profile } from '../logic/types';
import { AddFoodScreen } from './AddFoodScreen';
import { AmountForm } from './AmountForm';
import { Confetti } from './Confetti';
import { CopyMealScreen } from './CopyMealScreen';
import { DebugLock, DebugScreen } from './DebugScreen';
import { DiaryScreen } from './DiaryScreen';
import { HomeScreen } from './HomeScreen';
import { MeScreen } from './MeScreen';
import { MyFoodsScreen } from './MyFoodsScreen';
import { PixelIcon } from './PixelIcon';
import { ProfileForm } from './ProfileForm';
import { ResultScreen } from './ResultScreen';
import { RestoreFile } from './RestoreFile';
import { ScreenHeader } from './ScreenHeader';
import { tabs } from './tabs';
import { YardScreen } from './YardScreen';
import { TopBar } from './TopBar';
import { TrophiesScreen } from './TrophiesScreen';
import { TrophyPopup } from './TrophyPopup';
import { type Log, useLog } from './useLog';
import { WeightForm } from './WeightForm';
import { WorkoutForm } from './WorkoutForm';
import { useToday } from './useToday';
import { useTopColor } from './useTopColor';

type LoadState = 'loading' | 'ready' | 'failed';

interface AppProps {
  storage: Storage;
  products?: ProductSource;
}

export function App({ storage, products = openFoodFacts }: AppProps) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [foodLog, setFoodLog] = useState<FoodLog>(emptyLog);

  // A restored copy starts the game over with other data.
  const [restores, setRestores] = useState(0);

  // Test mode plays on a copy. The real data waits in storage, untouched, until it ends.
  const [test, setTest] = useState<{ storage: Storage; profile: Profile; foodLog: FoodLog } | null>(null);

  const load = useCallback(() => {
    Promise.all([storage.loadProfile(), storage.loadLog()]).then(
      ([savedProfile, savedLog]) => {
        setProfile(savedProfile);
        setFoodLog(savedLog);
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

  async function restore(backup: Backup) {
    await storage.replaceAll(backup.profile, backup.log);
    setFoodLog(backup.log);
    setProfile(backup.profile);
    setRestores((count) => count + 1);
  }

  function stopTest() {
    setTest(null);
    setLoadState('loading');
    load();
  }

  if (loadState === 'loading') return null;
  if (loadState === 'failed') {
    return (
      <main className="app screen">
        <TopColor />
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
        <TopColor />
        <ProfileForm
          title="Welcome to LevelUp"
          intro="A few details set your daily calorie goal. They stay on this phone."
          saveLabel="Save and start"
          profile={null}
          onSave={save}
        />
        <div className="backup">
          <p>Used LevelUp before? Bring back a copy you saved.</p>
          <RestoreFile today={localDate(new Date())} replaces={false} onRestore={restore} />
        </div>
      </main>
    );
  }

  if (test) {
    return (
      <Game
        key="test"
        storage={test.storage}
        products={products}
        profile={test.profile}
        foodLog={test.foodLog}
        onSaveProfile={async (next) => setTest({ ...test, profile: next })}
        onRestore={async () => {}}
        onStopTest={stopTest}
      />
    );
  }

  return (
    <Game
      key={restores}
      storage={storage}
      products={products}
      profile={profile}
      foodLog={foodLog}
      onSaveProfile={save}
      onRestore={restore}
      onStartTest={(log) => setTest({ storage: forgetful(), profile, foodLog: log })}
    />
  );
}

interface GameProps {
  storage: Storage;
  products: ProductSource;
  profile: Profile;
  foodLog: FoodLog;
  onSaveProfile: (profile: Profile) => Promise<void>;
  onRestore: (backup: Backup) => Promise<void>;
  onStartTest?: (log: FoodLog) => void;
  /** Only there in test mode. */
  onStopTest?: () => void;
}

const goalOf = (profile: Profile) => calculateTarget(profile, new Date().getFullYear()).goalKcal;

function Game(props: GameProps) {
  const { storage, products, profile, foodLog, onSaveProfile, onRestore, onStartTest, onStopTest } = props;
  const testing = onStopTest !== undefined;
  const navigate = useNavigate();
  const today = useToday();
  const log = useLog(storage, foodLog, goalOf(profile), today);

  // The character celebrates a new level or trophy the next time Home is in view.
  const [cheering, setCheering] = useState(false);
  const cheer = useCallback(() => setCheering(true), []);

  // The next day's result takes the place of Home until the player has seen it.
  const [waiting] = unfinishedDays(log, today);

  async function saveProfile(edited: Profile) {
    // The details form knows nothing about the look.
    const next = { ...profile, ...edited };
    await onSaveProfile(next);
    await log.setGoalFrom(today, goalOf(next));
    if (next.weightKg !== profile.weightKg) await saveWeighIn(today, next.weightKg);
  }

  /** The first weigh-in also records the weight from the day the player started, to compare with. */
  const saveWeighIn = (date: string, kg: number) =>
    log.saveWeighIns([
      ...(log.weighIns.length === 0 && profile.createdOn < date
        ? [{ date: profile.createdOn, kg: profile.weightKg }]
        : []),
      { date, kg },
    ]);

  /** The latest weigh-in is the player's weight, so it moves the goal too. */
  async function weighIn(date: string, kg: number) {
    await saveWeighIn(date, kg);
    if (kg === profile.weightKg || log.weighIns.some((entry) => entry.date > date)) return;
    const next = { ...profile, weightKg: kg };
    await onSaveProfile(next);
    await log.setGoalFrom(today, goalOf(next));
  }

  return (
    <div className="app">
      <Routes>
        {waiting && (
          <Route element={<FullScreen key={waiting} />}>
            <Route path="/" element={<DayResult log={log} date={waiting} today={today} />} />
          </Route>
        )}
        <Route element={<Tabs log={log} today={today} />}>
          {!waiting && <Route path="/" element={
            <HomeScreen
              log={log}
              profile={profile}
              today={today}
              cheering={cheering && log.justUnlocked.length === 0}
              onCheered={() => setCheering(false)}
            />
          } />}
          <Route path="/diary" element={<DiaryScreen log={log} date={today} today={today} />} />
          <Route path="/diary/:date" element={<PastDay log={log} today={today} />} />
          <Route path="/trophies" element={<TrophiesScreen log={log} today={today} />} />
          <Route path="/me" element={<MeScreen profile={profile} log={log} today={today} testing={testing} onSave={saveProfile} onRestore={onRestore} />} />
        </Route>
        <Route element={<FullScreen />}>
          <Route path="/add/:date/:slot" element={<MealRoute log={log} products={products} today={today} action="add" />} />
          <Route path="/copy/:date/:slot" element={<MealRoute log={log} products={products} today={today} action="copy" />} />
          <Route path="/item/:id" element={<ItemRoute log={log} today={today} />} />
          <Route path="/result/:date" element={<ResultRoute log={log} today={today} />} />
          <Route path="/workout/:date/:id" element={<WorkoutRoute log={log} today={today} />} />
          <Route
            path="/weight/:date"
            element={<WeightRoute log={log} today={today} currentKg={profile.weightKg} onSave={weighIn} />}
          />
          <Route
            path="/yard"
            element={
              <YardRoute
                log={log}
                profile={profile}
                today={today}
                onChange={(look) => onSaveProfile({ ...profile, look })}
              />
            }
          />
          <Route
            path="/debug"
            element={
              testing ? (
                <DebugScreen
                  log={log}
                  profile={profile}
                  today={today}
                  cheering={cheering && log.justUnlocked.length === 0}
                  onCheer={cheer}
                  onCheered={() => setCheering(false)}
                  onChangeProfile={(next) => void onSaveProfile(next)}
                  onResult={(date) => navigate(`/result/${date}`)}
                  onLook={() => navigate('/yard')}
                  onBack={() => navigate('/me', { replace: true })}
                />
              ) : (
                <DebugLock onOpen={() => onStartTest?.(log)} onBack={() => navigate('/me', { replace: true })} />
              )
            }
          />
          <Route path="/foods" element={<FoodsRoute log={log} />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {testing && (
        <div className="test-bar" role="group" aria-label="Test mode">
          <p>Test mode. Nothing is saved.</p>
          <Link to="/debug">Menu</Link>
          <button
            type="button"
            onClick={() => {
              navigate('/', { replace: true });
              onStopTest();
            }}
          >
            Exit
          </button>
        </div>
      )}
      {log.justUnlocked.length > 0 && (
        <TrophyPopup
          trophies={log.justUnlocked}
          onClose={() => {
            log.clearJustUnlocked();
            cheer();
          }}
        />
      )}
      <XpToast xp={log.xp} onLevelUp={cheer} />
    </div>
  );
}

function Tabs({ log, today }: RouteProps) {
  useTopColor('bar');
  const screen = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    if (screen.current) screen.current.scrollTop = 0;
  }, [pathname]);
  return (
    <>
      <TopBar log={log} today={today} />
      <main ref={screen} className="screen">
        <Outlet />
      </main>
      <nav className="tab-bar" aria-label="Main">
        {tabs.map((tab) => (
          <NavLink key={tab.path} to={tab.path} end={tab.path === '/'} className="tab">
            <PixelIcon rows={tab.icon} />
            {tab.name}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

/** For pages that start with the app's own background. */
function TopColor() {
  useTopColor('background');
  return null;
}

function FullScreen() {
  useTopColor('background');
  return (
    <main className="screen full">
      <Outlet />
    </main>
  );
}

interface RouteProps {
  log: Log;
  today: string;
}

const dayPath = (date: string, today: string) => (date === today ? '/diary' : `/diary/${date}`);
const isLoggable = (date: string | undefined, today: string): date is string =>
  date !== undefined && isDate(date) && date <= today;

function PastDay({ log, today }: RouteProps) {
  const { date } = useParams();
  if (!isLoggable(date, today) || date === today) return <Navigate to="/diary" replace />;
  return <DiaryScreen log={log} date={date} today={today} />;
}

function ResultRoute({ log, today }: RouteProps) {
  const { date } = useParams();
  if (!isLoggable(date, today) || !log.items.some((item) => item.date === date)) return <Navigate to="/diary" replace />;
  return <DayResult log={log} date={date} today={today} />;
}

function DayResult({ log, date, today }: RouteProps & { date: string }) {
  const navigate = useNavigate();
  return (
    <ResultScreen
      log={log}
      date={date}
      today={today}
      diaryPath={dayPath(date, today)}
      onDone={() => navigate('/', { replace: true })}
    />
  );
}

interface MealRouteProps extends RouteProps {
  products: ProductSource;
  action: 'add' | 'copy';
}

function MealRoute({ log, products, today, action }: MealRouteProps) {
  const params = useParams();
  const navigate = useNavigate();
  const { date } = params;
  const slot = params.slot as MealSlot;
  if (!isLoggable(date, today) || !mealSlots.includes(slot)) return <Navigate to="/diary" replace />;

  const toDiary = () => navigate(dayPath(date, today), { replace: true });
  async function add(foods: Parameters<Log['addFoods']>[2]) {
    await log.addFoods(date!, slot, foods);
    toDiary();
  }
  return action === 'add' ? (
    <AddFoodScreen
      log={log}
      products={products}
      slot={slot}
      today={today}
      onAdd={(food, amount) => add([{ food, ...amount }])}
      onBack={toDiary}
    />
  ) : (
    <CopyMealScreen
      items={log.items}
      date={date}
      slot={slot}
      today={today}
      onCopy={(meal) => add(meal.items)}
      onBack={toDiary}
    />
  );
}

function ItemRoute({ log, today }: RouteProps) {
  const { id } = useParams();
  const item = log.items.find((entry) => entry.id === id);
  if (!item) return <Navigate to="/diary" replace />;
  return <EditItem key={item.id} item={item} log={log} today={today} />;
}

function EditItem({ item, log, today }: RouteProps & { item: MealItem }) {
  const navigate = useNavigate();
  const toDiary = () => navigate(dayPath(item.date, today), { replace: true });
  return (
    <>
      <ScreenHeader title="Amount" onBack={toDiary} />
      <AmountForm
        food={item.food}
        initial={item}
        saveLabel="Save changes"
        onSave={async (amount) => {
          await log.changeAmount(item, amount);
          toDiary();
        }}
        onRemove={async () => {
          await log.removeItem(item);
          toDiary();
        }}
      />
    </>
  );
}

function WorkoutRoute({ log, today }: RouteProps) {
  const { date, id } = useParams();
  const navigate = useNavigate();
  const workout = log.workouts.find((entry) => entry.id === id && entry.date === date);
  if (!isLoggable(date, today) || (!workout && id !== 'new')) return <Navigate to="/diary" replace />;
  const toDiary = () => navigate(dayPath(date, today), { replace: true });
  return (
    <>
      <ScreenHeader title="Workout" onBack={toDiary} />
      <WorkoutForm
        workout={workout ?? null}
        earlier={log.workouts}
        today={today}
        onSave={async (content) => {
          await log.saveWorkout({ id: crypto.randomUUID(), date, addedAt: Date.now(), ...workout, ...content });
          toDiary();
        }}
        onRemove={
          workout &&
          (async () => {
            await log.removeWorkout(workout.id);
            toDiary();
          })
        }
      />
    </>
  );
}

interface WeightRouteProps extends RouteProps {
  currentKg: number;
  onSave: (date: string, kg: number) => Promise<void>;
}

function WeightRoute({ log, today, currentKg, onSave }: WeightRouteProps) {
  const { date } = useParams();
  const navigate = useNavigate();
  if (!isLoggable(date, today)) return <Navigate to="/diary" replace />;
  const saved = log.weighIns.find((entry) => entry.date === date);
  const toDiary = () => navigate(dayPath(date, today), { replace: true });
  return (
    <>
      <ScreenHeader title="Weight" onBack={toDiary} />
      <WeightForm
        currentKg={saved?.kg ?? currentKg}
        onSave={async (kg) => {
          await onSave(date, kg);
          toDiary();
        }}
        onRemove={
          saved &&
          (async () => {
            await log.removeWeighIn(date);
            toDiary();
          })
        }
      />
    </>
  );
}

function YardRoute(props: Omit<Parameters<typeof YardScreen>[0], 'onBack'>) {
  const navigate = useNavigate();
  return <YardScreen {...props} onBack={() => navigate('/', { replace: true })} />;
}

function FoodsRoute({ log }: { log: Log }) {
  const navigate = useNavigate();
  return <MyFoodsScreen log={log} onBack={() => navigate('/me', { replace: true })} />;
}

const TOAST_MS = 2500;

/** Celebrates XP the moment it is earned. Losing XP by removing food stays quiet. */
function XpToast({ xp, onLevelUp }: { xp: number; onLevelUp: () => void }) {
  const before = useRef(xp);
  const [gained, setGained] = useState(0);
  const [newLevel, setNewLevel] = useState<number | null>(null);
  const [newThings, setNewThings] = useState<string[]>([]);
  useEffect(() => {
    const difference = xp - before.current;
    const { level } = levelFor(xp);
    const oldLevel = levelFor(before.current).level;
    before.current = xp;
    if (difference <= 0) return;
    setGained(difference);
    setNewLevel(level > oldLevel ? level : null);
    setNewThings(namesForLevels(oldLevel, level));
    if (level > oldLevel) onLevelUp();
    const timer = setTimeout(() => setGained(0), TOAST_MS);
    return () => clearTimeout(timer);
  }, [xp, onLevelUp]);
  return (
    <div role="status" className="toast-area">
      {gained > 0 && (
        <div className="toast">
          {newLevel !== null && <Confetti />}
          {newLevel !== null && <p className="toast-level">Level {newLevel}!</p>}
          <p>+{gained} XP</p>
          {newThings.length > 0 && <p className="toast-new">New: {newThings.join(', ')}</p>}
        </div>
      )}
    </div>
  );
}
