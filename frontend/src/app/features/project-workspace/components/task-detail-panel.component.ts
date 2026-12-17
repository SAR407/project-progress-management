// import { CommonModule } from '@angular/common';
// import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
// import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// import { MatButtonModule } from '@angular/material/button';
// import { MatDividerModule } from '@angular/material/divider';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatIconModule } from '@angular/material/icon';
// import { MatInputModule } from '@angular/material/input';
// import { MatSelectModule } from '@angular/material/select';
// import { MatSliderModule } from '@angular/material/slider';
// import {
//   TASK_STATUS_OPTIONS,
//   TaskProgressNode,
//   TaskStatus,
//   UpdateLeafProgressPayload
// } from '../../../models/progress.model';
// import { PercentDisplayPipe } from '../../../pipes/percent-display.pipe';
// import { TaskStatusLabelPipe, TaskTypeLabelPipe } from '../../../pipes/schedule-label.pipe';
// import { ProgressComparisonBarComponent } from '../../../shared/components/progress-comparison-bar.component';
// import { ScheduleBadgeComponent } from '../../../shared/components/schedule-badge.component';
// import { percentageRangeValidator } from '../../../validators/date-range.validator';

// @Component({
//   selector: 'app-task-detail-panel',
//   standalone: true,
//   imports: [
//     CommonModule,
//     ReactiveFormsModule,
//     MatButtonModule,
//     MatDividerModule,
//     MatFormFieldModule,
//     MatIconModule,
//     MatInputModule,
//     MatSelectModule,
//     MatSliderModule,
//     PercentDisplayPipe,
//     TaskStatusLabelPipe,
//     TaskTypeLabelPipe,
//     ProgressComparisonBarComponent,
//     ScheduleBadgeComponent
//   ],
//   template: `
//     <div class="enterprise-card detail-card" *ngIf="task; else selectPrompt">
//       <div class="detail-head">
//         <div>
//           <span class="level-chip">{{ task.taskType | taskTypeLabel }}</span>
//           <h3>{{ task.taskName }}</h3>
//           <p class="date-range mono-num" *ngIf="task.startDate || task.endDate">
//             {{ task.startDate || '—' }} &rarr; {{ task.endDate || '—' }}
//           </p>
//         </div>
//         <app-schedule-badge [indicator]="task.scheduleIndicator"></app-schedule-badge>
//       </div>

//       <mat-divider></mat-divider>

//       <!-- Progress Comparison Summary -->
//       <div class="section-block">
//         <app-progress-comparison-bar
//           [planned]="task.plannedProgress"
//           [actual]="task.actualProgress"
//           [indicator]="task.scheduleIndicator"
//         ></app-progress-comparison-bar>

//         <div class="metric-strip">
//           <div class="mini-stat">
//             <span class="mini-label">Variance</span>
//             <span class="mini-val mono-num" [ngClass]="varianceClass(task.progressVariance)">
//               {{ task.progressVariance | percentDisplay:true }}
//             </span>
//           </div>
//           <div class="mini-stat">
//             <span class="mini-label">Current Status</span>
//             <span class="mini-val">{{ task.status | taskStatusLabel }}</span>
//           </div>
//           <div class="mini-stat">
//             <span class="mini-label">Actual Source</span>
//             <span class="mini-val">{{ sourceLabel }}</span>
//           </div>
//         </div>
//       </div>

//       <!-- Leaf Task Working-Day Breakdown & Progress Form -->
//       <ng-container *ngIf="task.taskType === 'LEAF_TASK'; else parentReadOnlyTpl">
//         <div class="section-block" *ngIf="task.workingDays as wd">
//           <h4>Working-Day Breakdown</h4>
//           <div class="wd-grid">
//             <div class="wd-box">
//               <span class="wd-num mono-num">{{ wd.plannedWorkingDays }}</span>
//               <span class="wd-lbl">Planned Working Days</span>
//             </div>
//             <div class="wd-box">
//               <span class="wd-num mono-num">{{ wd.elapsedWorkingDays }}</span>
//               <span class="wd-lbl">Elapsed Working Days</span>
//             </div>
//             <div class="wd-box">
//               <span class="wd-num mono-num">{{ wd.remainingWorkingDays }}</span>
//               <span class="wd-lbl">Remaining Working Days</span>
//             </div>
//           </div>
//           <div class="calc-status-note" *ngIf="wd.calculationStatus !== 'CALCULATED'">
//             Planned progress status: <strong>{{ wd.calculationStatus }}</strong>
//           </div>
//         </div>

