import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ProjectProgressResponse, TaskProgressNode } from '../../../models/progress.model';
import { PercentDisplayPipe } from '../../../pipes/percent-display.pipe';
import { ProgressComparisonBarComponent } from '../../../shared/components/progress-comparison-bar.component';
import { ScheduleBadgeComponent } from '../../../shared/components/schedule-badge.component';

@Component({
  selector: 'app-phase-chart',
  standalone: true,
  imports: [
    CommonModule,
    PercentDisplayPipe,
    ProgressComparisonBarComponent,
    ScheduleBadgeComponent
  ],
  template: `
    <div class="analytics-grid">
      <section class="enterprise-card analytics-card">
        <div class="card-head">
          <div>
            <h3>Top-Level Breakdown (Planned vs. Actual)</h3>
            <p class="subtitle">Aggregated bottom-up from immediate child work packages</p>
          </div>
        </div>

        <div class="phase-list" *ngIf="rootNodes.length > 0; else emptyHierarchy">
          <div class="phase-row" *ngFor="let node of rootNodes">
            <div class="phase-row-top">
              <div>
                <span class="phase-title">{{ node.taskName }}</span>
                <span class="phase-sub">
                  {{ node.childCount }} child {{ node.childCount === 1 ? 'item' : 'items' }}
                </span>
              </div>
              <div class="phase-right">
                <span class="mono-num variance-text" [ngClass]="varianceClass(node.progressVariance)">
                  {{ node.progressVariance | percentDisplay:true }}
                </span>
                <app-schedule-badge [indicator]="node.scheduleIndicator"></app-schedule-badge>
              </div>
            </div>
            <app-progress-comparison-bar
              [planned]="node.plannedProgress"
              [actual]="node.actualProgress"
              [indicator]="node.scheduleIndicator"
            ></app-progress-comparison-bar>
          </div>
        </div>

        <ng-template #emptyHierarchy>
          <div class="empty-inline">
            Add phases and leaf tasks in the Hierarchy tab to visualize phase-level planned vs. actual progress.
          </div>
        </ng-template>
      </section>

      <section class="enterprise-card analytics-card">
        <h3>Calculation Methodology & Rules</h3>
        <div class="method-list" *ngIf="progress">
          <div class="method-item">
            <span class="method-label">Planned Progress</span>
            <p>{{ progress.calculationMethod.plannedFormula }}</p>
          </div>
          <div class="method-item">
            <span class="method-label">Parent Aggregation (Post-Order DFS)</span>
            <p>{{ progress.calculationMethod.aggregationMethod }}</p>
            <p class="limitation-note">{{ progress.calculationMethod.aggregationLimitation }}</p>
          </div>
          <div class="method-item">
            <span class="method-label">Variance & On-Track Tolerance</span>
            <p>
              {{ progress.calculationMethod.varianceFormula }}
              (On-Track threshold: &plusmn;{{ progress.calculationMethod.onTrackTolerance }} pts).
            </p>
          </div>
          <div class="method-item">
            <span class="method-label">Status Fallback Rules (When Explicit % Is Unset)</span>
            <div class="fallback-chips">
              <span class="fallback-chip" *ngFor="let entry of statusFallbackEntries">
                {{ entry.status }}: <strong>{{ entry.value }}%</strong>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .analytics-grid {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 18px;
      margin-top: 18px;
    }
    @media (max-width: 980px) {
      .analytics-grid {
        grid-template-columns: 1fr;
      }
    }
    .analytics-card {
      padding: 20px 22px;
    }
    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    .subtitle {
      margin: 3px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }
    .phase-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-top: 16px;
    }
    .phase-row {
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
    }
    .phase-row-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .phase-title {
      font-weight: 600;
      font-size: 14px;
      margin-right: 8px;
    }
    .phase-sub {
      font-size: 12px;
      color: var(--text-muted);
    }
    .phase-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .variance-text {
      font-size: 12px;
      font-weight: 700;
    }
    .method-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-top: 14px;
    }
    .method-label {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--brand-primary);
    }
    .method-item p {
      margin: 4px 0 0;
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.45;
    }
    .limitation-note {
      color: var(--text-muted) !important;
      font-size: 12px !important;
    }
    .fallback-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .fallback-chip {
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 6px;
      background: #f1f5f9;
      border: 1px solid var(--border-subtle);
    }
    .empty-inline {
      margin-top: 16px;
      padding: 24px;
      text-align: center;
      font-size: 13px;
      color: var(--text-muted);
      background: var(--bg-subtle);
      border-radius: 10px;
    }
  `]
})
export class PhaseChartComponent {
  @Input() progress: ProjectProgressResponse | null = null;

  get rootNodes(): TaskProgressNode[] {
    return this.progress?.hierarchy || [];
  }

  get statusFallbackEntries(): Array<{ status: string; value: number }> {
    const map = this.progress?.calculationMethod.statusFallbackMapping;
    if (!map) {
      return [];
    }
    return Object.entries(map).map(([status, value]) => ({ status, value }));
  }

  varianceClass(variance: number | null): string {
    if (variance === null) {
      return 'text-muted';
    }
    if (variance > 0.01) {
      return 'text-ahead';
    }
    if (variance < -0.01) {
      return 'text-behind';
    }
    return 'text-ontrack';
  }
}
