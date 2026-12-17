// import { CommonModule } from '@angular/common';
// import { Component, Inject, OnInit } from '@angular/core';
// import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// import { MatButtonModule } from '@angular/material/button';
// import { MatDatepickerModule } from '@angular/material/datepicker';
// import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatIconModule } from '@angular/material/icon';
// import { MatInputModule } from '@angular/material/input';
// import { MatSelectModule } from '@angular/material/select';
// import {
//   CreateTaskPayload,
//   TASK_STATUS_OPTIONS,
//   TaskProgressNode,
//   TaskStatus,
//   TaskType
// } from '../../models/progress.model';
// import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
// import {
//   dateRangeValidator,
//   nonWhitespaceValidator,
//   percentageRangeValidator
// } from '../../validators/date-range.validator';

// export interface TaskParentOption {
//   taskId: string;
//   taskName: string;
//   taskType: TaskType;
//   depth: number;
// }

// export interface TaskFormDialogData {
//   mode: 'create' | 'edit';
//   task?: TaskProgressNode;
//   defaultTaskType?: TaskType;
//   defaultParentId?: string | null;
//   parentOptions: TaskParentOption[];
// }

// @Component({
//   selector: 'app-task-form-dialog',
//   standalone: true,
//   imports: [
//     CommonModule,
//     ReactiveFormsModule,
//     MatDialogModule,
//     MatButtonModule,
//     MatFormFieldModule,
//     MatInputModule,
//     MatSelectModule,
//     MatDatepickerModule,
//     MatIconModule
//   ],
//   template: `
//     <h2 mat-dialog-title>
//       {{ data.mode === 'create' ? 'Create Task' : 'Edit Task' }}
//     </h2>

//     <form [formGroup]="form" (ngSubmit)="submit()">
//       <mat-dialog-content class="form-grid">
//         <mat-form-field appearance="outline" class="full-width">
//           <mat-label>Task Name</mat-label>
//           <input
//             matInput
//             formControlName="taskName"
//             placeholder="e.g. API Development"
//             maxlength="200"
//             required
//           />
//           <mat-error *ngIf="form.get('taskName')?.hasError('required')">
//             Task name is required.
//           </mat-error>
//           <mat-error *ngIf="form.get('taskName')?.hasError('whitespace')">
//             Task name cannot be blank whitespace.
//           </mat-error>
//         </mat-form-field>

//         <div class="two-col">
//           <mat-form-field appearance="outline">
//             <mat-label>Hierarchy Level (Task Type)</mat-label>
//             <mat-select formControlName="taskType">
//               <mat-option value="PHASE" [disabled]="hasParentSelected">Phase (Root Level)</mat-option>
//               <mat-option value="TASK_GROUP">Task Group (Container)</mat-option>
//               <mat-option value="LEAF_TASK" [disabled]="hasChildren">Leaf Task (Work Item)</mat-option>
//             </mat-select>
//           </mat-form-field>

//           <mat-form-field appearance="outline">
//             <mat-label>Parent Task</mat-label>
//             <mat-select formControlName="parentId">
//               <mat-option [value]="null">
//                 None (Project Root)
//               </mat-option>
//               <mat-option
//                 *ngFor="let parent of availableParents"
//                 [value]="parent.taskId"
//               >
//                 {{ indent(parent.depth) }}{{ parent.taskName }} ({{ parent.taskType === 'PHASE' ? 'Phase' : 'Group' }})
//               </mat-option>
//             </mat-select>
//           </mat-form-field>
//         </div>

//         <div class="date-row">
//           <mat-form-field appearance="outline">
//             <mat-label>
//               Start Date {{ selectedTaskType === 'LEAF_TASK' ? '(Required)' : '(Optional)' }}
//             </mat-label>
//             <input matInput [matDatepicker]="startPicker" formControlName="startDate" />
//             <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
//             <mat-datepicker #startPicker></mat-datepicker>
//             <mat-error *ngIf="form.get('startDate')?.hasError('required')">
//               Start date is required for leaf tasks.
//             </mat-error>
//           </mat-form-field>

//           <mat-form-field appearance="outline">
//             <mat-label>
//               End Date {{ selectedTaskType === 'LEAF_TASK' ? '(Required)' : '(Optional)' }}
//             </mat-label>
//             <input matInput [matDatepicker]="endPicker" formControlName="endDate" />
//             <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
//             <mat-datepicker #endPicker></mat-datepicker>
//             <mat-error *ngIf="form.get('endDate')?.hasError('required')">
//               End date is required for leaf tasks.
//             </mat-error>
//           </mat-form-field>
//         </div>

//         <div class="form-error" *ngIf="form.hasError('dateRangeInvalid')">
//           End date cannot be earlier than start date.
//         </div>

