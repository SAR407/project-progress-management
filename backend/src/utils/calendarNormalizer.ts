import { HolidayDetail } from '../types/domain';
import { isValidDateString } from './dateCalendar';
import { ValidationError } from './errors';

export function normalizeWorkingDays(days: number[]): number[] {
  if (!Array.isArray(days) || days.length === 0) {
    throw new ValidationError('workingDaysOfWeek must be a non-empty array of integers from 0 to 6');
  }
  const unique = new Set<number>();
  for (const d of days) {
    if (!Number.isInteger(d) || d < 0 || d > 6) {
      throw new ValidationError(`Invalid day of week "${String(d)}". Expected integers 0 (Sun) through 6 (Sat).`);
    }
    unique.add(d);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function normalizeHolidays(
  holidays: Array<string | HolidayDetail>
): { holidays: string[]; holidayDetails: HolidayDetail[] } {
  if (!Array.isArray(holidays)) {
    throw new ValidationError('holidays must be an array of YYYY-MM-DD strings or { date, name } objects');
  }

  const detailMap = new Map<string, string>();
  for (const item of holidays) {
    if (typeof item === 'string') {
      const dateStr = item.trim();
      if (!isValidDateString(dateStr)) {
        throw new ValidationError(`Invalid holiday date "${item}". Expected YYYY-MM-DD.`);
      }
      if (!detailMap.has(dateStr)) {
        detailMap.set(dateStr, 'Public Holiday');
      }
    } else if (item && typeof item === 'object' && typeof item.date === 'string') {
      const dateStr = item.date.trim();
      if (!isValidDateString(dateStr)) {
        throw new ValidationError(`Invalid holiday date "${item.date}". Expected YYYY-MM-DD.`);
      }
      const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Public Holiday';
      detailMap.set(dateStr, name);
    } else {
      throw new ValidationError('Each holiday must be a YYYY-MM-DD string or an object with a valid date');
    }
  }

  const sortedDates = Array.from(detailMap.keys()).sort();
  return {
    holidays: sortedDates,
    holidayDetails: sortedDates.map((date) => ({
      date,
      name: detailMap.get(date) ?? 'Public Holiday'
    }))
  };
}
