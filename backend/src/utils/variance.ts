import { DEFAULT_ON_TRACK_TOLERANCE } from '../config/progressConfig';
import { ScheduleIndicator } from '../types/domain';
import { ValidationError } from './errors';

export interface ProgressVarianceResult {
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
}

export function calculateProgressVariance(
  actualProgress: number | null,
  plannedProgress: number | null,
  onTrackTolerance: number = DEFAULT_ON_TRACK_TOLERANCE
): ProgressVarianceResult {
  if (!Number.isFinite(onTrackTolerance) || onTrackTolerance < 0) {
    throw new ValidationError(
      `Invalid ON_TRACK tolerance "${String(onTrackTolerance)}": must be a finite non-negative number.`
    );
  }

  if (
    actualProgress === null ||
    plannedProgress === null ||
    !Number.isFinite(actualProgress) ||
    !Number.isFinite(plannedProgress)
  ) {
    return {
      progressVariance: null,
      scheduleIndicator: 'NOT_APPLICABLE'
    };
  }

  const variance = actualProgress - plannedProgress;

  if (Math.abs(variance) <= onTrackTolerance) {
    return {
      progressVariance: variance,
      scheduleIndicator: 'ON_TRACK'
    };
  }

  return {
    progressVariance: variance,
    scheduleIndicator: variance > 0 ? 'AHEAD_OF_SCHEDULE' : 'BEHIND_SCHEDULE'
  };
}
