import { DEFAULT_WORKING_DAYS_OF_WEEK } from '../config/progressConfig';
import {
  LeafWorkingDaysInfo,
  PlannedCalculationStatus
} from '../types/progress';
import {
  civilDateToDayIndex,
  dayIndexToDayOfWeek,
  isValidDateString,
  normalizeToCivilDate
} from './dateCalendar';
import { ValidationError } from './errors';

const MAX_PREFIX_SPAN_DAYS = 400_000;

export interface LeafPlannedProgressResult {
  plannedProgress: number | null;
  workingDays: LeafWorkingDaysInfo;
}

/**
 * Reusable calendar index supporting O(1) holiday lookups and O(1) prefix-sum
 * working-day range queries over the project's active date span.
 */
export class WorkingCalendarIndex {
  private readonly workingDaysSet: Set<number>;
  private readonly holidayDayIndices: Set<number>;
  private readonly minDay: number;
  private readonly maxDay: number;
  private readonly prefixSums: Int32Array | null;

  constructor(
    workingDaysOfWeek: readonly number[] = DEFAULT_WORKING_DAYS_OF_WEEK,
    holidays: readonly string[] = [],
    spanStartDay?: number,
    spanEndDay?: number
  ) {
    if (!Array.isArray(workingDaysOfWeek) || workingDaysOfWeek.length === 0) {
      throw new ValidationError('workingDaysOfWeek must contain at least one valid weekday (0-6)');
    }
    this.workingDaysSet = new Set<number>();
    for (const day of workingDaysOfWeek) {
      if (!Number.isInteger(day) || day < 0 || day > 6) {
        throw new ValidationError(`Invalid weekday "${String(day)}". Expected 0-6.`);
      }
      this.workingDaysSet.add(day);
    }

    this.holidayDayIndices = new Set<number>();
    for (const h of holidays) {
      if (!isValidDateString(h)) {
        throw new ValidationError(`Invalid holiday date "${h}". Expected YYYY-MM-DD.`);
      }
      this.holidayDayIndices.add(civilDateToDayIndex(h));
    }

    if (
      spanStartDay !== undefined &&
      spanEndDay !== undefined &&
      spanEndDay >= spanStartDay &&
      spanEndDay - spanStartDay + 1 <= MAX_PREFIX_SPAN_DAYS
    ) {
      this.minDay = spanStartDay;
      this.maxDay = spanEndDay;
      const length = spanEndDay - spanStartDay + 1;
      const prefix = new Int32Array(length + 1);
      for (let i = 0; i < length; i += 1) {
        const dayIdx = spanStartDay + i;
        prefix[i + 1] = prefix[i] + (this.isWorkingDayIndex(dayIdx) ? 1 : 0);
      }
      this.prefixSums = prefix;
    } else {
      this.minDay = 0;
      this.maxDay = -1;
      this.prefixSums = null;
    }
  }

  public isWorkingDayIndex(dayIndex: number): boolean {
    if (this.holidayDayIndices.has(dayIndex)) {
      return false;
    }
    const dow = dayIndexToDayOfWeek(dayIndex);
    return this.workingDaysSet.has(dow);
  }

  public isWorkingDate(dateStr: string): boolean {
    return this.isWorkingDayIndex(civilDateToDayIndex(dateStr));
  }

  /**
   * Counts working days in the inclusive civil-date range [startDay, endDay].
   * Uses O(1) prefix-sum lookup when within indexed bounds, falling back to
   * closed-form weekday arithmetic + O(|H|) holiday filtering for extreme ranges.
   */
  public countWorkingDaysInclusiveByIndex(startDay: number, endDay: number): number {
    if (endDay < startDay) {
      return 0;
    }

    if (this.prefixSums && startDay >= this.minDay && endDay <= this.maxDay) {
      const startOffset = startDay - this.minDay;
      const endOffset = endDay - this.minDay + 1;
      return this.prefixSums[endOffset] - this.prefixSums[startOffset];
    }

    return this.countWorkingDaysFallback(startDay, endDay);
  }

  public countWorkingDaysInclusive(startDate: string, endDate: string): number {
    const startDay = civilDateToDayIndex(startDate);
    const endDay = civilDateToDayIndex(endDate);
    return this.countWorkingDaysInclusiveByIndex(startDay, endDay);
  }

