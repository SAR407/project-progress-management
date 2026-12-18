import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CalculationMethod,
  CreateTaskPayload,
  PercentageValidationMode,
  TASK_STATUS_OPTIONS,
  TaskProgressNode,
  TaskStatus,
  TaskType
} from '../../models/progress.model';
import { PercentDisplayPipe } from '../../pipes/percent-display.pipe';
import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
import {
  dateRangeValidator,
  manualPercentageValidator,
  nonWhitespaceValidator,
  percentageRangeValidator
} from '../../validators/date-range.validator';

export interface TaskParentOption {
  taskId: string;
  taskName: string;
  taskType: TaskType;
  depth: number;
  effectivePercentage: number | null;
  existingManualSiblingSum: number;
  existingAutoSiblingCount: number;
}

export interface TaskFormDialogData {
  mode: 'create' | 'edit';
  calculationMethod?: CalculationMethod;
  percentageValidationMode?: PercentageValidationMode;
  rootManualSum?: number;
  rootAutoCount?: number;
  task?: TaskProgressNode;
  defaultTaskType?: TaskType;
  defaultParentId?: string | null;
  parentOptions: TaskParentOption[];
}

@Component({
  selector: 'app-task-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatIconModule,
    PercentDisplayPipe
  ],
  template: `
    <h2 mat-dialog-title>
      {{ data.mode === 'create' ? 'Create Task' : 'Edit Task' }}
    </h2>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-grid">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Task Name</mat-label>
          <input
            matInput
            formControlName="taskName"
            placeholder="e.g. API Development"
            maxlength="200"
            required
          />
          <mat-error *ngIf="form.get('taskName')?.hasError('required')">
            Task name is required.
          </mat-error>
          <mat-error *ngIf="form.get('taskName')?.hasError('whitespace')">
            Task name cannot be blank whitespace.
          </mat-error>
        </mat-form-field>

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Hierarchy Level (Task Type)</mat-label>
            <mat-select formControlName="taskType">
              <mat-option value="PHASE" [disabled]="hasParentSelected">Phase (Root Level)</mat-option>
              <mat-option value="TASK_GROUP">Task Group (Container)</mat-option>
              <mat-option value="LEAF_TASK" [disabled]="hasChildren">Leaf Task (Work Item)</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Parent Task</mat-label>
            <mat-select formControlName="parentId">
              <mat-option [value]="null">
                None (Project Root)
              </mat-option>
              <mat-option
                *ngFor="let parent of availableParents"
                [value]="parent.taskId"
              >
                {{ indent(parent.depth) }}{{ parent.taskName }} ({{ parent.taskType === 'PHASE' ? 'Phase' : 'Group' }})
              </mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <!-- Milestone Percentage Allocation Section -->
        <div class="milestone-box" *ngIf="isMilestoneProject">
          <div class="milestone-head">
            <span class="milestone-title">Milestone Project-Level Allocation</span>
            <mat-button-toggle-group formControlName="allocationMode" aria-label="Percentage assignment type">
              <mat-button-toggle value="AUTOMATIC">Automatic</mat-button-toggle>
              <mat-button-toggle value="MANUAL">Manual</mat-button-toggle>
            </mat-button-toggle-group>
          </div>

          <div class="alloc-metrics">
            <div class="alloc-stat">
              <span class="alloc-lbl">Parent Allocation</span>
              <span class="alloc-val mono-num">{{ parentEffectiveAllocation | percentDisplay }}</span>
            </div>
            <div class="alloc-stat">
              <span class="alloc-lbl">Manual Siblings</span>
              <span class="alloc-val mono-num">{{ otherManualSiblingSum | percentDisplay }}</span>
            </div>
            <div class="alloc-stat">
              <span class="alloc-lbl">Remaining Available</span>
              <span class="alloc-val mono-num" [class.text-behind]="remainingAvailable < 0">
                {{ remainingAvailable | percentDisplay }}
              </span>
            </div>
            <div class="alloc-stat">
              <span class="alloc-lbl">Est. Effective %</span>
              <span class="alloc-val mono-num text-ontrack">{{ estimatedEffectivePercentage | percentDisplay }}</span>
            </div>
          </div>

          <mat-form-field appearance="outline" class="full-width" *ngIf="isManualAllocation">
            <mat-label>Manual Project Percentage (%)</mat-label>
            <input
              matInput
              type="number"
              min="0"
              [max]="validationMode === 'FLEXIBLE' ? 1000 : 100"
              step="0.01"
              formControlName="manualPercentage"
              placeholder="Absolute contribution to the 100% project"
            />
            <span matTextSuffix>%</span>
            <mat-hint>Absolute share of the 100% total project (not relative to parent).</mat-hint>
            <mat-error *ngIf="form.get('manualPercentage')?.hasError('required')">
              Enter a manual percentage or switch to Automatic.
            </mat-error>
            <mat-error *ngIf="form.get('manualPercentage')?.hasError('percentageRange')">
              Value must be between 0 and 100 in {{ validationMode }} mode.
            </mat-error>
            <mat-error *ngIf="form.get('manualPercentage')?.hasError('invalidManualPercentage')">
              Value must be a finite number >= 0.
            </mat-error>
          </mat-form-field>

          <div class="alloc-warning" *ngIf="allocationPreviewWarning">
            <mat-icon>warning_amber</mat-icon>
            <span>{{ allocationPreviewWarning }}</span>
          </div>
        </div>

        <div class="date-row" *ngIf="selectedTaskType === 'LEAF_TASK'">
          <mat-form-field appearance="outline">
            <mat-label>Start Date (Required)</mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate" />
            <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
            <mat-error *ngIf="form.get('startDate')?.hasError('required')">
              Start date is required for leaf tasks.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>End Date (Required)</mat-label>
            <input matInput [matDatepicker]="endPicker" formControlName="endDate" />
            <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
            <mat-error *ngIf="form.get('endDate')?.hasError('required')">
              End date is required for leaf tasks.
            </mat-error>
          </mat-form-field>
        </div>

        <div class="form-error" *ngIf="selectedTaskType === 'LEAF_TASK' && form.hasError('dateRangeInvalid')">
          End date cannot be earlier than start date.
        </div>

        <div class="two-col" *ngIf="selectedTaskType === 'LEAF_TASK'">
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let opt of statusOptions" [value]="opt.value">
                {{ opt.label }} (Fallback: {{ opt.fallback }}%)
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Actual Percentage (0–100, optional)</mat-label>
            <input
              matInput
              type="number"
              min="0"
              max="100"
              step="1"
              formControlName="activePercentage"
              placeholder="Leave blank to use status fallback"
            />
            <mat-error *ngIf="form.get('activePercentage')?.hasError('percentageRange')">
              Percentage must be between 0 and 100.
            </mat-error>
          </mat-form-field>
        </div>

        <div class="info-banner" *ngIf="selectedTaskType !== 'LEAF_TASK'">
          <mat-icon>info</mat-icon>
          <span>
            Parent task progress and dates are automatically aggregated from child tasks.
            {{
              isMilestoneProject
                ? 'Milestone parent contribution equals the SUM of immediate child contributions.'
                : 'Duration-based parent progress equals the arithmetic mean of immediate children.'
            }}
          </span>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-stroked-button type="button" (click)="dialogRef.close()">
          Cancel
        </button>
        <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">
          {{ data.mode === 'create' ? 'Create Task' : 'Save Changes' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .form-grid {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 8px;
      min-width: min(560px, 86vw);
    }
    .full-width {
      width: 100%;
    }
    .two-col, .date-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 600px) {
      .two-col, .date-row {
        grid-template-columns: 1fr;
      }
    }
    .milestone-box {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .milestone-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .milestone-title {
      font-weight: 600;
      font-size: 13px;
    }
    .alloc-metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
    }
    @media (max-width: 600px) {
      .alloc-metrics {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    .alloc-stat {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 7px 9px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .alloc-lbl {
      font-size: 10px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 600;
    }
    .alloc-val {
      font-size: 13px;
      font-weight: 700;
    }
    .alloc-warning {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 12px;
      color: #9a3412;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .alloc-warning mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }
    .form-error {
      color: #b91c1c;
      font-size: 12px;
      margin-top: -4px;
    }
  `]
})
export class TaskFormDialogComponent implements OnInit {
  readonly statusOptions = TASK_STATUS_OPTIONS;
  readonly form: FormGroup;
  readonly hasChildren: boolean;
  readonly isMilestoneProject: boolean;
  readonly validationMode: PercentageValidationMode;

