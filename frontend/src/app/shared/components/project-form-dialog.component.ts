// import { CommonModule } from '@angular/common';
// import { Component, Inject } from '@angular/core';
// import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// import { MatButtonModule } from '@angular/material/button';
// import { MatDatepickerModule } from '@angular/material/datepicker';
// import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatInputModule } from '@angular/material/input';
// import { MatSelectModule } from '@angular/material/select';
// import {
//   COMMON_TIMEZONES,
//   CreateProjectPayload,
//   Project
// } from '../../models/progress.model';
// import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
// import {
//   dateRangeValidator,
//   ianaTimezoneValidator,
//   nonWhitespaceValidator
// } from '../../validators/date-range.validator';

// export interface ProjectFormDialogData {
//   mode: 'create' | 'edit';
//   project?: Project;
// }

// @Component({
//   selector: 'app-project-form-dialog',
//   standalone: true,
//   imports: [
//     CommonModule,
//     ReactiveFormsModule,
//     MatDialogModule,
//     MatButtonModule,
//     MatFormFieldModule,
//     MatInputModule,
//     MatSelectModule,
//     MatDatepickerModule
//   ],
//   template: `
//     <h2 mat-dialog-title>
//       {{ data.mode === 'create' ? 'Create New Project' : 'Edit Project' }}
//     </h2>

//     <form [formGroup]="form" (ngSubmit)="submit()">
//       <mat-dialog-content class="form-grid">
//         <mat-form-field appearance="outline" class="full-width">
//           <mat-label>Project Name</mat-label>
//           <input
//             matInput
//             formControlName="projectName"
//             placeholder="e.g. Cloud Platform Migration"
//             maxlength="200"
//             required
//           />
//           <mat-error *ngIf="form.get('projectName')?.hasError('required')">
//             Project name is required.
//           </mat-error>
//           <mat-error *ngIf="form.get('projectName')?.hasError('whitespace')">
//             Project name cannot be blank whitespace.
//           </mat-error>
//         </mat-form-field>

//         <mat-form-field appearance="outline" class="full-width">
//           <mat-label>Description</mat-label>
//           <textarea
//             matInput
//             formControlName="description"
//             rows="3"
//             maxlength="2000"
//             placeholder="Summarize project scope, deliverables, and objectives"
//           ></textarea>
//         </mat-form-field>

//         <mat-form-field appearance="outline" class="full-width">
//           <mat-label>Project Timezone</mat-label>
//           <mat-select formControlName="timezone">
//             <mat-option *ngFor="let tz of timezones" [value]="tz">{{ tz }}</mat-option>
//           </mat-select>
//           <mat-hint>Used to evaluate current local date and working calendar boundaries</mat-hint>
//           <mat-error *ngIf="form.get('timezone')?.hasError('invalidTimezone')">
//             Provide a valid IANA timezone.
//           </mat-error>
//         </mat-form-field>

//         <div class="date-row">
//           <mat-form-field appearance="outline">
//             <mat-label>Start Date (Optional)</mat-label>
//             <input matInput [matDatepicker]="startPicker" formControlName="startDate" />
//             <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
//             <mat-datepicker #startPicker></mat-datepicker>
//           </mat-form-field>

//           <mat-form-field appearance="outline">
//             <mat-label>End Date (Optional)</mat-label>
//             <input matInput [matDatepicker]="endPicker" formControlName="endDate" />
//             <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
//             <mat-datepicker #endPicker></mat-datepicker>
//           </mat-form-field>
//         </div>

//         <div class="form-error" *ngIf="form.hasError('dateRangeInvalid')">
//           Project end date cannot be earlier than start date.
//         </div>
//       </mat-dialog-content>

