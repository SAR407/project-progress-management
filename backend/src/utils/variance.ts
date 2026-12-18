// import { DEFAULT_ON_TRACK_TOLERANCE } from '../config/progressConfig';
// import { ScheduleIndicator } from '../types/domain';
// import { ValidationError } from './errors';

// export interface ProgressVarianceResult {
//   progressVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
// }

// export function calculateProgressVariance(
//   actualProgress: number | null,
//   plannedProgress: number | null,
//   onTrackTolerance: number = DEFAULT_ON_TRACK_TOLERANCE
// ): ProgressVarianceResult {
//   if (!Number.isFinite(onTrackTolerance) || onTrackTolerance < 0) {
//     throw new ValidationError(
//       `Invalid ON_TRACK tolerance "${String(onTrackTolerance)}": must be a finite non-negative number.`
//     );
//   }

//   if (
//     actualProgress === null ||
//     plannedProgress === null ||
//     !Number.isFinite(actualProgress) ||
//     !Number.isFinite(plannedProgress)
//   ) {
//     return {
//       progressVariance: null,
//       scheduleIndicator: 'NOT_APPLICABLE'
//     };
//   }

//   const variance = actualProgress - plannedProgress;

//   if (Math.abs(variance) <= onTrackTolerance) {
//     return {
//       progressVariance: variance,
//       scheduleIndicator: 'ON_TRACK'
//     };
//   }

//   return {
//     progressVariance: variance,
//     scheduleIndicator: variance > 0 ? 'AHEAD_OF_SCHEDULE' : 'BEHIND_SCHEDULE'
//   };
// }

//----------------------
import {
  DEFAULT_ON_TRACK_TOLERANCE,
  ATTENTION_VARIANCE_THRESHOLD,
  ATTENTION_WARNING_MESSAGE
} from '../config/progressConfig';

import { ScheduleIndicator } from '../types/domain';
import { ValidationError } from './errors';

export interface ProgressVarianceResult {
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  requiresAttention: boolean;
  attentionWarning: string | null;
}

/**
 * Determines whether the variance requires additional attention.
 */
export function calculateAttentionWarning(
  variance: number | null
): {
  requiresAttention: boolean;
  attentionWarning: string | null;
} {
  const requiresAttention =
    variance !== null &&
    Number.isFinite(variance) &&
    variance < ATTENTION_VARIANCE_THRESHOLD;

  return {
    requiresAttention,
    attentionWarning: requiresAttention
      ? ATTENTION_WARNING_MESSAGE
      : null
  };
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
      scheduleIndicator: 'NOT_APPLICABLE',
      requiresAttention: false,
      attentionWarning: null
    };
  }

  const variance = actualProgress - plannedProgress;

  const attention = calculateAttentionWarning(variance);

  if (Math.abs(variance) <= onTrackTolerance) {
    return {
      progressVariance: variance,
      scheduleIndicator: 'ON_TRACK',
      ...attention
    };
  }

  return {
    progressVariance: variance,
    scheduleIndicator:
      variance > 0
        ? 'AHEAD_OF_SCHEDULE'
        : 'BEHIND_SCHEDULE',
    ...attention
  };
}
