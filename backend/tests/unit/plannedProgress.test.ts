import {
  buildCalendarIndexForRanges,
  calculateLeafPlannedProgress,
  WorkingCalendarIndex
} from '../../src/utils/workingDays';
import { getProjectCurrentLocalDate, normalizeToCivilDate } from '../../src/utils/dateCalendar';

describe('Planned Progress & Working-Day Calculation', () => {
  // Dec 7, 2026 (Mon) to Dec 18, 2026 (Fri) => 10 Mon-Fri working days:
  // Week 1: Dec 7, 8, 9, 10, 11 (5 days)
  // Week 2: Dec 14, 15, 16, 17, 18 (5 days)
  const taskStart = '2026-12-07';
  const taskEnd = '2026-12-18';
  const monToFri = [1, 2, 3, 4, 5];

  function createIndex(workingDays = monToFri, holidays: string[] = []): WorkingCalendarIndex {
    return buildCalendarIndexForRanges(workingDays, holidays, [
      '2026-11-01',
      taskStart,
      taskEnd,
      '2027-01-31'
    ]);
  }

  it('returns 0% before the task start date', () => {
    const calendarIndex = createIndex();
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-06',
      calendarIndex
    });

    expect(result.plannedProgress).toBe(0);
    expect(result.workingDays).toEqual({
      plannedWorkingDays: 10,
      elapsedWorkingDays: 0,
      remainingWorkingDays: 10,
      calculationStatus: 'CALCULATED'
    });
  });

  it('counts the start date inclusively when asOfDate equals startDate', () => {
    const calendarIndex = createIndex();
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-07',
      calendarIndex
    });

    expect(result.plannedProgress).toBeCloseTo(10, 6);
    expect(result.workingDays.elapsedWorkingDays).toBe(1);
    expect(result.workingDays.remainingWorkingDays).toBe(9);
  });

  it('calculates exact percentage during task duration (6 of 10 working days = 60%)', () => {
    const calendarIndex = createIndex();
    // Dec 7-11 (5 days) + Dec 14 (1 day) = 6 elapsed working days
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-14',
      calendarIndex
    });

    expect(result.plannedProgress).toBeCloseTo(60, 6);
    expect(result.workingDays).toEqual({
      plannedWorkingDays: 10,
      elapsedWorkingDays: 6,
      remainingWorkingDays: 4,
      calculationStatus: 'CALCULATED'
    });
  });

  it('returns 100% on the task end date', () => {
    const calendarIndex = createIndex();
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: taskEnd,
      calendarIndex
    });

    expect(result.plannedProgress).toBe(100);
    expect(result.workingDays).toEqual({
      plannedWorkingDays: 10,
      elapsedWorkingDays: 10,
      remainingWorkingDays: 0,
      calculationStatus: 'CALCULATED'
    });
  });

  it('caps elapsed working days and returns 100% after the task end date', () => {
    const calendarIndex = createIndex();
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-30',
      calendarIndex
    });

    expect(result.plannedProgress).toBe(100);
    expect(result.workingDays).toEqual({
      plannedWorkingDays: 10,
      elapsedWorkingDays: 10,
      remainingWorkingDays: 0,
      calculationStatus: 'CALCULATED'
    });
  });

  it('excludes weekends between start and asOfDate', () => {
    const calendarIndex = createIndex();
    // Dec 12 (Saturday) & Dec 13 (Sunday) should not add elapsed days beyond Friday Dec 11 (5 days)
    const saturdayResult = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-12',
      calendarIndex
    });
    const sundayResult = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-13',
      calendarIndex
    });

    expect(saturdayResult.workingDays.elapsedWorkingDays).toBe(5);
    expect(saturdayResult.plannedProgress).toBe(50);
    expect(sundayResult.workingDays.elapsedWorkingDays).toBe(5);
    expect(sundayResult.plannedProgress).toBe(50);
  });

  it('excludes configured public holidays from total and elapsed working days', () => {
    // Holiday on Dec 9 (Wed) and Dec 16 (Wed) -> 8 total working days
    const calendarIndex = createIndex(monToFri, ['2026-12-09', '2026-12-16']);
    // By Dec 14: Dec 7, 8, (9 holiday), 10, 11, 14 => 5 elapsed out of 8 => 62.5%
    const result = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: '2026-12-14',
      calendarIndex
    });

    expect(result.workingDays.plannedWorkingDays).toBe(8);
    expect(result.workingDays.elapsedWorkingDays).toBe(5);
    expect(result.workingDays.remainingWorkingDays).toBe(3);
    expect(result.plannedProgress).toBeCloseTo(62.5, 6);
  });

  it('supports custom working days of week (Sunday to Thursday)', () => {
    // Sun=0, Mon=1, Tue=2, Wed=3, Thu=4
    const sunToThu = [0, 1, 2, 3, 4];
    const calendarIndex = createIndex(sunToThu);
    // Dec 6 (Sun) to Dec 10 (Thu) => 5 working days; Dec 11 (Fri) & Dec 12 (Sat) are non-working
    const result = calculateLeafPlannedProgress({
      startDate: '2026-12-06',
      endDate: '2026-12-12',
      asOfDate: '2026-12-08', // Sun, Mon, Tue = 3/5 = 60%
      calendarIndex
    });

    expect(result.workingDays.plannedWorkingDays).toBe(5);
    expect(result.workingDays.elapsedWorkingDays).toBe(3);
    expect(result.plannedProgress).toBe(60);
  });

  it('handles zero working-day duration explicitly', () => {
    // Dec 12 (Sat) to Dec 13 (Sun) with Mon-Fri calendar -> 0 working days
    const weekendIndex = createIndex();
    const weekendResult = calculateLeafPlannedProgress({
      startDate: '2026-12-12',
      endDate: '2026-12-13',
      asOfDate: '2026-12-13',
      calendarIndex: weekendIndex
    });

    expect(weekendResult.plannedProgress).toBeNull();
    expect(weekendResult.workingDays.calculationStatus).toBe('ZERO_WORKING_DAYS');

    // Single workday completely covered by a holiday -> 0 working days
    const holidayIndex = createIndex(monToFri, ['2026-12-14']);
    const holidayOnlyResult = calculateLeafPlannedProgress({
      startDate: '2026-12-14',
      endDate: '2026-12-14',
      asOfDate: '2026-12-14',
      calendarIndex: holidayOnlyResultDate()
    });
    function holidayOnlyResultDate(): WorkingCalendarIndex {
      return holidayIndex;
    }

    expect(holidayOnlyResult.plannedProgress).toBeNull();
    expect(holidayOnlyResult.workingDays.calculationStatus).toBe('ZERO_WORKING_DAYS');
  });

  it('handles invalid date range and missing dates explicitly', () => {
    const calendarIndex = createIndex();
    const inverted = calculateLeafPlannedProgress({
      startDate: '2026-12-18',
      endDate: '2026-12-07',
      asOfDate: '2026-12-10',
      calendarIndex
    });
    expect(inverted.plannedProgress).toBeNull();
    expect(inverted.workingDays.calculationStatus).toBe('INVALID_DATE_RANGE');

    const missing = calculateLeafPlannedProgress({
      startDate: null,
      endDate: '2026-12-18',
      asOfDate: '2026-12-10',
      calendarIndex
    });
    expect(missing.plannedProgress).toBeNull();
    expect(missing.workingDays.calculationStatus).toBe('MISSING_DATES');
  });

  it('resolves project current local date and timestamps accurately across timezones', () => {
    // 2026-12-16T20:00:00Z is Dec 16 in New York (UTC-5) and Dec 17 in Tokyo (UTC+9)
    const utcInstant = new Date('2026-12-16T20:00:00.000Z');
    const nyDate = getProjectCurrentLocalDate('America/New_York', utcInstant);
    const tokyoDate = getProjectCurrentLocalDate('Asia/Tokyo', utcInstant);

    expect(nyDate).toBe('2026-12-16');
    expect(tokyoDate).toBe('2026-12-17');

    // Civil date normalization respects explicit timestamps in project timezone
    expect(normalizeToCivilDate('2026-12-16T20:00:00Z', 'Asia/Tokyo')).toBe('2026-12-17');
    expect(normalizeToCivilDate('2026-12-16T20:00:00Z', 'America/New_York')).toBe('2026-12-16');

    const calendarIndex = createIndex();
    const nyProgress = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: nyDate,
      timezone: 'America/New_York',
      calendarIndex
    });
    const tokyoProgress = calculateLeafPlannedProgress({
      startDate: taskStart,
      endDate: taskEnd,
      asOfDate: tokyoDate,
      timezone: 'Asia/Tokyo',
      calendarIndex
    });

    expect(nyProgress.workingDays.elapsedWorkingDays).toBe(8);
    expect(tokyoProgress.workingDays.elapsedWorkingDays).toBe(9);
  });

  it('produces identical counts between prefix-sum index and fallback closed-form path', () => {
    const prefixIdx = buildCalendarIndexForRanges(monToFri, ['2026-12-09', '2026-12-16'], [
      taskStart,
      taskEnd
    ]);
    const fallbackIdx = new WorkingCalendarIndex(monToFri, ['2026-12-09', '2026-12-16']);

    expect(prefixIdx.countWorkingDaysInclusive(taskStart, taskEnd)).toBe(
      fallbackIdx.countWorkingDaysInclusive(taskStart, taskEnd)
    );
    expect(prefixIdx.countWorkingDaysInclusive('2026-12-07', '2026-12-14')).toBe(
      fallbackIdx.countWorkingDaysInclusive('2026-12-07', '2026-12-14')
    );
  });
});
