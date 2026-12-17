import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  COMMON_TIMEZONES,
  HolidayDetail,
  ProjectCalendar,
  UpdateCalendarPayload,
  WEEKDAYS
} from '../../../models/progress.model';
import { dateToCivilString } from '../../../utils/date.util';
import { ianaTimezoneValidator } from '../../../validators/date-range.validator';

@Component({
  selector: 'app-project-calendar',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule
  ],
  template: `
    <div class="calendar-grid">
      <section class="enterprise-card cal-card">
        <h3>Working Days & Timezone</h3>
        <p class="subtitle">
          Configure which days of the week count as working days and the project's local timezone.
        </p>

        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="field-section">
            <label class="section-label">Working Days of the Week</label>
            <div class="weekday-grid">
              <mat-checkbox
                *ngFor="let day of weekdays"
                [checked]="selectedDays.has(day.value)"
                (change)="toggleDay(day.value, $event.checked)"
              >
                {{ day.label }}
              </mat-checkbox>
            </div>
            <div class="error-text" *ngIf="selectedDays.size === 0">
              Select at least one working day of the week.
            </div>
          </div>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Project Timezone</mat-label>
            <mat-select formControlName="timezone">
              <mat-option *ngFor="let tz of timezones" [value]="tz">{{ tz }}</mat-option>
            </mat-select>
            <mat-hint>Changes synchronize with the project's default evaluation timezone</mat-hint>
          </mat-form-field>

          <div class="actions-row">
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.invalid || selectedDays.size === 0 || saving"
            >
              <mat-icon>save</mat-icon>
              {{ saving ? 'Saving Calendar...' : 'Save Calendar Settings' }}
            </button>
          </div>
        </form>
      </section>

      <section class="enterprise-card cal-card">
        <h3>Public Holidays</h3>
        <p class="subtitle">
          Configured holidays are excluded from planned working-day calculations across all leaf tasks.
        </p>

        <form class="holiday-add-form" [formGroup]="holidayForm" (ngSubmit)="addHoliday()">
          <mat-form-field appearance="outline">
            <mat-label>Holiday Date</mat-label>
            <input matInput [matDatepicker]="holidayPicker" formControlName="date" required />
            <mat-datepicker-toggle matIconSuffix [for]="holidayPicker"></mat-datepicker-toggle>
            <mat-datepicker #holidayPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Holiday Label (Optional)</mat-label>
            <input matInput formControlName="name" placeholder="e.g. Independence Day" maxlength="100" />
          </mat-form-field>

          <button
            mat-stroked-button
            color="primary"
            type="submit"
            [disabled]="holidayForm.invalid"
          >
            <mat-icon>add</mat-icon>
            Add Holiday
          </button>
        </form>

        <div class="holiday-list" *ngIf="holidays.length > 0; else noHolidays">
          <div class="holiday-item" *ngFor="let item of holidays">
            <div>
              <span class="holiday-date mono-num">{{ item.date }}</span>
              <span class="holiday-name">{{ item.name }}</span>
            </div>
            <button
              mat-icon-button
              color="warn"
              type="button"
              (click)="removeHoliday(item.date)"
              aria-label="Remove holiday"
            >
              <mat-icon>delete_outline</mat-icon>
            </button>
          </div>
        </div>

        <ng-template #noHolidays>
          <div class="empty-holidays">
            No public holidays configured for this project yet.
          </div>
        </ng-template>

        <div class="save-hint" *ngIf="holidaysModified">
          <span>You have unsaved holiday changes.</span>
          <button
            mat-flat-button
            color="primary"
            type="button"
            (click)="save()"
            [disabled]="form.invalid || selectedDays.size === 0 || saving"
          >
            {{ saving ? 'Saving...' : 'Save Holidays' }}
          </button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .calendar-grid {
      display: grid;
      grid-template-columns: 1fr 1.2fr;
      gap: 18px;
      margin-top: 18px;
    }
    @media (max-width: 920px) {
      .calendar-grid {
        grid-template-columns: 1fr;
      }
    }
    .cal-card {
      padding: 20px 22px;
    }
    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    .subtitle {
      margin: 4px 0 18px;
      font-size: 13px;
      color: var(--text-muted);
    }
    .field-section {
      margin-bottom: 18px;
    }
    .section-label {
      display: block;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-secondary);
      margin-bottom: 10px;
    }
    .weekday-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 6px;
    }
    .full-width {
      width: 100%;
    }
    .error-text {
      color: #b91c1c;
      font-size: 12px;
      margin-top: 6px;
    }
    .actions-row {
      margin-top: 8px;
    }
    .holiday-add-form {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: 10px;
      align-items: start;
    }
    @media (max-width: 640px) {
      .holiday-add-form {
        grid-template-columns: 1fr;
      }
    }
    .holiday-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 8px;
    }
    .holiday-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
    }
    .holiday-date {
      font-weight: 600;
      font-size: 13px;
      margin-right: 10px;
    }
    .holiday-name {
      font-size: 13px;
      color: var(--text-secondary);
    }
    .empty-holidays {
      padding: 20px;
      text-align: center;
      font-size: 13px;
      color: var(--text-muted);
      background: var(--bg-subtle);
      border-radius: 8px;
    }
    .save-hint {
      margin-top: 12px;
      font-size: 12px;
      color: var(--brand-primary);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--brand-primary-soft);
    }
  `]
})
export class ProjectCalendarComponent implements OnChanges {
  @Input() calendar: ProjectCalendar | null = null;
  @Input() saving = false;

