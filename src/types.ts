export type TabId = 'dashboard' | 'studio' | 'guard' | 'balance';

export type AccessMode = 'daily_cap' | 'earned_access';

export type HobbyIconKey =
  | 'book'
  | 'guitar'
  | 'dumbbell'
  | 'code'
  | 'palette'
  | 'pen'
  | 'camera'
  | 'compass';

export interface Hobby {
  id: string;
  name: string;
  icon: HobbyIconKey;
  color?: string;
  dailyGoalMins: number;
  weeklyGoalMins: number;
  tagline: string;
  isArchived?: boolean;
  /** Map of YYYY-MM-DD -> minutes logged */
  activity: Record<string, number>;
}

export interface GuardedApp {
  id: string;
  name: string;
  packageName?: string;
  instagramBlockScope?: 'whole_app' | 'reels_only';
  isArchived?: boolean;
  category: string;
  shortCode: string;
  accentColor: string;
  isGuarded: boolean;
  dailyCapMins: number;
  usedTodayMins: number;
}

export interface ActiveMiniSession {
  appId: string;
  durationMins: number;
  remainingSeconds: number;
  totalSeconds: number;
}

export type GatekeeperOverlayState =
  | null
  | { stage: 'breathing'; appId: string; secondsLeft: number; totalSeconds: number }
  | { stage: 'decision'; appId: string }
  | { stage: 'lockout'; appId: string }
  | { stage: 'in_app'; appId: string }
  | { stage: 'expired'; appId: string; minutesSpent: number };

export interface FocusTimerState {
  hobbyId: string;
  mode: 'stopwatch' | 'pomodoro';
  targetMins: number;
  elapsedSeconds: number;
  accumulatedSeconds: number;
  startedAtMs: number | null;
  isRunning: boolean;
}

export interface DailyConsumptionHistory {
  dateKey: string;
  minutes: number;
}