//         <mat-divider></mat-divider>

//         <form class="section-block progress-form" [formGroup]="form" (ngSubmit)="submit()">
//           <div class="form-header">
//             <h4>Update Leaf Task Progress</h4>
//             <button
//               mat-button
//               type="button"
//               color="primary"
//               (click)="clearPercentage()"
//               [disabled]="form.get('activePercentage')?.value === null"
//             >
//               Use Status Fallback
//             </button>
//           </div>

//           <mat-form-field appearance="outline" class="full-width">
//             <mat-label>Task Status</mat-label>
//             <mat-select formControlName="status">
//               <mat-option *ngFor="let opt of statusOptions" [value]="opt.value">
//                 {{ opt.label }} (Fallback: {{ opt.fallback }}%)
//               </mat-option>
//             </mat-select>
//           </mat-form-field>

//           <mat-form-field appearance="outline" class="full-width">
//             <mat-label>Actual Percentage (0–100, leave empty for status fallback)</mat-label>
//             <input
//               matInput
//               type="number"
//               min="0"
//               max="100"
//               step="1"
//               formControlName="activePercentage"
//               placeholder="e.g. 75 (or blank for status estimation)"
//             />
//             <span matTextSuffix>%</span>
//             <mat-error *ngIf="form.get('activePercentage')?.hasError('percentageRange')">
//               Must be a finite number between 0 and 100.
//             </mat-error>
//           </mat-form-field>

//           <div class="slider-row">
//             <span class="slider-label">Quick Slider:</span>
//             <mat-slider min="0" max="100" step="5" discrete class="progress-slider">
//               <input matSliderThumb [value]="sliderNumericValue" (valueChange)="onSliderChange($event)" />
//             </mat-slider>
//           </div>

//           <button
//             mat-flat-button
//             color="primary"
//             type="submit"
//             class="save-btn"
//             [disabled]="form.invalid || saving"
//           >
//             <mat-icon>save</mat-icon>
//             {{ saving ? 'Saving...' : 'Save Progress' }}
//           </button>
//         </form>
//       </ng-container>

//       <!-- Parent Read-Only Aggregation Info -->
//       <ng-template #parentReadOnlyTpl>
//         <div class="section-block">
//           <div class="info-banner">
//             <mat-icon>lock_outline</mat-icon>
//             <div>
//               <strong>Parent Aggregation Rule</strong><br />
//               Manual progress editing is disabled for {{ task.taskType | taskTypeLabel }} items.
//               Progress is calculated automatically as the arithmetic mean of its
//               <strong>{{ task.childCount }}</strong> immediate
//               {{ task.childCount === 1 ? 'child' : 'children' }}.
//             </div>
//           </div>
//         </div>
//       </ng-template>
//     </div>