  private countWorkingDaysFallback(startDay: number, endDay: number): number {
    const totalDays = endDay - startDay + 1;
    const fullWeeks = Math.floor(totalDays / 7);
    const remainderDays = totalDays % 7;

    let count = fullWeeks * this.workingDaysSet.size;
    for (let offset = 0; offset < remainderDays; offset += 1) {
      const dow = dayIndexToDayOfWeek(startDay + fullWeeks * 7 + offset);
      if (this.workingDaysSet.has(dow)) {
        count += 1;
      }
    }

    for (const holidayIdx of this.holidayDayIndices) {
      if (holidayIdx >= startDay && holidayIdx <= endDay) {
        const dow = dayIndexToDayOfWeek(holidayIdx);
        if (this.workingDaysSet.has(dow)) {
          count -= 1;
        }
      }
    }

    return Math.max(0, count);
  }
}

export function buildCalendarIndexForRanges(
  workingDaysOfWeek: readonly number[],
  holidays: readonly string[],
  dateStrings: ReadonlyArray<string | null | undefined>,
  timezone = 'UTC'
): WorkingCalendarIndex {
  let minDay: number | undefined;
  let maxDay: number | undefined;

  for (const raw of dateStrings) {
    if (!raw) {
      continue;
    }
    try {
      const civil = normalizeToCivilDate(raw, timezone);
      const idx = civilDateToDayIndex(civil);
      if (minDay === undefined || idx < minDay) {
        minDay = idx;
      }
      if (maxDay === undefined || idx > maxDay) {
        maxDay = idx;
      }
    } catch {
      // Invalid individual task date strings are reported on task evaluation
    }
  }

  return new WorkingCalendarIndex(workingDaysOfWeek, holidays, minDay, maxDay);
}

export function calculateLeafPlannedProgress(params: {
  startDate: string | null | undefined;
  endDate: string | null | undefined;
  asOfDate: string;
  timezone?: string;
  calendarIndex: WorkingCalendarIndex;
}): LeafPlannedProgressResult {
  const timezone = params.timezone ?? 'UTC';

  if (!params.startDate || !params.endDate) {
    return buildNonCalculablePlannedResult('MISSING_DATES');
  }

  let startCivil: string;
  let endCivil: string;
  let asOfCivil: string;

  try {
    startCivil = normalizeToCivilDate(params.startDate, timezone);
    endCivil = normalizeToCivilDate(params.endDate, timezone);
    asOfCivil = normalizeToCivilDate(params.asOfDate, timezone);
  } catch {
    return buildNonCalculablePlannedResult('INVALID_DATE_RANGE');
  }

  const startDay = civilDateToDayIndex(startCivil);
  const endDay = civilDateToDayIndex(endCivil);
  const asOfDay = civilDateToDayIndex(asOfCivil);

  if (endDay < startDay) {
    return buildNonCalculablePlannedResult('INVALID_DATE_RANGE');
  }

  const totalPlannedWorkingDays = params.calendarIndex.countWorkingDaysInclusiveByIndex(
    startDay,
    endDay
  );

  if (totalPlannedWorkingDays <= 0) {
    return buildNonCalculablePlannedResult('ZERO_WORKING_DAYS');
  }

  let elapsedWorkingDays: number;
  let plannedProgress: number;

  if (asOfDay < startDay) {
    elapsedWorkingDays = 0;
    plannedProgress = 0;
  } else if (asOfDay >= endDay) {
    elapsedWorkingDays = totalPlannedWorkingDays;
    plannedProgress = 100;
  } else {
    elapsedWorkingDays = params.calendarIndex.countWorkingDaysInclusiveByIndex(
      startDay,
      asOfDay
    );
    const ratio = (elapsedWorkingDays / totalPlannedWorkingDays) * 100;
    plannedProgress = Math.min(100, Math.max(0, ratio));
  }

  const remainingWorkingDays = Math.max(0, totalPlannedWorkingDays - elapsedWorkingDays);

  return {
    plannedProgress,
    workingDays: {
      plannedWorkingDays: totalPlannedWorkingDays,
      elapsedWorkingDays,
      remainingWorkingDays,
      calculationStatus: 'CALCULATED'
    }
  };
}

function buildNonCalculablePlannedResult(
  status: Exclude<PlannedCalculationStatus, 'CALCULATED'>
): LeafPlannedProgressResult {
  return {
    plannedProgress: null,
    workingDays: {
      plannedWorkingDays: 0,
      elapsedWorkingDays: 0,
      remainingWorkingDays: 0,
      calculationStatus: status
    }
  };
}
