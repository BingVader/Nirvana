import { DailyConsumptionHistory, GuardedApp, Hobby } from '../types';
import { addDays, formatDateKey } from '../utils/dateUtils';

export const INITIAL_HOBBIES: Hobby[] = [
  {
    id: 'reading',
    name: 'Reading',
    icon: 'book',
    color: 'emerald',
    dailyGoalMins: 30,
    weeklyGoalMins: 180,
    tagline: 'Deep focus & paper pages',
    activity: {},
  },
  {
    id: 'guitar',
    name: 'Guitar',
    icon: 'guitar',
    color: 'amber',
    dailyGoalMins: 25,
    weeklyGoalMins: 150,
    tagline: 'Fingerstyle & chord voicings',
    activity: {},
  },
  {
    id: 'calisthenics',
    name: 'Calisthenics',
    icon: 'dumbbell',
    color: 'sky',
    dailyGoalMins: 35,
    weeklyGoalMins: 175,
    tagline: 'Strength, mobility & breath',
    activity: {},
  },
  {
    id: 'coding',
    name: 'Creative Coding',
    icon: 'code',
    color: 'violet',
    dailyGoalMins: 45,
    weeklyGoalMins: 240,
    tagline: 'Side projects & generative art',
    activity: {},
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
    usedTodayMins: 0,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: 'Video Stream',
    shortCode: 'YT',
    accentColor: '#F59E0B',
    isGuarded: true,
    dailyCapMins: 30,
    usedTodayMins: 0,
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    category: 'Short Video',
    shortCode: 'TT',
    accentColor: '#38BDF8',
    isGuarded: true,
    dailyCapMins: 15,
    usedTodayMins: 0,
  },
  {
    id: 'reddit',
    name: 'Reddit',
    category: 'Forums',
    shortCode: 'RD',
    accentColor: '#FB923C',
    isGuarded: true,
    dailyCapMins: 20,
    usedTodayMins: 0,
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
  const result: DailyConsumptionHistory[] = [];
  for (let i = 6; i >= 1; i--) {
    const dt = addDays(today, -i);
    result.push({
      dateKey: formatDateKey(dt),
      minutes: 0,
    });
  }
  return result;
}
