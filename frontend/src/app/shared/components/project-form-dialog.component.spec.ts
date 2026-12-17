import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ProjectFormDialogComponent } from './project-form-dialog.component';

describe('ProjectFormDialogComponent', () => {
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ProjectFormDialogComponent>>;

  beforeEach(async () => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ProjectFormDialogComponent],
      providers: [
        provideNoopAnimations(),
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: { mode: 'create' } }
      ]
    }).compileComponents();
  });

  it('requires non-whitespace project name and rejects inverted date ranges', () => {
    const fixture = TestBed.createComponent(ProjectFormDialogComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.form.invalid).toBeTrue();

    component.form.patchValue({ projectName: '   ' });
    expect(component.form.get('projectName')?.hasError('whitespace')).toBeTrue();

    component.form.patchValue({
      projectName: 'Infrastructure Upgrade',
      timezone: 'UTC',
      startDate: new Date(2026, 11, 20),
      endDate: new Date(2026, 11, 10)
    });
    expect(component.form.hasError('dateRangeInvalid')).toBeTrue();

    component.form.patchValue({
      endDate: new Date(2026, 11, 30)
    });
    expect(component.form.valid).toBeTrue();

    component.submit();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(
      jasmine.objectContaining({
        projectName: 'Infrastructure Upgrade',
        startDate: '2026-12-20',
        endDate: '2026-12-30'
      })
    );
  });
});
