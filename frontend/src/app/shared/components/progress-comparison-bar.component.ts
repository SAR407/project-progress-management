import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ScheduleIndicator } from '../../models/progress.model';
import { PercentDisplayPipe } from '../../pipes/percent-display.pipe';

@Component({
  selector: 'app-progress-comparison-bar',
  standalone: true,
  imports: [CommonModule, PercentDisplayPipe],
  template: `
    <div class="comparison-wrapper" [class.compact]="compact">
      <div class="bar-row">
        <div class="bar-meta">
          <span class="bar-label">{{ plannedLabel }}</span>
          <span class="bar-value mono-num">
            {{ planned | percentDisplay }}
            <span class="scale-cap" *ngIf="maxScale !== 100 && maxScale > 0">/ {{ maxScale }}%</span>
          </span>
        </div>
        <div class="track">
          <div
            class="fill planned-fill"
            [style.width.%]="clampScale(planned)"
          ></div>
        </div>
      </div>

      <div class="bar-row">
        <div class="bar-meta">
          <span class="bar-label">{{ actualLabel }}</span>
          <span class="bar-value mono-num">
            {{ actual | percentDisplay }}
            <span class="scale-cap" *ngIf="maxScale !== 100 && maxScale > 0">/ {{ maxScale }}%</span>
          </span>
        </div>
        <div class="track">
          <div
            class="fill"
            [ngClass]="actualFillClass"
            [style.width.%]="clampScale(actual)"
          ></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .comparison-wrapper {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }
    .comparison-wrapper.compact {
      gap: 5px;
    }
    .bar-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .bar-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }
    .compact .bar-meta {
      font-size: 11px;
    }
    .bar-label {
      color: var(--text-muted);
      font-weight: 500;
    }
    .bar-value {
      color: var(--text-primary);
      font-weight: 600;
    }
    .scale-cap {
      color: var(--text-muted);
      font-weight: 400;
      font-size: 11px;
    }
    .track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }
    .compact .track {
      height: 6px;
    }
    .fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.25s ease;
    }
    .planned-fill {
      background: #64748b;
    }
    .actual-ahead {
      background: #10b981;
    }
    .actual-ontrack {
      background: #2563eb;
    }
    .actual-behind {
      background: #ef4444;
    }
    .actual-na {
      background: #94a3b8;
    }
  `]
})
export class ProgressComparisonBarComponent {
  @Input() planned: number | null = null;
  @Input() actual: number | null = null;
  @Input() indicator: ScheduleIndicator = 'NOT_APPLICABLE';
  @Input() compact = false;
  @Input() maxScale = 100;
  @Input() plannedLabel = 'Planned';
  @Input() actualLabel = 'Actual';

  clampScale(val: number | null): number {
    if (val === null || !Number.isFinite(val) || this.maxScale <= 0) {
      return 0;
    }
    const pct = (val / this.maxScale) * 100;
    return Math.max(0, Math.min(100, pct));
  }

  get actualFillClass(): string {
    switch (this.indicator) {
      case 'AHEAD_OF_SCHEDULE':
        return 'actual-ahead';
      case 'ON_TRACK':
        return 'actual-ontrack';
      case 'BEHIND_SCHEDULE':
        return 'actual-behind';
      default:
        return 'actual-na';
    }
  }
}
