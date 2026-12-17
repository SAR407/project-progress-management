import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ScheduleIndicator } from '../../models/progress.model';
import { ScheduleLabelPipe } from '../../pipes/schedule-label.pipe';

@Component({
  selector: 'app-schedule-badge',
  standalone: true,
  imports: [CommonModule, MatIconModule, ScheduleLabelPipe],
  template: `
    <span class="schedule-badge" [ngClass]="badgeClass" [attr.data-indicator]="indicator">
      <mat-icon class="badge-icon">{{ iconName }}</mat-icon>
      <span>{{ indicator | scheduleLabel }}</span>
    </span>
  `,
  styles: [`
    .schedule-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      border: 1px solid transparent;
    }
    .badge-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
    }
    .ahead {
      background: var(--status-ahead-bg);
      color: var(--status-ahead-text);
      border-color: var(--status-ahead-border);
    }
    .ontrack {
      background: var(--status-ontrack-bg);
      color: var(--status-ontrack-text);
      border-color: var(--status-ontrack-border);
    }
    .behind {
      background: var(--status-behind-bg);
      color: var(--status-behind-text);
      border-color: var(--status-behind-border);
    }
    .na {
      background: var(--status-na-bg);
      color: var(--status-na-text);
      border-color: var(--status-na-border);
    }
  `]
})
export class ScheduleBadgeComponent {
  @Input() indicator: ScheduleIndicator = 'NOT_APPLICABLE';

  get badgeClass(): string {
    switch (this.indicator) {
      case 'AHEAD_OF_SCHEDULE':
        return 'ahead';
      case 'ON_TRACK':
        return 'ontrack';
      case 'BEHIND_SCHEDULE':
        return 'behind';
      default:
        return 'na';
    }
  }

  get iconName(): string {
    switch (this.indicator) {
      case 'AHEAD_OF_SCHEDULE':
        return 'trending_up';
      case 'ON_TRACK':
        return 'check_circle';
      case 'BEHIND_SCHEDULE':
        return 'warning_amber';
      default:
        return 'remove_circle_outline';
    }
  }
}
