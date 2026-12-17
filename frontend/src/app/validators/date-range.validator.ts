import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { PercentageValidationMode } from '../models/progress.model';
import { dateToCivilString } from '../utils/date.util';

export function nonWhitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (typeof control.value === 'string' && !control.value.trim()) {
      return { whitespace: true };
    }
    return null;
  };
}

export function dateRangeValidator(startControlName: string, endControlName: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const startControl = group.get(startControlName);
    const endControl = group.get(endControlName);

    if (!startControl || !endControl) {
      return null;
    }

    const startStr = dateToCivilString(startControl.value);
    const endStr = dateToCivilString(endControl.value);

    if (startStr && endStr && endStr < startStr) {
      return { dateRangeInvalid: true };
    }
    return null;
  };
}

export function percentageRangeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      return { percentageRange: true };
    }
    return null;
  };
}

export function manualPercentageValidator(mode: PercentageValidationMode): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      return { invalidManualPercentage: true };
    }
    if (mode !== 'FLEXIBLE' && num > 100) {
      return { percentageRange: true };
    }
    return null;
  };
}

export function ianaTimezoneValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = typeof control.value === 'string' ? control.value.trim() : '';
    if (!value) {
      return { required: true };
    }
    try {
      Intl.DateTimeFormat('en-US', { timeZone: value });
      return null;
    } catch {
      return { invalidTimezone: true };
    }
  };
}
