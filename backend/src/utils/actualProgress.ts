import { DEFAULT_STATUS_PROGRESS_FALLBACK } from '../config/progressConfig';
import { TaskStatus } from '../types/domain';
import { ActualProgressSource } from '../types/progress';
import { InvalidProgressError } from './errors';

export interface LeafActualProgressResult {
  actualProgress: number | null;
  source: ActualProgressSource;
  isEstimated: boolean;
}

export function validateActivePercentage(activePercentage: number | null | undefined): number | null {
  if (activePercentage === null || activePercentage === undefined) {
    return null;
  }
  if (typeof activePercentage !== 'number' || !Number.isFinite(activePercentage)) {
    throw new InvalidProgressError(
      `Invalid activePercentage "${String(activePercentage)}": must be a finite number between 0 and 100.`
    );
  }
  if (activePercentage < 0 || activePercentage > 100) {
    throw new InvalidProgressError(
      `Invalid activePercentage "${activePercentage}": must be between 0 and 100 inclusive.`
    );
  }
  return activePercentage;
}

export function calculateLeafActualProgress(
  activePercentage: number | null | undefined,
  status: TaskStatus | undefined | null,
  statusFallbackMap: Readonly<Record<TaskStatus, number>> = DEFAULT_STATUS_PROGRESS_FALLBACK
): LeafActualProgressResult {
  const validatedPercentage = validateActivePercentage(activePercentage);

  if (validatedPercentage !== null) {
    return {
      actualProgress: validatedPercentage,
      source: 'EXPLICIT_PERCENTAGE',
      isEstimated: false
    };
  }

  if (status && Object.prototype.hasOwnProperty.call(statusFallbackMap, status)) {
    return {
      actualProgress: statusFallbackMap[status],
      source: 'STATUS_FALLBACK',
      isEstimated: true
    };
  }

  return {
    actualProgress: null,
    source: 'UNAVAILABLE',
    isEstimated: false
  };
}