//     <ng-template #selectPrompt>
//       <div class="enterprise-card detail-empty">
//         <mat-icon>touch_app</mat-icon>
//         <h4>Select a Task</h4>
//         <p>
//           Click any Phase, Task Group, or Leaf Task in the hierarchy to view working-day details or update leaf task progress.
//         </p>
//       </div>
//     </ng-template>
//   `,
//   styles: [`
//     .detail-card {
//       padding: 20px;
//       position: sticky;
//       top: 16px;
//     }
//     .detail-empty {
//       padding: 40px 24px;
//       text-align: center;
//       color: var(--text-secondary);
//     }
//     .detail-empty mat-icon {
//       font-size: 38px;
//       width: 38px;
//       height: 38px;
//       color: var(--text-muted);
//     }
//     .detail-head {
//       display: flex;
//       justify-content: space-between;
//       align-items: flex-start;
//       gap: 10px;
//       margin-bottom: 14px;
//     }
//     .level-chip {
//       display: inline-block;
//       font-size: 11px;
//       font-weight: 700;
//       text-transform: uppercase;
//       letter-spacing: 0.04em;
//       color: var(--brand-primary);
//       background: var(--brand-primary-soft);
//       padding: 2px 8px;
//       border-radius: 6px;
//       margin-bottom: 6px;
//     }
//     h3 {
//       margin: 0;
//       font-size: 17px;
//       font-weight: 600;
//     }
//     h4 {
//       margin: 0 0 10px;
//       font-size: 14px;
//       font-weight: 600;
//     }
//     .date-range {
//       margin: 4px 0 0;
//       font-size: 12px;
//       color: var(--text-muted);
//     }
//     .section-block {
//       padding: 16px 0 6px;
//     }
//     .metric-strip {
//       display: grid;
//       grid-template-columns: repeat(3, 1fr);
//       gap: 8px;
//       margin-top: 14px;
//     }
//     .mini-stat {
//       background: var(--bg-subtle);
//       border: 1px solid var(--border-subtle);
//       border-radius: 8px;
//       padding: 8px 10px;
//       display: flex;
//       flex-direction: column;
//       gap: 2px;
//     }
//     .mini-label {
//       font-size: 10px;
//       text-transform: uppercase;
//       color: var(--text-muted);
//       font-weight: 600;
//     }
//     .mini-val {
//       font-size: 12px;
//       font-weight: 600;
//     }
//     .wd-grid {
//       display: grid;
//       grid-template-columns: repeat(3, 1fr);
//       gap: 8px;
//     }
//     .wd-box {
//       border: 1px solid var(--border-subtle);
//       background: var(--bg-subtle);
//       border-radius: 8px;
//       padding: 10px 8px;
//       text-align: center;
//       display: flex;
//       flex-direction: column;
//       gap: 2px;
//     }
//     .wd-num {
//       font-size: 20px;
//       font-weight: 700;
//       color: var(--text-primary);
//     }
//     .wd-lbl {
//       font-size: 11px;
//       color: var(--text-muted);
//       line-height: 1.25;
//     }
//     .calc-status-note {
//       margin-top: 8px;
//       font-size: 12px;
//       color: #b45309;
//     }
//     .progress-form {
//       display: flex;
//       flex-direction: column;
//       gap: 10px;
//     }
//     .form-header {
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//     }
//     .form-header h4 {
//       margin: 0;
//     }
//     .full-width {
//       width: 100%;
//     }
//     .slider-row {
//       display: flex;
//       align-items: center;
//       gap: 10px;
//       margin-top: -6px;
//     }
//     .slider-label {
//       font-size: 12px;
//       color: var(--text-muted);
//       white-space: nowrap;
//     }
//     .progress-slider {
//       flex: 1;
//     }
//     .save-btn {
//       width: 100%;
//     }
//   `]
// })
// export class TaskDetailPanelComponent implements OnChanges {
//   @Input() task: TaskProgressNode | null = null;
//   @Input() saving = false;

//   @Output() saveProgress = new EventEmitter<{
//     taskId: string;
//     payload: UpdateLeafProgressPayload;
//   }>();

//   readonly statusOptions = TASK_STATUS_OPTIONS;
//   readonly form: FormGroup;

//   constructor(private readonly fb: FormBuilder) {
//     this.form = this.fb.group({
//       status: ['NOT_STARTED' as TaskStatus, [Validators.required]],
//       activePercentage: [null as number | null, [percentageRangeValidator()]]
//     });
//   }

//   ngOnChanges(): void {
//     if (this.task) {
//       this.form.reset(
//         {
//           status: this.task.status,
//           activePercentage: this.task.activePercentage
//         },
//         { emitEvent: false }
//       );
//     }
//   }