  constructor(
    private readonly fb: FormBuilder,
    public readonly dialogRef: MatDialogRef<TaskFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: TaskFormDialogData
  ) {
    this.hasChildren = Boolean(data.task && data.task.children.length > 0);
    this.isMilestoneProject = data.calculationMethod === 'MILESTONE_BASED';
    this.validationMode = data.percentageValidationMode || 'STRICT';

    const initialType: TaskType =
      data.task?.taskType || data.defaultTaskType || 'LEAF_TASK';
    const initialParentId =
      data.task !== undefined ? data.task.parentId : (data.defaultParentId ?? null);
    const hasManualPct =
      data.task?.manualPercentage !== null && data.task?.manualPercentage !== undefined;

    this.form = this.fb.group(
      {
        taskName: [
          data.task?.taskName || '',
          [Validators.required, nonWhitespaceValidator()]
        ],
        taskType: [
          { value: initialType, disabled: data.mode === 'edit' },
          [Validators.required]
        ],
        parentId: [initialParentId],
        allocationMode: [hasManualPct ? 'MANUAL' : 'AUTOMATIC'],
        manualPercentage: [
          data.task?.manualPercentage ?? null,
          [manualPercentageValidator(this.validationMode)]
        ],
        startDate: [
          initialType === 'LEAF_TASK' ? civilStringToLocalDate(data.task?.startDate) : null
        ],
        endDate: [
          initialType === 'LEAF_TASK' ? civilStringToLocalDate(data.task?.endDate) : null
        ],
        status: [data.task?.status || 'NOT_STARTED', [Validators.required]],
        activePercentage: [
          data.task?.activePercentage ?? null,
          [percentageRangeValidator()]
        ]
      },
      { validators: [dateRangeValidator('startDate', 'endDate')] }
    );
  }

