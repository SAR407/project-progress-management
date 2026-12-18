import { TaskDTO } from '../types/domain';
import { normalizeToCivilDate } from './dateCalendar';

export interface DateRange {
  startDate: string | null;
  endDate: string | null;
}

// Only complete, valid leaf date ranges contribute to ancestor schedules.
export function getLeafDateRange(task: TaskDTO, timezone: string): DateRange {
  if (!task.startDate || !task.endDate) {
    return { startDate: null, endDate: null };
  }
  try {
    const startDate = normalizeToCivilDate(task.startDate, timezone);
    const endDate = normalizeToCivilDate(task.endDate, timezone);
    return startDate <= endDate
      ? { startDate, endDate }
      : { startDate: null, endDate: null };
  } catch {
    return { startDate: null, endDate: null };
  }
}

// Canonical YYYY-MM-DD strings compare accurately in lexicographical order.
export function rollupDateRanges(children: readonly DateRange[]): DateRange {
  let startDate: string | null = null;
  let endDate: string | null = null;
  for (const child of children) {
    if (!child.startDate || !child.endDate) {
      continue;
    }
    if (startDate === null || child.startDate < startDate) {
      startDate = child.startDate;
    }
    if (endDate === null || child.endDate > endDate) {
      endDate = child.endDate;
    }
  }
  return { startDate, endDate };
}