//       <mat-dialog-actions align="end">
//         <button mat-stroked-button type="button" (click)="dialogRef.close()">
//           Cancel
//         </button>
//         <button
//           mat-flat-button
//           color="primary"
//           type="submit"
//           [disabled]="form.invalid"
//         >
//           {{ data.mode === 'create' ? 'Create Project' : 'Save Changes' }}
//         </button>
//       </mat-dialog-actions>
//     </form>
//   `,
//   styles: [`
//     .form-grid {
//       display: flex;
//       flex-direction: column;
//       gap: 12px;
//       padding-top: 8px;
//       min-width: min(480px, 82vw);
//     }
//     .full-width {
//       width: 100%;
//     }
//     .date-row {
//       display: grid;
//       grid-template-columns: 1fr 1fr;
//       gap: 12px;
//     }
//     @media (max-width: 560px) {
//       .date-row {
//         grid-template-columns: 1fr;
//       }
//     }
//     .form-error {
//       color: #b91c1c;
//       font-size: 12px;
//       margin-top: -4px;
//     }
//   `]
// })
// export class ProjectFormDialogComponent {
//   readonly timezones: string[];
//   readonly form: FormGroup;

//   constructor(
//     private readonly fb: FormBuilder,
//     public readonly dialogRef: MatDialogRef<ProjectFormDialogComponent>,
//     @Inject(MAT_DIALOG_DATA) public readonly data: ProjectFormDialogData
//   ) {
//     const currentTz = data.project?.timezone || 'UTC';
//     this.timezones = COMMON_TIMEZONES.includes(currentTz)
//       ? [...COMMON_TIMEZONES]
//       : [currentTz, ...COMMON_TIMEZONES];

//     this.form = this.fb.group(
//       {
//         projectName: [
//           data.project?.projectName || '',
//           [Validators.required, nonWhitespaceValidator()]
//         ],
//         description: [data.project?.description || ''],
//         timezone: [currentTz, [Validators.required, ianaTimezoneValidator()]],
//         startDate: [civilStringToLocalDate(data.project?.startDate)],
//         endDate: [civilStringToLocalDate(data.project?.endDate)]
//       },
//       { validators: [dateRangeValidator('startDate', 'endDate')] }
//     );
//   }

//   submit(): void {
//     if (this.form.invalid) {
//       this.form.markAllAsTouched();
//       return;
//     }

//     const raw = this.form.value;
//     const payload: CreateProjectPayload = {
//       projectName: String(raw.projectName).trim(),
//       description: String(raw.description || '').trim(),
//       timezone: String(raw.timezone).trim(),
//       startDate: dateToCivilString(raw.startDate),
//       endDate: dateToCivilString(raw.endDate)
//     };

//     this.dialogRef.close(payload);
//   }
// }
//--------------------------------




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
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import {
  COMMON_TIMEZONES,
  CreateProjectPayload,
  Project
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
    MatSelectModule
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
            Project start and end dates are automatically calculated
            from the task hierarchy.
          </p>

          <p>
            Start Date: Earliest task start date.
          </p>

          <p>
            End Date: Latest task end date.
          </p>
        </div>

      </mat-dialog-content>

      <mat-dialog-actions align="end">

        <button
          mat-stroked-button
          type="button"
          (click)="dialogRef.close()"
        >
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
      gap: 12px;
      padding-top: 8px;
      min-width: min(480px, 82vw);
    }

    .full-width {
      width: 100%;
    }

    .date-info {
      background-color: #f0f7ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 14px;
      margin-top: 8px;
      color: #1e40af;
      font-size: 13px;
      line-height: 1.6;
    }

    .date-info strong {
      display: block;
      margin-bottom: 6px;
      font-size: 14px;
    }

    .date-info p {
      margin: 4px 0;
    }
  `]
})
export class ProjectFormDialogComponent {

  readonly timezones: string[];
  readonly form: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    public readonly dialogRef: MatDialogRef<ProjectFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public readonly data: ProjectFormDialogData
  ) {

    const currentTz = data.project?.timezone || 'UTC';

    this.timezones = COMMON_TIMEZONES.includes(currentTz)
      ? [...COMMON_TIMEZONES]
      : [currentTz, ...COMMON_TIMEZONES];

    this.form = this.fb.group({
      projectName: [
        data.project?.projectName || '',
        [Validators.required, nonWhitespaceValidator()]
      ],

      description: [
        data.project?.description || ''
      ],

      timezone: [
        currentTz,
        [Validators.required, ianaTimezoneValidator()]
      ]
    });
  }

  submit(): void {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.value;

    const payload: CreateProjectPayload = {
      projectName: String(raw.projectName).trim(),
      description: String(raw.description || '').trim(),
      timezone: String(raw.timezone).trim()
    };

    this.dialogRef.close(payload);
  }
}