  ngOnInit(): void {
    this.syncValidatorsForType(this.selectedTaskType);
    this.syncManualPercentageValidators();

    this.form.get('taskType')?.valueChanges.subscribe((type: TaskType) => {
      if (type === 'PHASE') {
        this.form.patchValue({ parentId: null }, { emitEvent: false });
      } else if (!this.form.get('parentId')?.value && this.availableParents.length > 0) {
        this.form.patchValue(
          { parentId: this.availableParents[0].taskId },
          { emitEvent: false }
        );
      }
      this.syncValidatorsForType(type);
    });

    this.form.get('allocationMode')?.valueChanges.subscribe((mode: string) => {
      if (mode === 'AUTOMATIC') {
        this.form.patchValue({ manualPercentage: null }, { emitEvent: false });
      }
      this.syncManualPercentageValidators();
    });
  }

  get selectedTaskType(): TaskType {
    return this.form.getRawValue().taskType as TaskType;
  }

  get hasParentSelected(): boolean {
    return Boolean(this.form.get('parentId')?.value);
  }

  get isManualAllocation(): boolean {
    return this.form.get('allocationMode')?.value === 'MANUAL';
  }

  get availableParents(): TaskParentOption[] {
    const editingId = this.data.task?.taskId;
    return this.data.parentOptions.filter((opt) => opt.taskId !== editingId);
  }

  get parentEffectiveAllocation(): number {
    const parentId = this.form.get('parentId')?.value as string | null;
    if (!parentId) {
      return 100;
    }
    const parent = this.data.parentOptions.find((p) => p.taskId === parentId);
    return parent?.effectivePercentage ?? 100;
  }

  get otherManualSiblingSum(): number {
    const parentId = this.form.get('parentId')?.value as string | null;
    let baseSum = 0;
    if (!parentId) {
      baseSum = this.data.rootManualSum ?? 0;
    } else {
      const parent = this.data.parentOptions.find((p) => p.taskId === parentId);
      baseSum = parent?.existingManualSiblingSum ?? 0;
    }

    // Subtract current task's existing manual allocation if editing under the same parent
    if (
      this.data.mode === 'edit' &&
      this.data.task &&
      this.data.task.parentId === parentId &&
      this.data.task.manualPercentage !== null
    ) {
      baseSum = Math.max(0, baseSum - this.data.task.manualPercentage);
    }
    return Math.round(baseSum * 100) / 100;
  }

  get otherAutoSiblingCount(): number {
    const parentId = this.form.get('parentId')?.value as string | null;
    let baseCount = 0;
    if (!parentId) {
      baseCount = this.data.rootAutoCount ?? 0;
    } else {
      const parent = this.data.parentOptions.find((p) => p.taskId === parentId);
      baseCount = parent?.existingAutoSiblingCount ?? 0;
    }

    if (
      this.data.mode === 'edit' &&
      this.data.task &&
      this.data.task.parentId === parentId &&
      this.data.task.manualPercentage === null
    ) {
      baseCount = Math.max(0, baseCount - 1);
    }
    return baseCount;
  }

  get remainingAvailable(): number {
    return Math.round((this.parentEffectiveAllocation - this.otherManualSiblingSum) * 100) / 100;
  }