//         <div class="two-col">
//           <mat-form-field appearance="outline">
//             <mat-label>Status</mat-label>
//             <mat-select formControlName="status">
//               <mat-option *ngFor="let opt of statusOptions" [value]="opt.value">
//                 {{ opt.label }} (Fallback: {{ opt.fallback }}%)
//               </mat-option>
//             </mat-select>
//           </mat-form-field>

//           <mat-form-field appearance="outline" *ngIf="selectedTaskType === 'LEAF_TASK'">
//             <mat-label>Actual Percentage (0–100, optional)</mat-label>
//             <input
//               matInput
//               type="number"
//               min="0"
//               max="100"
//               step="1"
//               formControlName="activePercentage"
//               placeholder="Leave blank to use status fallback"
//             />
//             <mat-error *ngIf="form.get('activePercentage')?.hasError('percentageRange')">
//               Percentage must be between 0 and 100.
//             </mat-error>
//           </mat-form-field>
//         </div>

//         <div class="info-banner" *ngIf="selectedTaskType !== 'LEAF_TASK'">
//           <mat-icon>info</mat-icon>
//           <span>
//             Parent task progress is automatically calculated from immediate children using equal weighting.
//             Manual actual percentage and parent date-based progress are disabled.
//           </span>
//         </div>
//       </mat-dialog-content>

//       <mat-dialog-actions align="end">
//         <button mat-stroked-button type="button" (click)="dialogRef.close()">
//           Cancel
//         </button>
//         <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">
//           {{ data.mode === 'create' ? 'Create Task' : 'Save Changes' }}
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
//       min-width: min(540px, 85vw);
//     }
//     .full-width {
//       width: 100%;
//     }
//     .two-col, .date-row {
//       display: grid;
//       grid-template-columns: 1fr 1fr;
//       gap: 12px;
//     }
//     @media (max-width: 600px) {
//       .two-col, .date-row {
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
// export class TaskFormDialogComponent implements OnInit {
//   readonly statusOptions = TASK_STATUS_OPTIONS;
//   readonly form: FormGroup;
//   readonly hasChildren: boolean;

//   constructor(
//     private readonly fb: FormBuilder,
//     public readonly dialogRef: MatDialogRef<TaskFormDialogComponent>,
//     @Inject(MAT_DIALOG_DATA) public readonly data: TaskFormDialogData
//   ) {
//     this.hasChildren = Boolean(data.task && data.task.children.length > 0);
//     const initialType: TaskType =
//       data.task?.taskType || data.defaultTaskType || 'LEAF_TASK';
//     const initialParentId =
//       data.task !== undefined ? data.task.parentId : (data.defaultParentId ?? null);

//     this.form = this.fb.group(
//       {
//         taskName: [
//           data.task?.taskName || '',
//           [Validators.required, nonWhitespaceValidator()]
//         ],
//         taskType: [
//           { value: initialType, disabled: data.mode === 'edit' },
//           [Validators.required]
//         ],
//         parentId: [initialParentId],
//         startDate: [civilStringToLocalDate(data.task?.startDate)],
//         endDate: [civilStringToLocalDate(data.task?.endDate)],
//         status: [data.task?.status || 'NOT_STARTED', [Validators.required]],
//         activePercentage: [
//           data.task?.activePercentage ?? null,
//           [percentageRangeValidator()]
//         ]
//       },
//       { validators: [dateRangeValidator('startDate', 'endDate')] }
//     );
//   }

//   ngOnInit(): void {
//     this.syncValidatorsForType(this.selectedTaskType);

//     this.form.get('taskType')?.valueChanges.subscribe((type: TaskType) => {
//       if (type === 'PHASE') {
//         this.form.patchValue({ parentId: null }, { emitEvent: false });
//       } else if (!this.form.get('parentId')?.value && this.availableParents.length > 0) {
//         this.form.patchValue(
//           { parentId: this.availableParents[0].taskId },
//           { emitEvent: false }
//         );
//       }
//       this.syncValidatorsForType(type);
//     });
//   }

//   get selectedTaskType(): TaskType {
//     return this.form.getRawValue().taskType as TaskType;
//   }

//   get hasParentSelected(): boolean {
//     return Boolean(this.form.get('parentId')?.value);
//   }

//   get availableParents(): TaskParentOption[] {
//     const editingId = this.data.task?.taskId;
//     return this.data.parentOptions.filter((opt) => opt.taskId !== editingId);
//   }

//   indent(depth: number): string {
//     return depth > 0 ? '— '.repeat(depth) : '';
//   }

//   private syncValidatorsForType(type: TaskType): void {
//     const startCtrl = this.form.get('startDate');
//     const endCtrl = this.form.get('endDate');
//     const parentCtrl = this.form.get('parentId');

