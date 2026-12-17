import { ProjectDTO, TaskDTO } from '../../src/types/domain';
import { HierarchyError } from '../../src/utils/errors';
import { calculateProjectProgress } from '../../src/utils/hierarchyAggregation';

const BASE_TIMESTAMP = '2026-12-01T00:00:00.000Z';

function makeProject(projectId = 'proj-1'): ProjectDTO {
  return {
    projectId,
    projectName: 'Aggregation Test Project',
    description: '',
    timezone: 'UTC',
    startDate: '2026-12-07',
    endDate: '2026-12-18',
    isDeleted: false,
    createdAt: BASE_TIMESTAMP,
    updatedAt: BASE_TIMESTAMP
  };
}

function makeTask(overrides: Partial<TaskDTO> & Pick<TaskDTO, 'taskId' | 'taskName' | 'taskType'>): TaskDTO {
  return {
    projectId: 'proj-1',
    parentId: null,
    startDate: null,
    endDate: null,
    status: 'NOT_STARTED',
    activePercentage: null,
    isDeleted: false,
    createdAt: BASE_TIMESTAMP,
    updatedAt: BASE_TIMESTAMP,
    ...overrides
  };
}

describe('Parent-Child Progress Aggregation (Post-Order DFS)', () => {
  const project = makeProject();

  it('aggregates a single leaf task up through group, phase, and project', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({ taskId: 'g1', taskName: 'Group 1', taskType: 'TASK_GROUP', parentId: 'p1' }),
      makeTask({
        taskId: 'l1',
        taskName: 'Leaf 1',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-18', // 10 working days
        status: 'IN_PROGRESS',
        activePercentage: 80
      })
    ];

    // Dec 14 => 6/10 working days = 60% planned
    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });

    expect(result.plannedProgress).toBe(60);
    expect(result.actualProgress).toBe(80);
    expect(result.progressVariance).toBe(20);
    expect(result.scheduleIndicator).toBe('AHEAD_OF_SCHEDULE');
    expect(result.totalTaskCount).toBe(3);
    expect(result.leafTaskCount).toBe(1);
  });

  it('aggregates multiple leaf tasks under one group by arithmetic mean', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({ taskId: 'g1', taskName: 'Group 1', taskType: 'TASK_GROUP', parentId: 'p1' }),
      makeTask({
        taskId: 'l1',
        taskName: 'Leaf 1',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-18', // on Dec 14 => 60%
        status: 'IN_PROGRESS',
        activePercentage: 80
      }),
      makeTask({
        taskId: 'l2',
        taskName: 'Leaf 2',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-11', // on Dec 14 => 100%
        status: 'COMPLETED',
        activePercentage: 100
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    // Mean(60, 100) = 80; Mean(80, 100) = 90
    expect(result.plannedProgress).toBe(80);
    expect(result.actualProgress).toBe(90);
    expect(result.progressVariance).toBe(10);
  });

  it('uses equal child weighting when groups have unequal numbers of descendants (no double counting)', () => {
    const tasks: TaskDTO[] = [
      makeTask({
        taskId: 'p1',
        taskName: 'Phase 1',
        taskType: 'PHASE',
        parentId: null,
        // Deliberately conflicting parent dates to verify parent dates are NEVER used
        startDate: '2026-01-01',
        endDate: '2026-01-05'
      }),
      makeTask({ taskId: 'g1', taskName: 'Group 1 (1 leaf)', taskType: 'TASK_GROUP', parentId: 'p1' }),
      makeTask({ taskId: 'g2', taskName: 'Group 2 (3 leaves)', taskType: 'TASK_GROUP', parentId: 'p1' }),
      // Group 1 has 1 leaf at 100% actual / 100% planned
      makeTask({
        taskId: 'l1',
        taskName: 'Leaf 1',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        status: 'COMPLETED',
        activePercentage: 100
      }),
      // Group 2 has 3 leaves all at 0% actual / 0% planned (future dates)
      makeTask({
        taskId: 'l2',
        taskName: 'Leaf 2',
        taskType: 'LEAF_TASK',
        parentId: 'g2',
        startDate: '2026-12-21',
        endDate: '2026-12-25',
        status: 'NOT_STARTED',
        activePercentage: 0
      }),
      makeTask({
        taskId: 'l3',
        taskName: 'Leaf 3',
        taskType: 'LEAF_TASK',
        parentId: 'g2',
        startDate: '2026-12-21',
        endDate: '2026-12-25',
        status: 'NOT_STARTED',
        activePercentage: 0
      }),
      makeTask({
        taskId: 'l4',
        taskName: 'Leaf 4',
        taskType: 'LEAF_TASK',
        parentId: 'g2',
        startDate: '2026-12-21',
        endDate: '2026-12-25',
        status: 'NOT_STARTED',
        activePercentage: 0
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    // Group 1 = 100%, Group 2 = 0%. Equal weighting of immediate children => Phase = (100 + 0) / 2 = 50%
    // (Leaf-weighted would have been 25%, which would violate equal-child mean!)
    expect(result.plannedProgress).toBe(50);
    expect(result.actualProgress).toBe(50);
    expect(result.progressVariance).toBe(0);
    expect(result.scheduleIndicator).toBe('ON_TRACK');
  });

  it('aggregates multiple phases cleanly at project root', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({ taskId: 'p2', taskName: 'Phase 2', taskType: 'PHASE', parentId: null }),
      makeTask({
        taskId: 'g1',
        taskName: 'G1',
        taskType: 'TASK_GROUP',
        parentId: 'p1'
      }),
      makeTask({
        taskId: 'g2',
        taskName: 'G2',
        taskType: 'TASK_GROUP',
        parentId: 'p2'
      }),
      makeTask({
        taskId: 'l1',
        taskName: 'L1',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        status: 'COMPLETED',
        activePercentage: 100
      }),
      makeTask({
        taskId: 'l2',
        taskName: 'L2',
        taskType: 'LEAF_TASK',
        parentId: 'g2',
        startDate: '2026-12-07',
        endDate: '2026-12-18', // 60% planned on Dec 14
        status: 'IN_PROGRESS',
        activePercentage: 20
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    // Phase 1: planned 100, actual 100; Phase 2: planned 60, actual 20
    // Project: planned (100+60)/2 = 80, actual (100+20)/2 = 60, variance = -20
    expect(result.plannedProgress).toBe(80);
    expect(result.actualProgress).toBe(60);
    expect(result.progressVariance).toBe(-20);
    expect(result.scheduleIndicator).toBe('BEHIND_SCHEDULE');
  });

  it('handles empty parents explicitly without throwing or using parent dates', () => {
    const tasks: TaskDTO[] = [
      makeTask({
        taskId: 'p-empty',
        taskName: 'Empty Phase',
        taskType: 'PHASE',
        parentId: null,
        startDate: '2026-12-01',
        endDate: '2026-12-10'
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    expect(result.plannedProgress).toBeNull();
    expect(result.actualProgress).toBeNull();
    expect(result.progressVariance).toBeNull();
    expect(result.scheduleIndicator).toBe('NOT_APPLICABLE');
    expect(result.hierarchy?.[0].isEmptyParent).toBe(true);
    expect(result.hierarchy?.[0].plannedProgress).toBeNull();
  });

  it('excludes soft-deleted tasks and descendants of soft-deleted parents', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({ taskId: 'g1', taskName: 'Active Group', taskType: 'TASK_GROUP', parentId: 'p1' }),
      makeTask({
        taskId: 'g-del',
        taskName: 'Deleted Group',
        taskType: 'TASK_GROUP',
        parentId: 'p1',
        isDeleted: true
      }),
      makeTask({
        taskId: 'l1',
        taskName: 'Active Leaf',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 60
      }),
      makeTask({
        taskId: 'l-del',
        taskName: 'Deleted Leaf',
        taskType: 'LEAF_TASK',
        parentId: 'g1',
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'COMPLETED',
        activePercentage: 100,
        isDeleted: true
      }),
      makeTask({
        taskId: 'l-under-del-group',
        taskName: 'Child Under Deleted Group',
        taskType: 'LEAF_TASK',
        parentId: 'g-del',
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'NOT_STARTED',
        activePercentage: 0
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    expect(result.totalTaskCount).toBe(3); // p1, g1, l1 only
    expect(result.leafTaskCount).toBe(1);
    expect(result.plannedProgress).toBe(60);
    expect(result.actualProgress).toBe(60);
    expect(result.scheduleIndicator).toBe('ON_TRACK');
  });

  it('rejects parent-child project mismatch explicitly', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({
        taskId: 'g-mismatch',
        projectId: 'proj-other',
        taskName: 'Cross Project Child',
        taskType: 'TASK_GROUP',
        parentId: 'p1'
      })
    ];

    expect(() => calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' })).toThrow(
      HierarchyError
    );
  });

  it('supports arbitrary deeper nesting beyond Phase -> Task Group -> Leaf Task', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Level 1 Phase', taskType: 'PHASE', parentId: null }),
      makeTask({ taskId: 'g1', taskName: 'Level 2 Group', taskType: 'TASK_GROUP', parentId: 'p1' }),
      makeTask({
        taskId: 'g2',
        taskName: 'Level 3 Sub-Group',
        taskType: 'TASK_GROUP',
        parentId: 'g1'
      }),
      makeTask({
        taskId: 'g3',
        taskName: 'Level 4 Nested Group',
        taskType: 'TASK_GROUP',
        parentId: 'g2'
      }),
      makeTask({
        taskId: 'l1',
        taskName: 'Level 5 Leaf A',
        taskType: 'LEAF_TASK',
        parentId: 'g3',
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        status: 'COMPLETED',
        activePercentage: 100
      }),
      makeTask({
        taskId: 'l2',
        taskName: 'Level 5 Leaf B',
        taskType: 'LEAF_TASK',
        parentId: 'g3',
        startDate: '2026-12-07',
        endDate: '2026-12-18', // 60% on Dec 14
        status: 'IN_PROGRESS',
        activePercentage: 40
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    expect(result.plannedProgress).toBe(80);
    expect(result.actualProgress).toBe(70);
    expect(result.progressVariance).toBe(-10);
    expect(result.totalTaskCount).toBe(6);
  });

  it('rounds percentages only at final response serialization to avoid intermediate drift', () => {
    // 3 working days (Dec 7, 8, 9), asOf Dec 7 => 33.333333...%
    // 3 working days (Dec 7, 8, 9), asOf Dec 8 => 66.666666...%
    // Unrounded mean = (33.333333 + 66.666666) / 2 = 50% exactly!
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', parentId: null }),
      makeTask({
        taskId: 'l1',
        taskName: '1/3 Task',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        startDate: '2026-12-07',
        endDate: '2026-12-09',
        status: 'IN_PROGRESS',
        activePercentage: 100 / 3
      }),
      makeTask({
        taskId: 'l2',
        taskName: '2/3 Task',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        startDate: '2026-12-04', // Fri Dec 4, Mon Dec 7, Tue Dec 8 => asOf Dec 7 = 2/3
        endDate: '2026-12-08',
        status: 'IN_PROGRESS',
        activePercentage: (2 * 100) / 3
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-07' });
    expect(result.plannedProgress).toBe(50);
    expect(result.actualProgress).toBe(50);
    expect(result.progressVariance).toBe(0);
    expect(result.hierarchy?.[0].children[0].plannedProgress).toBe(33.33);
    expect(result.hierarchy?.[0].children[1].plannedProgress).toBe(66.67);
  });
});
