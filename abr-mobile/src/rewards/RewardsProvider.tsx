import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { levelIndex, NO_REWARDS, Rewards, withFinished, withReadingDay } from './rewards';

const STORAGE_KEY = 'abr_rewards';

/** Something just earned, shown briefly by RewardToast. */
export interface Earned {
  id: number;
  points: number;
  /** Index of a level just reached, or null. */
  newLevel: number | null;
}

interface RewardsContextType {
  rewards: Rewards;
  earned: Earned | null;
  recordReading: () => void;
  recordFinished: (episodeId: string) => void;
  resetRewards: () => Promise<void>;
}

const RewardsContext = createContext<RewardsContextType | null>(null);

export const useRewards = () => {
  const context = useContext(RewardsContext);
  if (!context) throw new Error('useRewards needs a RewardsProvider');
  return context;
};

/** Points, streak and level. Kept on the phone only, so they need no account. */
export function RewardsProvider({ children }: { children: ReactNode }) {
  const [rewards, setRewards] = useState(NO_REWARDS);
  const [earned, setEarned] = useState<Earned | null>(null);
  const latest = useRef(NO_REWARDS);
  const loading = useRef<Promise<void> | null>(null);

  const load = useCallback(() => {
    loading.current ??= AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved) latest.current = { ...NO_REWARDS, ...JSON.parse(saved) };
        setRewards(latest.current);
      })
      .catch(() => {});
    return loading.current;
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (change: (rewards: Rewards) => Rewards) => {
      await load(); // so an early award is not lost under the saved state
      const before = latest.current;
      const after = change(before);
      if (after === before) return;
      latest.current = after;
      setRewards(after);
      const level = levelIndex(after.points);
      setEarned((previous) => ({
        id: (previous?.id ?? 0) + 1,
        points: after.points - before.points,
        newLevel: level > levelIndex(before.points) ? level : null,
      }));
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(after)).catch(() => {});
    },
    [load]
  );

  const recordReading = useCallback(() => {
    update(withReadingDay);
  }, [update]);
  const recordFinished = useCallback(
    (episodeId: string) => {
      update((current) => withFinished(current, episodeId));
    },
    [update]
  );
  const resetRewards = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    latest.current = NO_REWARDS;
    setRewards(NO_REWARDS);
  }, []);

  const value = useMemo(
    () => ({ rewards, earned, recordReading, recordFinished, resetRewards }),
    [rewards, earned, recordReading, recordFinished, resetRewards]
  );
  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}

const READING_AFTER_MS = 8000;

/** Gives the points for reading. Opening a page and leaving at once earns nothing. */
export const useReadingRewards = (episodeId: string, finished: boolean) => {
  const { recordReading, recordFinished } = useRewards();
  const [isReading, setIsReading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsReading(true), READING_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (isReading) recordReading();
  }, [isReading, recordReading]);
  useEffect(() => {
    if (isReading && finished) recordFinished(episodeId);
  }, [episodeId, finished, isReading, recordFinished]);
};