//     if (type === 'LEAF_TASK') {
//       startCtrl?.setValidators([Validators.required]);
//       endCtrl?.setValidators([Validators.required]);
//       parentCtrl?.clearValidators();
//     } else {
//       startCtrl?.clearValidators();
//       endCtrl?.clearValidators();
//       parentCtrl?.clearValidators();
//     }

//     startCtrl?.updateValueAndValidity({ emitEvent: false });
//     endCtrl?.updateValueAndValidity({ emitEvent: false });
//     parentCtrl?.updateValueAndValidity({ emitEvent: false });
//   }

//   submit(): void {
//     if (this.form.invalid) {
//       this.form.markAllAsTouched();
//       return;
//     }

//     const raw = this.form.getRawValue();
//     const taskType = raw.taskType as TaskType;
//     const rawPercentage = raw.activePercentage;

//     const payload: CreateTaskPayload = {
//       taskName: String(raw.taskName).trim(),
//       taskType,
//       parentId: taskType === 'PHASE' ? null : (raw.parentId as string | null),
//       startDate: dateToCivilString(raw.startDate),
//       endDate: dateToCivilString(raw.endDate),
//       status: raw.status as TaskStatus,
//       activePercentage:
//         taskType === 'LEAF_TASK' &&
//         rawPercentage !== null &&
//         rawPercentage !== undefined &&
//         rawPercentage !== ''
//           ? Number(rawPercentage)
//           : null
//     };

//     this.dialogRef.close(payload);
//   }
// }
//----------------------


import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  CreateTaskPayload,
  TASK_STATUS_OPTIONS,
  TaskProgressNode,
  TaskStatus,
  TaskType
} from '../../models/progress.model';
import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
import {
  dateRangeValidator,
  nonWhitespaceValidator,
  percentageRangeValidator
} from '../../validators/date-range.validator';

export interface TaskParentOption {
  taskId: string;
  taskName: string;
  taskType: TaskType;
  depth: number;
}

export interface TaskFormDialogData {
  mode: 'create' | 'edit';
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
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatIconModule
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

        <div class="date-row" *ngIf="selectedTaskType === 'LEAF_TASK'">
          <mat-form-field appearance="outline">
            <mat-label>
              Start Date (Required)
            </mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate" />
            <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
            <mat-error *ngIf="form.get('startDate')?.hasError('required')">
              Start date is required for leaf tasks.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>
              End Date (Required)
            </mat-label>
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

        <div class="two-col">
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let opt of statusOptions" [value]="opt.value">
                {{ opt.label }} (Fallback: {{ opt.fallback }}%)
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" *ngIf="selectedTaskType === 'LEAF_TASK'">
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
            Parent task progress is automatically calculated from immediate children using equal weighting.
            Start and end dates are automatically calculated from child tasks. Manual dates and actual percentage are not allowed for parent tasks.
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
      min-width: min(540px, 85vw);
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

  constructor(
    private readonly fb: FormBuilder,
    public readonly dialogRef: MatDialogRef<TaskFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: TaskFormDialogData
  ) {
    this.hasChildren = Boolean(data.task && data.task.children.length > 0);
    const initialType: TaskType =
      data.task?.taskType || data.defaultTaskType || 'LEAF_TASK';
    const initialParentId =
      data.task !== undefined ? data.task.parentId : (data.defaultParentId ?? null);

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
        startDate: [initialType === 'LEAF_TASK' ? civilStringToLocalDate(data.task?.startDate) : null],
        endDate: [initialType === 'LEAF_TASK' ? civilStringToLocalDate(data.task?.endDate) : null],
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
  }

  get selectedTaskType(): TaskType {
    return this.form.getRawValue().taskType as TaskType;
  }

  get hasParentSelected(): boolean {
    return Boolean(this.form.get('parentId')?.value);
  }

  get availableParents(): TaskParentOption[] {
    const editingId = this.data.task?.taskId;
    return this.data.parentOptions.filter((opt) => opt.taskId !== editingId);
  }

  indent(depth: number): string {
    return depth > 0 ? '— '.repeat(depth) : '';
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

    const payload: CreateTaskPayload = {
      taskName: String(raw.taskName).trim(),
      taskType,
      parentId: taskType === 'PHASE' ? null : (raw.parentId as string | null),
      ...(taskType === 'LEAF_TASK' ? {
        startDate: dateToCivilString(raw.startDate),
        endDate: dateToCivilString(raw.endDate)
      } : {}),
      status: raw.status as TaskStatus,
      activePercentage:
        taskType === 'LEAF_TASK' &&
        rawPercentage !== null &&
        rawPercentage !== undefined &&
        rawPercentage !== ''
          ? Number(rawPercentage)
          : null
    };

    this.dialogRef.close(payload);
  }
}