//   get sourceLabel(): string {
//     if (!this.task) {
//       return '';
//     }
//     switch (this.task.actualProgressSource) {
//       case 'EXPLICIT_PERCENTAGE':
//         return 'Explicit %';
//       case 'STATUS_FALLBACK':
//         return 'Status Fallback (Est.)';
//       case 'AGGREGATED_MEAN':
//         return 'Aggregated Mean';
//       default:
//         return 'Unavailable';
//     }
//   }

//   get sliderNumericValue(): number {
//     const val = this.form.get('activePercentage')?.value;
//     if (val === null || val === undefined || val === '' || !Number.isFinite(Number(val))) {
//       return this.task?.actualProgress ?? 0;
//     }
//     return Math.max(0, Math.min(100, Number(val)));
//   }

//   onSliderChange(value: number): void {
//     this.form.patchValue({ activePercentage: value });
//     this.form.markAsDirty();
//   }

//   clearPercentage(): void {
//     this.form.patchValue({ activePercentage: null });
//     this.form.markAsDirty();
//   }

//   varianceClass(variance: number | null): string {
//     if (variance === null) {
//       return 'text-muted';
//     }
//     if (variance > 0.01) {
//       return 'text-ahead';
//     }
//     if (variance < -0.01) {
//       return 'text-behind';
//     }
//     return 'text-ontrack';
//   }

//   submit(): void {
//     if (!this.task || this.task.taskType !== 'LEAF_TASK' || this.form.invalid) {
//       this.form.markAllAsTouched();
//       return;
//     }

//     const raw = this.form.value;
//     const rawPct = raw.activePercentage;
//     const payload: UpdateLeafProgressPayload = {
//       status: raw.status as TaskStatus,
//       activePercentage:
//         rawPct === null || rawPct === undefined || rawPct === ''
//           ? null
//           : Number(rawPct)
//     };

//     this.saveProgress.emit({ taskId: this.task.taskId, payload });
//   }
// }
//-----------------

import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import {
  TASK_STATUS_OPTIONS,
  TaskProgressNode,
  TaskStatus,
  UpdateLeafProgressPayload
} from '../../../models/progress.model';
import { PercentDisplayPipe } from '../../../pipes/percent-display.pipe';
import { TaskStatusLabelPipe, TaskTypeLabelPipe } from '../../../pipes/schedule-label.pipe';
import { ProgressComparisonBarComponent } from '../../../shared/components/progress-comparison-bar.component';
import { ScheduleBadgeComponent } from '../../../shared/components/schedule-badge.component';
import { percentageRangeValidator } from '../../../validators/date-range.validator';

