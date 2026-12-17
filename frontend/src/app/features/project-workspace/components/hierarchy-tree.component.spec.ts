import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TaskProgressNode } from '../../../models/progress.model';
import { HierarchyTreeComponent } from './hierarchy-tree.component';

describe('HierarchyTreeComponent', () => {
  const sampleHierarchy: TaskProgressNode[] = [
    {
      taskId: 'phase-1',
      projectId: 'proj-1',
      parentId: null,
      taskName: 'Planning Phase',
      taskType: 'PHASE',
      startDate: null,
      endDate: null,
      status: 'IN_PROGRESS',
      activePercentage: null,
      plannedProgress: 80,
      actualProgress: 75,
      progressVariance: -5,
      scheduleIndicator: 'BEHIND_SCHEDULE',
      actualProgressSource: 'AGGREGATED_MEAN',
      isEstimated: false,
      isEmptyParent: false,
      childCount: 1,
      calculablePlannedChildCount: 1,
      calculableActualChildCount: 1,
      workingDays: null,
      children: [
        {
          taskId: 'group-1',
          projectId: 'proj-1',
          parentId: 'phase-1',
          taskName: 'Requirement Analysis',
          taskType: 'TASK_GROUP',
          startDate: null,
          endDate: null,
          status: 'IN_PROGRESS',
          activePercentage: null,
          plannedProgress: 80,
          actualProgress: 75,
          progressVariance: -5,
          scheduleIndicator: 'BEHIND_SCHEDULE',
          actualProgressSource: 'AGGREGATED_MEAN',
          isEstimated: false,
          isEmptyParent: false,
          childCount: 1,
          calculablePlannedChildCount: 1,
          calculableActualChildCount: 1,
          workingDays: null,
          children: [
            {
              taskId: 'leaf-1',
              projectId: 'proj-1',
              parentId: 'group-1',
              taskName: 'Requirement Gathering',
              taskType: 'LEAF_TASK',
              startDate: '2026-12-01',
              endDate: '2026-12-10',
              status: 'IN_PROGRESS',
              activePercentage: 75,
              plannedProgress: 80,
              actualProgress: 75,
              progressVariance: -5,
              scheduleIndicator: 'BEHIND_SCHEDULE',
              actualProgressSource: 'EXPLICIT_PERCENTAGE',
              isEstimated: false,
              isEmptyParent: false,
              childCount: 0,
              calculablePlannedChildCount: 0,
              calculableActualChildCount: 0,
              workingDays: {
                plannedWorkingDays: 8,
                elapsedWorkingDays: 6,
                remainingWorkingDays: 2,
                calculationStatus: 'CALCULATED'
              },
              children: []
            }
          ]
        }
      ]
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HierarchyTreeComponent],
      providers: [provideNoopAnimations()]
    }).compileComponents();
  });

  it('expands all nodes initially, supports collapse/expand all, and emits selected task', () => {
    const fixture = TestBed.createComponent(HierarchyTreeComponent);
    const component = fixture.componentInstance;
    component.nodes = sampleHierarchy;
    component.ngOnChanges();
    fixture.detectChanges();

    expect(component.visibleRows.length).toBe(3);

    component.collapseAll();
    fixture.detectChanges();
    expect(component.visibleRows.length).toBe(1);

    component.expandAll();
    fixture.detectChanges();
    expect(component.visibleRows.length).toBe(3);

    spyOn(component.taskSelected, 'emit');
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    (rows[2] as HTMLElement).click();
    expect(component.taskSelected.emit).toHaveBeenCalledWith(
      jasmine.objectContaining({ taskId: 'leaf-1' })
    );
  });
});
