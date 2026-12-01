import { DailyConsumptionHistory } from '../types';
import { addDays, formatDateKey } from '../utils/dateUtils';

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