@Component({
  selector: 'app-task-detail-panel',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSliderModule,
    PercentDisplayPipe,
    TaskStatusLabelPipe,
    TaskTypeLabelPipe,
    ProgressComparisonBarComponent,
    ScheduleBadgeComponent
  ],
  template: `
    <div class="enterprise-card detail-card" *ngIf="task; else selectPrompt">
      <div class="detail-head">
        <div>
          <span class="level-chip">{{ task.taskType | taskTypeLabel }}</span>
          <h3>{{ task.taskName }}</h3>
          <p class="date-range mono-num">
            {{ task.taskType === 'LEAF_TASK' ? 'Task Schedule' : 'Calculated Schedule' }}:
            {{ task.startDate || 'Not Scheduled' }} &rarr; {{ task.endDate || 'Not Scheduled' }}
          </p>
        </div>
        <app-schedule-badge [indicator]="task.scheduleIndicator"></app-schedule-badge>
      </div>

      <mat-divider></mat-divider>

      <!-- Progress Comparison Summary -->
      <div class="section-block">
        <app-progress-comparison-bar
          [planned]="task.plannedProgress"
          [actual]="task.actualProgress"
          [indicator]="task.scheduleIndicator"
        ></app-progress-comparison-bar>

        <div class="metric-strip">
          <div class="mini-stat">
            <span class="mini-label">Variance</span>
            <span class="mini-val mono-num" [ngClass]="varianceClass(task.progressVariance)">
              {{ task.progressVariance | percentDisplay:true }}
            </span>
          </div>
          <div class="mini-stat">
            <span class="mini-label">Current Status</span>
            <span class="mini-val">{{ task.status | taskStatusLabel }}</span>
          </div>
          <div class="mini-stat">
            <span class="mini-label">Actual Source</span>
            <span class="mini-val">{{ sourceLabel }}</span>
          </div>
        </div>
      </div>

      <!-- Leaf Task Working-Day Breakdown & Progress Form -->
      <ng-container *ngIf="task.taskType === 'LEAF_TASK'; else parentReadOnlyTpl">
        <div class="section-block" *ngIf="task.workingDays as wd">
          <h4>Working-Day Breakdown</h4>
          <div class="wd-grid">
            <div class="wd-box">
              <span class="wd-num mono-num">{{ wd.plannedWorkingDays }}</span>
              <span class="wd-lbl">Planned Working Days</span>
            </div>
            <div class="wd-box">
              <span class="wd-num mono-num">{{ wd.elapsedWorkingDays }}</span>
              <span class="wd-lbl">Elapsed Working Days</span>
            </div>
            <div class="wd-box">
              <span class="wd-num mono-num">{{ wd.remainingWorkingDays }}</span>
              <span class="wd-lbl">Remaining Working Days</span>
            </div>
          </div>
          <div class="calc-status-note" *ngIf="wd.calculationStatus !== 'CALCULATED'">
            Planned progress status: <strong>{{ wd.calculationStatus }}</strong>
          </div>
        </div>

        <mat-divider></mat-divider>

        <form class="section-block progress-form" [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-header">
            <h4>Update Leaf Task Progress</h4>
            <button
              mat-button
              type="button"
              color="primary"
              (click)="clearPercentage()"
              [disabled]="form.get('activePercentage')?.value === null"
            >
              Use Status Fallback
            </button>
          </div>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Task Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let opt of statusOptions" [value]="opt.value">
                {{ opt.label }} (Fallback: {{ opt.fallback }}%)
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Actual Percentage (0–100, leave empty for status fallback)</mat-label>
            <input
              matInput
              type="number"
              min="0"
              max="100"
              step="1"
              formControlName="activePercentage"
              placeholder="e.g. 75 (or blank for status estimation)"
            />
            <span matTextSuffix>%</span>
            <mat-error *ngIf="form.get('activePercentage')?.hasError('percentageRange')">
              Must be a finite number between 0 and 100.
            </mat-error>
          </mat-form-field>

          <div class="slider-row">
            <span class="slider-label">Quick Slider:</span>
            <mat-slider min="0" max="100" step="5" discrete class="progress-slider">
              <input matSliderThumb [value]="sliderNumericValue" (valueChange)="onSliderChange($event)" />
            </mat-slider>
          </div>

          <button
            mat-flat-button
            color="primary"
            type="submit"
            class="save-btn"
            [disabled]="form.invalid || saving"
          >
            <mat-icon>save</mat-icon>
            {{ saving ? 'Saving...' : 'Save Progress' }}
          </button>
        </form>
      </ng-container>

      <!-- Parent Read-Only Aggregation Info -->
      <ng-template #parentReadOnlyTpl>
        <div class="section-block">
          <div class="info-banner">
            <mat-icon>lock_outline</mat-icon>
            <div>
              <strong>Parent Aggregation Rule</strong><br />
              Manual progress editing is disabled for {{ task.taskType | taskTypeLabel }} items.
              Progress is calculated automatically as the arithmetic mean of its
              <strong>{{ task.childCount }}</strong> immediate
              {{ task.childCount === 1 ? 'child' : 'children' }}.<br />
              Start date is the earliest scheduled child start date, and end date
              is the latest scheduled child end date. These dates are rolled up
              recursively from leaf tasks and cannot be edited manually.
            </div>
          </div>
        </div>
      </ng-template>
    </div>

    <ng-template #selectPrompt>
      <div class="enterprise-card detail-empty">
        <mat-icon>touch_app</mat-icon>
        <h4>Select a Task</h4>
        <p>
          Click any Phase, Task Group, or Leaf Task in the hierarchy to view working-day details or update leaf task progress.
        </p>
      </div>
    </ng-template>
  `,
  styles: [`
    .detail-card {
      padding: 20px;
      position: sticky;
      top: 16px;
    }
    .detail-empty {
      padding: 40px 24px;
      text-align: center;
      color: var(--text-secondary);
    }
    .detail-empty mat-icon {
      font-size: 38px;
      width: 38px;
      height: 38px;
      color: var(--text-muted);
    }
    .detail-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 14px;
    }
    .level-chip {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--brand-primary);
      background: var(--brand-primary-soft);
      padding: 2px 8px;
      border-radius: 6px;
      margin-bottom: 6px;
    }
    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
    }
    h4 {
      margin: 0 0 10px;
      font-size: 14px;
      font-weight: 600;
    }
    .date-range {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }
    .section-block {
      padding: 16px 0 6px;
    }
    .metric-strip {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-top: 14px;
    }
    .mini-stat {
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .mini-label {
      font-size: 10px;
      text-transform: uppercase;
      color: var(--text-muted);
      font-weight: 600;
    }
    .mini-val {
      font-size: 12px;
      font-weight: 600;
    }
    .wd-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .wd-box {
      border: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
      border-radius: 8px;
      padding: 10px 8px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .wd-num {
      font-size: 20px;
      font-weight: 700;
      color: var(--text-primary);
    }
    .wd-lbl {
      font-size: 11px;
      color: var(--text-muted);
      line-height: 1.25;
    }
    .calc-status-note {
      margin-top: 8px;
      font-size: 12px;
      color: #b45309;
    }
    .progress-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .form-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .form-header h4 {
      margin: 0;
    }
    .full-width {
      width: 100%;
    }
    .slider-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: -6px;
    }
    .slider-label {
      font-size: 12px;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .progress-slider {
      flex: 1;
    }
    .save-btn {
      width: 100%;
    }
  `]
})
export class TaskDetailPanelComponent implements OnChanges {
  @Input() task: TaskProgressNode | null = null;
  @Input() saving = false;

