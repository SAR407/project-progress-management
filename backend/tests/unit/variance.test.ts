import { ValidationError } from '../../src/utils/errors';
import { calculateProgressVariance } from '../../src/utils/variance';

describe('Progress Variance & Schedule Indicators', () => {
  it('classifies positive variance beyond tolerance as AHEAD_OF_SCHEDULE', () => {
    const result = calculateProgressVariance(75, 60, 0.01);
    expect(result.progressVariance).toBe(15);
    expect(result.scheduleIndicator).toBe('AHEAD_OF_SCHEDULE');
  });

  it('classifies negative variance beyond tolerance as BEHIND_SCHEDULE', () => {
    const result = calculateProgressVariance(40, 60, 0.01);
    expect(result.progressVariance).toBe(-20);
    expect(result.scheduleIndicator).toBe('BEHIND_SCHEDULE');
  });

  it('classifies exact zero variance as ON_TRACK', () => {
    const result = calculateProgressVariance(60, 60, 0.01);
    expect(result.progressVariance).toBe(0);
    expect(result.scheduleIndicator).toBe('ON_TRACK');
  });

  it('classifies small variance within configurable tolerance as ON_TRACK', () => {
    expect(calculateProgressVariance(60.005, 60, 0.01).scheduleIndicator).toBe('ON_TRACK');
    expect(calculateProgressVariance(59.995, 60, 0.01).scheduleIndicator).toBe('ON_TRACK');

    // Custom tolerance of 2 percentage points
    expect(calculateProgressVariance(61.5, 60, 2).scheduleIndicator).toBe('ON_TRACK');
    expect(calculateProgressVariance(58.5, 60, 2).scheduleIndicator).toBe('ON_TRACK');
    expect(calculateProgressVariance(62.5, 60, 2).scheduleIndicator).toBe('AHEAD_OF_SCHEDULE');
  });

  it('returns NOT_APPLICABLE when planned or actual progress is null', () => {
    expect(calculateProgressVariance(50, null)).toEqual({
      progressVariance: null,
      scheduleIndicator: 'NOT_APPLICABLE'
    });
    expect(calculateProgressVariance(null, 50)).toEqual({
      progressVariance: null,
      scheduleIndicator: 'NOT_APPLICABLE'
    });
  });

  it('rejects negative or non-finite tolerance values', () => {
    expect(() => calculateProgressVariance(50, 50, -0.1)).toThrow(ValidationError);
    expect(() => calculateProgressVariance(50, 50, Number.NaN)).toThrow(ValidationError);
  });
});
