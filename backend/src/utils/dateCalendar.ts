import { ValidationError } from './errors';

const MS_PER_DAY = 86_400_000;
const CIVIL_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const UTC_MIDNIGHT_ISO_REGEX = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.000)?Z$/i;

export function isValidTimeZone(timezone: string): boolean {
  if (!timezone || typeof timezone !== 'string') {
    return false;
  }
  try {
    Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function isValidDateString(dateStr: string): boolean {
  const match = CIVIL_DATE_REGEX.exec(dateStr);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function formatInstantInTimezone(date: Date, timezone: string): string {
  if (!isValidTimeZone(timezone)) {
    throw new ValidationError(`Invalid IANA timezone: "${timezone}"`);
  }
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError('Invalid date instance');
  }

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new ValidationError(`Unable to format date in timezone "${timezone}"`);
  }
  return `${year}-${month}-${day}`;
}

export function getProjectCurrentLocalDate(timezone: string, now: Date = new Date()): string {
  return formatInstantInTimezone(now, timezone);
}

/**
 * Normalizes a user-supplied date input into a canonical YYYY-MM-DD civil date string
 * in the project's timezone.
 * - Pure YYYY-MM-DD strings are validated and kept as exact calendar dates.
 * - Exact UTC midnight ISO strings (YYYY-MM-DDT00:00:00.000Z) preserve the civil date prefix.
 * - Full ISO timestamps with non-midnight time/offset are converted to the project's local date.
 */
export function normalizeToCivilDate(input: string | Date, timezone = 'UTC'): string {
  if (!isValidTimeZone(timezone)) {
    throw new ValidationError(`Invalid IANA timezone: "${timezone}"`);
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new ValidationError('Invalid date value');
    }
    return input.toISOString().slice(0, 10);
  }

  if (typeof input !== 'string') {
    throw new ValidationError('Date value must be a YYYY-MM-DD or ISO 8601 string');
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new ValidationError('Date string cannot be empty');
  }

  if (CIVIL_DATE_REGEX.test(trimmed)) {
    if (!isValidDateString(trimmed)) {
      throw new ValidationError(`Invalid calendar date: "${trimmed}"`);
    }
    return trimmed;
  }

  const utcMidnightMatch = UTC_MIDNIGHT_ISO_REGEX.exec(trimmed);
  if (utcMidnightMatch) {
    const candidate = utcMidnightMatch[1];
    if (!isValidDateString(candidate)) {
      throw new ValidationError(`Invalid calendar date: "${trimmed}"`);
    }
    return candidate;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`Invalid date format: "${trimmed}"`);
  }

  return formatInstantInTimezone(parsed, timezone);
}

/**
 * Converts a canonical YYYY-MM-DD civil date string to a UTC midnight Date for MongoDB storage.
 */
export function civilDateToUtcDate(dateStr: string): Date {
  if (!isValidDateString(dateStr)) {
    throw new ValidationError(`Invalid calendar date: "${dateStr}"`);
  }
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function utcDateToCivilDate(date: Date | null | undefined): string | null {
  if (!date) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

export function civilDateToDayIndex(dateStr: string): number {
  const match = CIVIL_DATE_REGEX.exec(dateStr);
  if (!match || !isValidDateString(dateStr)) {
    throw new ValidationError(`Invalid calendar date: "${dateStr}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function dayIndexToCivilDate(dayIndex: number): string {
  return new Date(dayIndex * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Returns 0 = Sunday, 1 = Monday, ..., 6 = Saturday.
 * 1970-01-01 (dayIndex 0) was a Thursday (4).
 */
export function dayIndexToDayOfWeek(dayIndex: number): number {
  return (((dayIndex + 4) % 7) + 7) % 7;
}
