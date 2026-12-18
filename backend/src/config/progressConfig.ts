// import { TaskStatus } from '../types/domain';
// import { env } from './env';

// /**
//  * Configurable proposed business rules for status-based actual progress fallback
//  * when an explicit activePercentage is null or unavailable.
//  */
// export const DEFAULT_STATUS_PROGRESS_FALLBACK: Readonly<Record<TaskStatus, number>> = {
//   NOT_STARTED: 0,
//   OPEN: 0,
//   IN_PROGRESS: 50,
//   COMPLETED: 100,
//   CLOSED: 100
// };

// /**
//  * Default working days of week matching JS Date.getDay():
//  * 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday.
//  */
// export const DEFAULT_WORKING_DAYS_OF_WEEK: readonly number[] = [1, 2, 3, 4, 5];

// /**
//  * Default tolerance in percentage points for classifying progress variance as ON_TRACK.
//  * |variance| <= tolerance -> ON_TRACK.
//  */
// export const DEFAULT_ON_TRACK_TOLERANCE = env.onTrackTolerance;

//--------------------------
import { TaskStatus } from '../types/domain';
import { env } from './env';

/**
 * Configurable proposed business rules for status-based actual progress fallback
 * when an explicit activePercentage is null or unavailable.
 */
export const DEFAULT_STATUS_PROGRESS_FALLBACK: Readonly<Record<TaskStatus, number>> = {
  NOT_STARTED: 0,
  OPEN: 0,
  IN_PROGRESS: 50,
  COMPLETED: 100,
  CLOSED: 100
};

/**
 * Default working days of week matching JS Date.getDay():
 * 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday.
 */
export const DEFAULT_WORKING_DAYS_OF_WEEK: readonly number[] = [1, 2, 3, 4, 5];

/**
 * Default tolerance in percentage points for classifying
 * progress variance as ON_TRACK.
 * |variance| <= tolerance -> ON_TRACK.
 */
export const DEFAULT_ON_TRACK_TOLERANCE = env.onTrackTolerance;

/**
 * Variance threshold for identifying tasks and projects
 * that require additional attention.
 *
 * Variance < -10 -> Need More Attention.
 */
export const ATTENTION_VARIANCE_THRESHOLD = -10;

/**
 * Warning message displayed when the variance
 * falls below the attention threshold.
 */
export const ATTENTION_WARNING_MESSAGE = 'Need More Attention';
