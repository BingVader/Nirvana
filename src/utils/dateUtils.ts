export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function addDays(date: Date, delta: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortWeekday(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Generates an array of `weeks * 7` date keys aligned so the last column ends on today
 * (or fills up to today's weekday in the final week).
 * For clean GitHub-style display, we generate `weeks` columns of 7 days ending on today's week,
 * where any future days in the last column are marked `null`.
 */
export function buildHeatmapGrid(weeks: number = 14): (string | null)[][] {
  const today = new Date();
  const todayDow = today.getDay(); // 0 = Sun .. 6 = Sat
  // Start on Sunday of (weeks - 1) weeks ago
  const totalDaysBack = (weeks - 1) * 7 + todayDow;
  const startDate = addDays(today, -totalDaysBack);
  const todayKey = formatDateKey(today);

  const grid: (string | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: (string | null)[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = addDays(startDate, w * 7 + d);
      const key = formatDateKey(cellDate);
      if (key > todayKey) {
        col.push(null);
      } else {
        col.push(key);
      }
    }
    grid.push(col);
  }
  return grid;
}

/**
 * Calculates consecutive-day streak ending today (if today > 0) or yesterday (if today == 0 but yesterday > 0).
 */
export function calculateStreak(activity: Record<string, number>): number {
  const today = new Date();
  const todayKey = formatDateKey(today);
  let streak = 0;

  let cursor = (activity[todayKey] ?? 0) > 0 ? today : addDays(today, -1);

  for (let i = 0; i < 365; i++) {
    const key = formatDateKey(cursor);
    if ((activity[key] ?? 0) > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export const STREAK_MILESTONES = [1, 7, 14, 30, 60, 90, 180, 365] as const;

export function getNextStreakMilestone(streak: number): number | null {
  return STREAK_MILESTONES.find((milestone) => milestone > streak) ?? null;
}

export function getTotalMinutes(activity: Record<string, number>): number {
  return Object.values(activity).reduce((sum, v) => sum + v, 0);
}

export function formatMinutesToHours(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
