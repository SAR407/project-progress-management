import { Pipe, PipeTransform } from '@angular/core';
import { ScheduleIndicator, TaskStatus, TaskType } from '../models/progress.model';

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
