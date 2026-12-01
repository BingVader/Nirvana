import { DailyConsumptionHistory, GuardedApp, Hobby } from '../types';
import { addDays, formatDateKey } from '../utils/dateUtils';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateActivity(
  seed: number,
  density: number,
  minMins: number,
  maxMins: number,
  recentStreakDays: number
): Record<string, number> {
  const rand = seededRandom(seed);
  const today = new Date();
  const activity: Record<string, number> = {};

  // Populate past 98 days (14 weeks), leaving today (i = 0) at 0 mins so today's square is interactive
  for (let i = 98; i >= 1; i--) {
    const dt = addDays(today, -i);
    const key = formatDateKey(dt);

    if (i <= recentStreakDays) {
      // Ensure an active streak leading up to yesterday
      const val = Math.round(minMins + rand() * (maxMins - minMins));
      activity[key] = val;
    } else if (rand() < density) {
      const val = Math.round(minMins + rand() * (maxMins - minMins));
      activity[key] = val;
    } else {
      activity[key] = 0;
    }
  }

  // Today starts at 0 so the user can light it up live
  activity[formatDateKey(today)] = 0;
  return activity;
}

export const INITIAL_HOBBIES: Hobby[] = [
  {
    id: 'reading',
    name: 'Reading',
    icon: 'book',
    dailyGoalMins: 30,
    weeklyGoalMins: 180,
    tagline: 'Deep focus & paper pages',
    activity: generateActivity(101, 0.72, 12, 55, 6),
  },
  {
    id: 'guitar',
    name: 'Guitar',
    icon: 'guitar',
    dailyGoalMins: 25,
    weeklyGoalMins: 150,
    tagline: 'Fingerstyle & chord voicings',
    activity: generateActivity(204, 0.58, 10, 48, 3),
  },
  {
    id: 'calisthenics',
    name: 'Calisthenics',
    icon: 'dumbbell',
    dailyGoalMins: 35,
    weeklyGoalMins: 175,
    tagline: 'Strength, mobility & breath',
    activity: generateActivity(309, 0.62, 20, 60, 4),
  },
  {
    id: 'coding',
    name: 'Creative Coding',
    icon: 'code',
    dailyGoalMins: 45,
    weeklyGoalMins: 240,
    tagline: 'Side projects & generative art',
    activity: generateActivity(415, 0.66, 15, 75, 2),
  },
];

export const INITIAL_GUARDED_APPS: GuardedApp[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    category: 'Social Feed',
    shortCode: 'IG',
    accentColor: '#E1306C',
    isGuarded: true,
    dailyCapMins: 25,
    usedTodayMins: 10, // 15m left in Daily Cap Mode
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: 'Video Stream',
    shortCode: 'YT',
    accentColor: '#F59E0B',
    isGuarded: true,
    dailyCapMins: 30,
    usedTodayMins: 12, // 18m left in Daily Cap Mode
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    category: 'Short Video',
    shortCode: 'TT',
    accentColor: '#38BDF8',
    isGuarded: true,
    dailyCapMins: 15,
    usedTodayMins: 15, // 0m left -> demonstrates Strict Lockout immediately
  },
  {
    id: 'reddit',
    name: 'Reddit',
    category: 'Forums',
    shortCode: 'RD',
    accentColor: '#FB923C',
    isGuarded: true,
    dailyCapMins: 20,
    usedTodayMins: 5, // 15m left
  },
  {
    id: 'x',
    name: 'X / Twitter',
    category: 'Microblog',
    shortCode: 'X',
    accentColor: '#94A3B8',
    isGuarded: false,
    dailyCapMins: 20,
    usedTodayMins: 0,
  },
];

export function generatePastConsumptionHistory(): DailyConsumptionHistory[] {
  const today = new Date();
  const pastValues = [52, 44, 38, 49, 31, 28]; // 6 days ago -> yesterday (declining trend!)
  const result: DailyConsumptionHistory[] = [];
  for (let i = 6; i >= 1; i--) {
    const dt = addDays(today, -i);
    result.push({
      dateKey: formatDateKey(dt),
      minutes: pastValues[6 - i],
    });
  }
  return result;
}
