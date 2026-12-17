import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'percentDisplay',
  standalone: true
})
export class PercentDisplayPipe implements PipeTransform {
  transform(value: number | null | undefined, isVariance = false): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return 'N/A';
    }
    const formatted = value.toFixed(1).replace(/\.0$/, '');
    if (isVariance) {
      const prefix = value > 0 ? '+' : '';
      return `${prefix}${formatted} pts`;
    }
    return `${formatted}%`;
  }
}