  @Output() saveCalendar = new EventEmitter<UpdateCalendarPayload>();

  readonly weekdays = WEEKDAYS;
  timezones: string[] = [...COMMON_TIMEZONES];
  selectedDays = new Set<number>([1, 2, 3, 4, 5]);
  holidays: HolidayDetail[] = [];
  holidaysModified = false;

  readonly form: FormGroup;
  readonly holidayForm: FormGroup;

  constructor(private readonly fb: FormBuilder) {
    this.form = this.fb.group({
      timezone: ['UTC', [Validators.required, ianaTimezoneValidator()]]
    });

    this.holidayForm = this.fb.group({
      date: [null as Date | null, [Validators.required]],
      name: ['']
    });
  }

  ngOnChanges(): void {
    if (!this.calendar) {
      return;
    }
    this.selectedDays = new Set(this.calendar.workingDaysOfWeek);
    this.holidays = (
      this.calendar.holidayDetails?.length
        ? this.calendar.holidayDetails
        : this.calendar.holidays.map((d) => ({ date: d, name: 'Public Holiday' }))
    ).map((item) => ({ ...item }));
    this.holidaysModified = false;

    const tz = this.calendar.timezone || 'UTC';
    this.timezones = COMMON_TIMEZONES.includes(tz)
      ? [...COMMON_TIMEZONES]
      : [tz, ...COMMON_TIMEZONES];

    this.form.patchValue({ timezone: tz }, { emitEvent: false });
  }

  toggleDay(day: number, checked: boolean): void {
    if (checked) {
      this.selectedDays.add(day);
    } else {
      this.selectedDays.delete(day);
    }
  }

  addHoliday(): void {
    if (this.holidayForm.invalid) {
      return;
    }
    const raw = this.holidayForm.value;
    const dateStr = dateToCivilString(raw.date);
    if (!dateStr) {
      return;
    }
    const name = String(raw.name || '').trim() || 'Public Holiday';

    const existingIdx = this.holidays.findIndex((h) => h.date === dateStr);
    if (existingIdx >= 0) {
      this.holidays[existingIdx] = { date: dateStr, name };
    } else {
      this.holidays = [...this.holidays, { date: dateStr, name }].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
    }
    this.holidaysModified = true;
    this.holidayForm.reset({ date: null, name: '' });
  }

  removeHoliday(date: string): void {
    this.holidays = this.holidays.filter((h) => h.date !== date);
    this.holidaysModified = true;
  }

  save(): void {
    if (this.form.invalid || this.selectedDays.size === 0) {
      this.form.markAllAsTouched();
      return;
    }

    this.saveCalendar.emit({
      workingDaysOfWeek: Array.from(this.selectedDays).sort((a, b) => a - b),
      holidays: this.holidays,
      timezone: String(this.form.value.timezone).trim()
    });
    this.holidaysModified = false;
  }
}
