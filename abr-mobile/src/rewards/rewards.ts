export const POINTS = { daily: 5, finished: 10, week: 50 };

/** Points needed for each level, in the order of the names in strings.ts. */
export const LEVELS = [0, 500, 1500, 3500, 7000, 12000];

export interface Rewards {
  points: number;
  streak: number;
  bestStreak: number;
  /** Recent days with reading, oldest first, as YYYY-MM-DD in the phone's time zone. */
  days: string[];
  /** Episodes, chapters and writings already rewarded. */
  finished: string[];
}

export const NO_REWARDS: Rewards = { points: 0, streak: 0, bestStreak: 0, days: [], finished: [] };

const DAYS_KEPT = 14;

export const dayKey = (daysAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** The streak as of today: it ends after a full day without reading. */
export const currentStreak = ({ days, streak }: Rewards) => {
  const last = days[days.length - 1];
  return last === dayKey() || last === dayKey(1) ? streak : 0;
};

export const levelIndex = (points: number) => LEVELS.filter((needed) => points >= needed).length - 1;

/** Counts today as a reading day. Unchanged if it already is one. */
export const withReadingDay = (rewards: Rewards): Rewards => {
  const today = dayKey();
  if (rewards.days.includes(today)) return rewards;
  const streak = currentStreak(rewards) + 1;
  return {
    ...rewards,
    points: rewards.points + POINTS.daily + (streak % 7 === 0 ? POINTS.week : 0),
    streak,
    bestStreak: Math.max(rewards.bestStreak, streak),
    days: [...rewards.days, today].slice(-DAYS_KEPT),
  };
};

/** Rewards finishing something, once. */
export const withFinished = (rewards: Rewards, episodeId: string): Rewards =>
  rewards.finished.includes(episodeId)
    ? rewards
    : { ...rewards, points: rewards.points + POINTS.finished, finished: [...rewards.finished, episodeId] };
