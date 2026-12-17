import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TaskProgressNode } from '../../../models/progress.model';
import { TaskDetailPanelComponent } from './task-detail-panel.component';

describe('TaskDetailPanelComponent', () => {
  const leafTask: TaskProgressNode = {
    taskId: 'leaf-1',
    projectId: 'proj-1',
    parentId: 'group-1',
    wbsCode: '1.1.1',
    taskName: 'API Development',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-07',
    endDate: '2026-12-18',
    status: 'IN_PROGRESS',
    activePercentage: 80,
    manualPercentage: 25,
    effectivePercentage: 25,
    percentageSource: 'MANUAL',
    allocationStatus: 'VALID',
    allocationWarning: null,
    localPlannedProgress: 50,
    localActualProgress: 80,
    plannedContribution: 12.5,
    actualContribution: 20,
    contributionVariance: 7.5,
    localVariance: 30,
    plannedProgress: 50,
    actualProgress: 80,
    progressVariance: 30,
    scheduleIndicator: 'AHEAD_OF_SCHEDULE',
    actualProgressSource: 'EXPLICIT_PERCENTAGE',
    isEstimated: false,
    isProvisional: false,
    isEmptyParent: false,
    childCount: 0,
    calculablePlannedChildCount: 0,
    calculableActualChildCount: 0,
    workingDays: {
      plannedWorkingDays: 10,
      elapsedWorkingDays: 5,
      remainingWorkingDays: 5,
      calculationStatus: 'CALCULATED'
    },
    children: []
  };

  const parentTask: TaskProgressNode = {
    ...leafTask,
    taskId: 'phase-1',
    wbsCode: '1',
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

    component.form.patchValue({ activePercentage: 120 });
    expect(component.form.invalid).toBeTrue();

    spyOn(component.saveProgress, 'emit');
    component.form.patchValue({ activePercentage: 85, status: 'IN_PROGRESS' });
    expect(component.form.valid).toBeTrue();
    component.submit();
    expect(component.saveProgress.emit).toHaveBeenCalledWith({
      taskId: 'leaf-1',
      payload: { activePercentage: 85, status: 'IN_PROGRESS' }
    });
  });

  it('displays milestone value, local vs project contribution, and contribution variance in MILESTONE_BASED mode', () => {
    const fixture = TestBed.createComponent(TaskDetailPanelComponent);
    const component = fixture.componentInstance;
    component.calculationMethod = 'MILESTONE_BASED';
    component.task = leafTask;
    component.ngOnChanges();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Milestone Value & Project Contribution');
    expect(text).toContain('25%');
    expect(text).toContain('12.5%');
    expect(text).toContain('20%');
    expect(text).toContain('+7.5 pts');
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
