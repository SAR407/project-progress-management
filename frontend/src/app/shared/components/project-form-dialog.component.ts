import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CALCULATION_METHOD_OPTIONS,
  COMMON_TIMEZONES,
  CalculationMethod,
  CreateProjectPayload,
  PercentageValidationMode,
  Project,
  UpdateProjectPayload,
  VALIDATION_MODE_OPTIONS
} from '../../models/progress.model';
import {
  ianaTimezoneValidator,
  nonWhitespaceValidator
} from '../../validators/date-range.validator';

export interface ProjectFormDialogData {
  mode: 'create' | 'edit';
  project?: Project;
}

@Component({
  selector: 'app-project-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>
      {{ data.mode === 'create' ? 'Create New Project' : 'Edit Project' }}
    </h2>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="form-grid">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Project Name</mat-label>
          <input
            matInput
            formControlName="projectName"
            placeholder="e.g. Cloud Platform Migration"
            maxlength="200"
            required
          />
          <mat-error *ngIf="form.get('projectName')?.hasError('required')">
            Project name is required.
          </mat-error>
          <mat-error *ngIf="form.get('projectName')?.hasError('whitespace')">
            Project name cannot be blank whitespace.
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea
            matInput
            formControlName="description"
            rows="3"
            maxlength="2000"
            placeholder="Summarize project scope, deliverables, and objectives"
          ></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Calculation Methodology</mat-label>
          <mat-select formControlName="calculationMethod" required>
            <mat-option *ngFor="let opt of calculationMethodOptions" [value]="opt.value">
              {{ opt.label }}
            </mat-option>
          </mat-select>
          <mat-hint *ngIf="data.mode === 'edit'">
            Calculation methodology is immutable after project creation.
          </mat-hint>
          <mat-hint *ngIf="data.mode === 'create'">
            {{ selectedMethodInfo?.description }}
          </mat-hint>
        </mat-form-field>

        <ng-container *ngIf="isMilestoneSelected">
          <div class="milestone-config-box">
            <div class="milestone-header-row">
              <strong>Milestone-Based Configuration</strong>
              <span class="total-alloc-pill">Total Project Allocation: 100%</span>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Percentage Validation Mode</mat-label>
              <mat-select formControlName="percentageValidationMode" required>
                <mat-option *ngFor="let mode of validationModeOptions" [value]="mode.value">
                  {{ mode.label }}
                </mat-option>
              </mat-select>
              <mat-hint>{{ selectedValidationInfo?.description }}</mat-hint>
            </mat-form-field>

            <p class="milestone-explain">
              Assign absolute project-level percentages (totaling 100% across root phases)
              manually or leave blank to distribute remaining parent allocation equally.
              Parent progress aggregates child contributions bottom-up using SUM.
            </p>
          </div>
        </ng-container>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Project Timezone</mat-label>
          <mat-select formControlName="timezone">
            <mat-option *ngFor="let tz of timezones" [value]="tz">
              {{ tz }}
            </mat-option>
          </mat-select>
          <mat-hint>
            Used to evaluate current local date and working calendar boundaries
          </mat-hint>
          <mat-error *ngIf="form.get('timezone')?.hasError('invalidTimezone')">
            Provide a valid IANA timezone.
          </mat-error>
        </mat-form-field>

        <div class="date-info">
          <strong>Automatic Project Schedule</strong>
          <p>
            Project start and end dates are automatically calculated from the task hierarchy
            (Start Date = earliest leaf start date; End Date = latest leaf end date).
          </p>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-stroked-button type="button" (click)="dialogRef.close()">
          Cancel
        </button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="form.invalid"
        >
          {{ data.mode === 'create' ? 'Create Project' : 'Save Changes' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .form-grid {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding-top: 8px;
      min-width: min(500px, 84vw);
    }
    .full-width {
      width: 100%;
    }
    .milestone-config-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .milestone-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .total-alloc-pill {
      font-size: 12px;
      font-weight: 700;
      color: #0f766e;
      background: #ccfbf1;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .milestone-explain {
      margin: 0;
      font-size: 12px;
      color: #475569;
      line-height: 1.45;
    }
    .date-info {
      background-color: #f0f7ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 12px 14px;
      color: #1e40af;
      font-size: 12px;
      line-height: 1.5;
    }
    .date-info strong {
      display: block;
      margin-bottom: 4px;
      font-size: 13px;
    }
    .date-info p {
      margin: 0;
    }
  `]
})
export class ProjectFormDialogComponent {
  readonly calculationMethodOptions = CALCULATION_METHOD_OPTIONS;
  readonly validationModeOptions = VALIDATION_MODE_OPTIONS;
  readonly timezones: string[];
  readonly form: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    public readonly dialogRef: MatDialogRef<ProjectFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public readonly data: ProjectFormDialogData
  ) {
    const currentTz = data.project?.timezone || 'UTC';
    const initialMethod: CalculationMethod =
      data.project?.calculationMethod || 'DURATION_BASED';
    const initialValidationMode: PercentageValidationMode =
      data.project?.percentageValidationMode || 'STRICT';

    this.timezones = COMMON_TIMEZONES.includes(currentTz)
      ? [...COMMON_TIMEZONES]
      : [currentTz, ...COMMON_TIMEZONES];

    this.form = this.fb.group({
      projectName: [
        data.project?.projectName || '',
        [Validators.required, nonWhitespaceValidator()]
      ],
      description: [data.project?.description || ''],
      calculationMethod: [
        { value: initialMethod, disabled: data.mode === 'edit' },
        [Validators.required]
      ],
      percentageValidationMode: [
        {
          value: initialValidationMode,
          disabled: data.mode === 'edit' && data.project?.isAllocationFinalized
        },
        [Validators.required]
      ],
      timezone: [currentTz, [Validators.required, ianaTimezoneValidator()]]
    });
  }

  get selectedCalculationMethod(): CalculationMethod {
    return this.form.getRawValue().calculationMethod as CalculationMethod;
  }

  get isMilestoneSelected(): boolean {
    return this.selectedCalculationMethod === 'MILESTONE_BASED';
  }

  get selectedMethodInfo() {
    return this.calculationMethodOptions.find(
      (opt) => opt.value === this.selectedCalculationMethod
    );
  }

  get selectedValidationInfo() {
    const mode = this.form.getRawValue().percentageValidationMode as PercentageValidationMode;
    return this.validationModeOptions.find((opt) => opt.value === mode);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (this.data.mode === 'edit') {
      const payload: UpdateProjectPayload = {
        projectName: String(raw.projectName).trim(),
        description: String(raw.description || '').trim(),
        timezone: String(raw.timezone).trim(),
        ...(this.isMilestoneSelected
          ? { percentageValidationMode: raw.percentageValidationMode as PercentageValidationMode }
          : {})
      };
      this.dialogRef.close(payload);
      return;
    }

    const payload: CreateProjectPayload = {
      projectName: String(raw.projectName).trim(),
      description: String(raw.description || '').trim(),
      timezone: String(raw.timezone).trim(),
      calculationMethod: raw.calculationMethod as CalculationMethod,
      ...(this.isMilestoneSelected
        ? { percentageValidationMode: raw.percentageValidationMode as PercentageValidationMode }
        : {})
    };

    this.dialogRef.close(payload);
  }
}
