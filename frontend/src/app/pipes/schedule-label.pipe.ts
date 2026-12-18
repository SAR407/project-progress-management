import { Pipe, PipeTransform } from '@angular/core';
import {
  AllocationStatus,
  CalculationMethod,
  PercentageSource,
  PercentageValidationMode,
  ScheduleIndicator,
  TaskStatus,
  TaskType
} from '../models/progress.model';

@Pipe({
  name: 'scheduleLabel',
  standalone: true
})
export class ScheduleLabelPipe implements PipeTransform {
  transform(indicator: ScheduleIndicator | null | undefined): string {
    switch (indicator) {
      case 'AHEAD_OF_SCHEDULE':
        return 'Ahead of Schedule';
      case 'ON_TRACK':
        return 'On Track';
      case 'BEHIND_SCHEDULE':
        return 'Behind Schedule';
      case 'NOT_APPLICABLE':
      default:
        return 'Not Applicable';
    }
  }
}

@Pipe({
  name: 'taskStatusLabel',
  standalone: true
})
export class TaskStatusLabelPipe implements PipeTransform {
  transform(status: TaskStatus | null | undefined): string {
    switch (status) {
      case 'NOT_STARTED':
        return 'Not Started';
      case 'OPEN':
        return 'Open';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'COMPLETED':
        return 'Completed';
      case 'CLOSED':
        return 'Closed';
      default:
        return status || 'Unknown';
    }
  }
}

@Pipe({
  name: 'taskTypeLabel',
  standalone: true
})
export class TaskTypeLabelPipe implements PipeTransform {
  transform(taskType: TaskType | null | undefined): string {
    switch (taskType) {
      case 'PHASE':
        return 'Phase';
      case 'TASK_GROUP':
        return 'Task Group';
      case 'LEAF_TASK':
        return 'Leaf Task';
      default:
        return taskType || '';
    }
  }
}

@Pipe({
  name: 'calculationMethodLabel',
  standalone: true
})
export class CalculationMethodLabelPipe implements PipeTransform {
  transform(method: CalculationMethod | null | undefined): string {
    return method === 'MILESTONE_BASED' ? 'Milestone-Based' : 'Duration-Based';
  }
}

@Pipe({
  name: 'validationModeLabel',
  standalone: true
})
export class ValidationModeLabelPipe implements PipeTransform {
  transform(mode: PercentageValidationMode | null | undefined): string {
    switch (mode) {
      case 'NORMALIZATION':
        return 'Normalization';
      case 'FLEXIBLE':
        return 'Flexible';
      case 'STRICT':
      default:
        return 'Strict';
    }
  }
}

@Pipe({
  name: 'allocationStatusLabel',
  standalone: true
})
export class AllocationStatusLabelPipe implements PipeTransform {
  transform(status: AllocationStatus | null | undefined): string {
    switch (status) {
      case 'VALID':
        return 'Valid';
      case 'INCOMPLETE':
        return 'Incomplete';
      case 'OVER_ALLOCATED':
        return 'Over-Allocated';
      case 'NORMALIZED':
        return 'Normalized';
      case 'INVALID':
        return 'Invalid';
      default:
        return 'N/A';
    }
  }
}

@Pipe({
  name: 'percentageSourceLabel',
  standalone: true
})
export class PercentageSourceLabelPipe implements PipeTransform {
  transform(source: PercentageSource | null | undefined): string {
    switch (source) {
      case 'MANUAL':
        return 'Manual';
      case 'AUTO':
        return 'Automatic';
      case 'NORMALIZED':
        return 'Normalized';
      case 'DURATION_BASED':
      default:
        return 'Duration';
    }
  }
}
