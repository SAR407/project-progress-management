import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TaskProgressNode } from '../../../models/progress.model';
import { TaskDetailPanelComponent } from './task-detail-panel.component';

describe('TaskDetailPanelComponent', () => {
  const leafTask: TaskProgressNode = {
    taskId: 'leaf-1',
    projectId: 'proj-1',
    parentId: 'group-1',
    taskName: 'API Development',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-07',
    endDate: '2026-12-18',
    status: 'IN_PROGRESS',
    activePercentage: 60,
    plannedProgress: 80,
    actualProgress: 60,
    progressVariance: -20,
    scheduleIndicator: 'BEHIND_SCHEDULE',
    actualProgressSource: 'EXPLICIT_PERCENTAGE',
    isEstimated: false,
    isEmptyParent: false,
    childCount: 0,
    calculablePlannedChildCount: 0,
    calculableActualChildCount: 0,
    workingDays: {
      plannedWorkingDays: 10,
      elapsedWorkingDays: 8,
      remainingWorkingDays: 2,
      calculationStatus: 'CALCULATED'
    },
    children: []
  };

  const parentTask: TaskProgressNode = {
    ...leafTask,
    taskId: 'phase-1',
    taskName: 'Development Phase',
    taskType: 'PHASE',
    actualProgressSource: 'AGGREGATED_MEAN',
    workingDays: null,
    childCount: 2
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskDetailPanelComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();
  });

  it('displays working days and validates leaf progress form (0..100)', () => {
    const fixture = TestBed.createComponent(TaskDetailPanelComponent);
    const component = fixture.componentInstance;
    component.task = leafTask;
    component.ngOnChanges();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Planned Working Days');
    expect(el.textContent).toContain('10');
    expect(el.textContent).toContain('8');
    expect(el.textContent).toContain('2');

    // Reject out-of-range activePercentage
    component.form.patchValue({ activePercentage: 120 });
    expect(component.form.invalid).toBeTrue();

    // Accept valid activePercentage and emit saveProgress
    spyOn(component.saveProgress, 'emit');
    component.form.patchValue({ activePercentage: 85, status: 'IN_PROGRESS' });
    expect(component.form.valid).toBeTrue();
    component.submit();
    expect(component.saveProgress.emit).toHaveBeenCalledWith({
      taskId: 'leaf-1',
      payload: { activePercentage: 85, status: 'IN_PROGRESS' }
    });
  });

  it('disables manual progress editing for parent tasks', () => {
    const fixture = TestBed.createComponent(TaskDetailPanelComponent);
    const component = fixture.componentInstance;
    component.task = parentTask;
    component.ngOnChanges();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Parent Aggregation Rule');
    expect(el.querySelector('form')).toBeNull();
  });
});