  @Output() saveProgress = new EventEmitter<{
    taskId: string;
    payload: UpdateLeafProgressPayload;
  }>();

  readonly statusOptions = TASK_STATUS_OPTIONS;
  readonly form: FormGroup;

  constructor(private readonly fb: FormBuilder) {
    this.form = this.fb.group({
      status: ['NOT_STARTED' as TaskStatus, [Validators.required]],
      activePercentage: [null as number | null, [percentageRangeValidator()]]
    });
  }

  ngOnChanges(): void {
    if (this.task) {
      this.form.reset(
        {
          status: this.task.status,
          activePercentage: this.task.activePercentage
        },
        { emitEvent: false }
      );
    }
  }

  get sourceLabel(): string {
    if (!this.task) {
      return '';
    }
    switch (this.task.actualProgressSource) {
      case 'EXPLICIT_PERCENTAGE':
        return 'Explicit %';
      case 'STATUS_FALLBACK':
        return 'Status Fallback (Est.)';
      case 'AGGREGATED_MEAN':
        return 'Aggregated Mean';
      default:
        return 'Unavailable';
    }
  }

  get sliderNumericValue(): number {
    const val = this.form.get('activePercentage')?.value;
    if (val === null || val === undefined || val === '' || !Number.isFinite(Number(val))) {
      return this.task?.actualProgress ?? 0;
    }
    return Math.max(0, Math.min(100, Number(val)));
  }

  onSliderChange(value: number): void {
    this.form.patchValue({ activePercentage: value });
    this.form.markAsDirty();
  }

  clearPercentage(): void {
    this.form.patchValue({ activePercentage: null });
    this.form.markAsDirty();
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

  submit(): void {
    if (!this.task || this.task.taskType !== 'LEAF_TASK' || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.value;
    const rawPct = raw.activePercentage;
    const payload: UpdateLeafProgressPayload = {
      status: raw.status as TaskStatus,
      activePercentage:
        rawPct === null || rawPct === undefined || rawPct === ''
          ? null
          : Number(rawPct)
    };

    this.saveProgress.emit({ taskId: this.task.taskId, payload });
  }
}