  get estimatedEffectivePercentage(): number {
    const parentAlloc = this.parentEffectiveAllocation;
    if (this.isManualAllocation) {
      const raw = Number(this.form.get('manualPercentage')?.value);
      if (!Number.isFinite(raw) || raw < 0) {
        return 0;
      }
      if (this.validationMode === 'NORMALIZATION') {
        const totalManual = this.otherManualSiblingSum + raw;
        if (this.otherAutoSiblingCount === 0 && totalManual > 0) {
          return Math.round(((raw / totalManual) * parentAlloc) * 100) / 100;
        }
        if (totalManual > parentAlloc && totalManual > 0) {
          return Math.round(((raw / totalManual) * parentAlloc) * 100) / 100;
        }
      }
      return Math.round(raw * 100) / 100;
    }

    const remaining = Math.max(0, parentAlloc - this.otherManualSiblingSum);
    const autoCount = this.otherAutoSiblingCount + 1;
    return Math.round((remaining / autoCount) * 100) / 100;
  }

  get allocationPreviewWarning(): string | null {
    if (!this.isMilestoneProject) {
      return null;
    }
    if (this.isManualAllocation) {
      const raw = Number(this.form.get('manualPercentage')?.value);
      if (Number.isFinite(raw) && raw + this.otherManualSiblingSum > this.parentEffectiveAllocation + 1e-6) {
        const total = Math.round((raw + this.otherManualSiblingSum) * 100) / 100;
        if (this.validationMode === 'STRICT') {
          return `Total manual allocations (${total}%) exceed parent allocation (${this.parentEffectiveAllocation}%). Strict mode will reject saving.`;
        }
        if (this.validationMode === 'NORMALIZATION') {
          return `Manual allocations (${total}%) exceed ${this.parentEffectiveAllocation}%. Normalization mode will scale siblings proportionally while preserving your original input.`;
        }
        return `Over-allocated (${total}% vs ${this.parentEffectiveAllocation}%). Flexible mode will mark progress as provisional.`;
      }
    }
    return null;
  }

  indent(depth: number): string {
    return depth > 0 ? '— '.repeat(depth) : '';
  }

  private syncManualPercentageValidators(): void {
    const manualCtrl = this.form.get('manualPercentage');
    if (this.isMilestoneProject && this.isManualAllocation) {
      manualCtrl?.enable({ emitEvent: false });
      manualCtrl?.setValidators([
        Validators.required,
        manualPercentageValidator(this.validationMode)
      ]);
    } else {
      manualCtrl?.clearValidators();
      manualCtrl?.disable({ emitEvent: false });
    }
    manualCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  private syncValidatorsForType(type: TaskType): void {
    const startCtrl = this.form.get('startDate');
    const endCtrl = this.form.get('endDate');
    const parentCtrl = this.form.get('parentId');
    const percentageCtrl = this.form.get('activePercentage');

    if (type === 'LEAF_TASK') {
      percentageCtrl?.enable({ emitEvent: false });
      startCtrl?.enable({ emitEvent: false });
      endCtrl?.enable({ emitEvent: false });
      startCtrl?.setValidators([Validators.required]);
      endCtrl?.setValidators([Validators.required]);
      parentCtrl?.clearValidators();
    } else {
      percentageCtrl?.reset(null, { emitEvent: false });
      percentageCtrl?.disable({ emitEvent: false });
      startCtrl?.clearValidators();
      endCtrl?.clearValidators();
      startCtrl?.reset(null, { emitEvent: false });
      endCtrl?.reset(null, { emitEvent: false });
      startCtrl?.disable({ emitEvent: false });
      endCtrl?.disable({ emitEvent: false });
      parentCtrl?.clearValidators();
    }

    startCtrl?.updateValueAndValidity({ emitEvent: false });
    endCtrl?.updateValueAndValidity({ emitEvent: false });
    parentCtrl?.updateValueAndValidity({ emitEvent: false });
    this.form.updateValueAndValidity({ emitEvent: false });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const taskType = raw.taskType as TaskType;
    const rawPercentage = raw.activePercentage;
    const rawManual = raw.manualPercentage;

    const payload: CreateTaskPayload = {
      taskName: String(raw.taskName).trim(),
      taskType,
      parentId: taskType === 'PHASE' ? null : (raw.parentId as string | null),
      ...(taskType === 'LEAF_TASK'
        ? {
            startDate: dateToCivilString(raw.startDate),
            endDate: dateToCivilString(raw.endDate)
          }
        : {}),
      status: raw.status as TaskStatus,
      activePercentage:
        taskType === 'LEAF_TASK' &&
        rawPercentage !== null &&
        rawPercentage !== undefined &&
        rawPercentage !== ''
          ? Number(rawPercentage)
          : null,
      ...(this.isMilestoneProject
        ? {
            manualPercentage:
              raw.allocationMode === 'MANUAL' &&
              rawManual !== null &&
              rawManual !== undefined &&
              rawManual !== ''
                ? Number(rawManual)
                : null
          }
        : {})
    };

    this.dialogRef.close(payload);
  }
}
