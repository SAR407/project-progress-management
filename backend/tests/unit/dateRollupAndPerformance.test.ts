import { ProjectDTO, TaskDTO } from '../../src/types/domain';
import { calculateProjectProgress } from '../../src/utils/hierarchyAggregation';

const TS = '2026-12-01T00:00:00.000Z';

function buildLargeHierarchy(
  method: 'DURATION_BASED' | 'MILESTONE_BASED',
  phaseCount = 10,
  groupsPerPhase = 10,
  leavesPerGroup = 10
): { project: ProjectDTO; tasks: TaskDTO[] } {
  const project: ProjectDTO = {
    projectId: 'proj-perf',
    projectName: 'Large Scale Benchmark',
    description: '',
    timezone: 'UTC',
    calculationMethod: method,
    percentageValidationMode: 'STRICT',
    isAllocationFinalized: false,
    allocationFinalizedAt: null,
    startDate: null,
    endDate: null,
    isDeleted: false,
    createdAt: TS,
    updatedAt: TS
  };

  const tasks: TaskDTO[] = [];
  for (let p = 0; p < phaseCount; p += 1) {
    const phaseId = `p-${p}`;
    tasks.push({
      taskId: phaseId,
      projectId: 'proj-perf',
      parentId: null,
      taskName: `Phase ${p}`,
      taskType: 'PHASE',
      startDate: null,
      endDate: null,
      status: 'IN_PROGRESS',
      activePercentage: null,
      manualPercentage: null,
      isDeleted: false,
      createdAt: TS,
      updatedAt: TS
    });
    for (let g = 0; g < groupsPerPhase; g += 1) {
      const groupId = `g-${p}-${g}`;
      tasks.push({
        taskId: groupId,
        projectId: 'proj-perf',
        parentId: phaseId,
        taskName: `Group ${p}.${g}`,
        taskType: 'TASK_GROUP',
        startDate: null,
        endDate: null,
        status: 'IN_PROGRESS',
        activePercentage: null,
        manualPercentage: null,
        isDeleted: false,
        createdAt: TS,
        updatedAt: TS
      });
      for (let l = 0; l < leavesPerGroup; l += 1) {
        tasks.push({
          taskId: `l-${p}-${g}-${l}`,
          projectId: 'proj-perf',
          parentId: groupId,
          taskName: `Leaf ${p}.${g}.${l}`,
          taskType: 'LEAF_TASK',
          startDate: '2026-12-07',
          endDate: '2026-12-18',
          status: 'IN_PROGRESS',
          activePercentage: 50,
          manualPercentage: null,
          isDeleted: false,
          createdAt: TS,
          updatedAt: TS
        });
      }
    }
  }

  return { project, tasks };
}

describe('Automatic Date Rollup, Scale & Deterministic Invariants', () => {
  it('recursively rolls up earliest startDate and latest endDate across tasks and project for both methods', () => {
    for (const method of ['DURATION_BASED', 'MILESTONE_BASED'] as const) {
      const project: ProjectDTO = {
        projectId: 'proj-dates',
        projectName: 'Date Rollup',
        description: '',
        timezone: 'UTC',
        calculationMethod: method,
        percentageValidationMode: 'STRICT',
        isAllocationFinalized: false,
        allocationFinalizedAt: null,
        startDate: null,
        endDate: null,
        isDeleted: false,
        createdAt: TS,
        updatedAt: TS
      };

      const tasks: TaskDTO[] = [
        {
          taskId: 'p1',
          projectId: 'proj-dates',
          parentId: null,
          taskName: 'Phase 1',
          taskType: 'PHASE',
          startDate: null,
          endDate: null,
          status: 'IN_PROGRESS',
          activePercentage: null,
          manualPercentage: method === 'MILESTONE_BASED' ? 100 : null,
          isDeleted: false,
          createdAt: TS,
          updatedAt: TS
        },
        {
          taskId: 'l1',
          projectId: 'proj-dates',
          parentId: 'p1',
          taskName: 'Task 1',
          taskType: 'LEAF_TASK',
          startDate: '2026-02-02',
          endDate: '2026-02-06',
          status: 'COMPLETED',
          activePercentage: 100,
          manualPercentage: method === 'MILESTONE_BASED' ? 50 : null,
          isDeleted: false,
          createdAt: TS,
          updatedAt: TS
        },
        {
          taskId: 'l2',
          projectId: 'proj-dates',
          parentId: 'p1',
          taskName: 'Task 2',
          taskType: 'LEAF_TASK',
          startDate: '2026-02-03',
          endDate: '2026-02-08',
          status: 'IN_PROGRESS',
          activePercentage: 50,
          manualPercentage: method === 'MILESTONE_BASED' ? 50 : null,
          isDeleted: false,
          createdAt: TS,
          updatedAt: TS
        },
        {
          taskId: 'l-deleted',
          projectId: 'proj-dates',
          parentId: 'p1',
          taskName: 'Deleted Task',
          taskType: 'LEAF_TASK',
          startDate: '2025-01-01',
          endDate: '2027-12-31',
          status: 'NOT_STARTED',
          activePercentage: 0,
          manualPercentage: null,
          isDeleted: true,
          createdAt: TS,
          updatedAt: TS
        }
      ];

      const res = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-02-05' });
      expect(res.startDate).toBe('2026-02-02');
      expect(res.endDate).toBe('2026-02-08');
      expect(res.hierarchy![0].startDate).toBe('2026-02-02');
      expect(res.hierarchy![0].endDate).toBe('2026-02-08');
    }
  });

  it('evaluates 1,110-task hierarchy reliably, deterministically, and without mutating inputs', () => {
    const { project, tasks } = buildLargeHierarchy('MILESTONE_BASED', 10, 10, 10); // 10 + 100 + 1000 = 1110 tasks
    const snapshot = JSON.stringify(tasks);

    const start = performance.now();
    const res1 = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    const elapsedMs = performance.now() - start;
    const res2 = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });

    expect(res1.totalTaskCount).toBe(1110);
    expect(res1.leafTaskCount).toBe(1000);
    expect(res1.plannedProgress).toBe(60);
    expect(res1.actualProgress).toBe(50);
    expect(res1.progressVariance).toBe(-10);
    expect(res1.allocationSummary?.allocatedPercentage).toBe(100);
    expect(res1.hierarchy).toEqual(res2.hierarchy);
    expect(JSON.stringify(tasks)).toBe(snapshot);
    expect(elapsedMs).toBeLessThan(2000);
  });
});
