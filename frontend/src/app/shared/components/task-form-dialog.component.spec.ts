import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TaskFormDialogComponent } from './task-form-dialog.component';

describe('TaskFormDialogComponent', () => {
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<TaskFormDialogComponent>>;

  beforeEach(() => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);
  });

  it('shows manual/automatic milestone allocation controls and parent metrics for MILESTONE_BASED projects', async () => {
    await TestBed.configureTestingModule({
      imports: [TaskFormDialogComponent],
      providers: [
        provideNoopAnimations(),
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRefSpy },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            mode: 'create',
            calculationMethod: 'MILESTONE_BASED',
            percentageValidationMode: 'STRICT',
            defaultTaskType: 'LEAF_TASK',
            defaultParentId: 'phase-tech',
            parentOptions: [
              {
                taskId: 'phase-tech',
                taskName: 'Technology',
                taskType: 'PHASE',
                depth: 0,
                effectivePercentage: 60,
                existingManualSiblingSum: 25,
                existingAutoSiblingCount: 1
              }
            ]
          }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(TaskFormDialogComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isMilestoneProject).toBeTrue();
    expect(component.parentEffectiveAllocation).toBe(60);
    expect(component.otherManualSiblingSum).toBe(25);
    expect(component.remainingAvailable).toBe(35);
    // Automatic with 1 existing auto sibling + this new task => 35 / 2 = 17.5%
    expect(component.estimatedEffectivePercentage).toBe(17.5);

    // Switch to manual and enter 40% (> 35% remaining) => shows strict over-allocation warning
    component.form.patchValue({ allocationMode: 'MANUAL', manualPercentage: 40 });
    fixture.detectChanges();
    expect(component.allocationPreviewWarning).toContain('exceed parent allocation');

    // Enter valid manual 15%, dates, and submit
    component.form.patchValue({
      taskName: 'Network Setup',
      manualPercentage: 15,
      startDate: new Date(2026, 11, 7),
      endDate: new Date(2026, 11, 18),
      status: 'IN_PROGRESS',
      activePercentage: 50
    });
    component.submit();

    expect(dialogRefSpy.close).toHaveBeenCalledWith(
      jasmine.objectContaining({
        taskName: 'Network Setup',
        manualPercentage: 15,
        activePercentage: 50
      })
    );
  });

  it('hides milestone allocation and parent date fields for DURATION_BASED phases', async () => {
    await TestBed.configureTestingModule({
      imports: [TaskFormDialogComponent],
      providers: [
        provideNoopAnimations(),
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRefSpy },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            mode: 'create',
            calculationMethod: 'DURATION_BASED',
            defaultTaskType: 'PHASE',
            defaultParentId: null,
            parentOptions: []
          }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(TaskFormDialogComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.isMilestoneProject).toBeFalse();
    expect(el.textContent).not.toContain('Milestone Project-Level Allocation');
    expect(el.textContent).not.toContain('Start Date (Required)');
  });
});
