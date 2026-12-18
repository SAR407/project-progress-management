import { TestBed } from '@angular/core/testing';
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
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: { mode: 'create' } }
      ]
    }).compileComponents();
  });

  it('defaults to DURATION_BASED, hides milestone config, and submits valid payload without manual dates', () => {
    const fixture = TestBed.createComponent(ProjectFormDialogComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.form.invalid).toBeTrue();
    expect(component.selectedCalculationMethod).toBe('DURATION_BASED');
    expect(component.isMilestoneSelected).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Total Project Allocation: 100%');

    component.form.patchValue({ projectName: '   ' });
    expect(component.form.get('projectName')?.hasError('whitespace')).toBeTrue();

    component.form.patchValue({
      projectName: 'Infrastructure Upgrade',
      timezone: 'UTC'
    });
    expect(component.form.valid).toBeTrue();

    component.submit();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(
      jasmine.objectContaining({
        projectName: 'Infrastructure Upgrade',
        calculationMethod: 'DURATION_BASED',
        timezone: 'UTC'
      })
    );
  });

  it('shows milestone configuration when MILESTONE_BASED is selected and submits validation mode', () => {
    const fixture = TestBed.createComponent(ProjectFormDialogComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.form.patchValue({
      projectName: 'SAP S/4HANA Rollout',
      calculationMethod: 'MILESTONE_BASED',
      percentageValidationMode: 'NORMALIZATION',
      timezone: 'UTC'
    });
    fixture.detectChanges();

    expect(component.isMilestoneSelected).toBeTrue();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Total Project Allocation: 100%');

    component.submit();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(
      jasmine.objectContaining({
        projectName: 'SAP S/4HANA Rollout',
        calculationMethod: 'MILESTONE_BASED',
        percentageValidationMode: 'NORMALIZATION'
      })
    );
  });
});
