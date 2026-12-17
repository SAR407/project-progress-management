import { DEFAULT_STATUS_PROGRESS_FALLBACK } from '../../src/config/progressConfig';
import { ProjectDTO, TaskDTO, TaskStatus } from '../../src/types/domain';
import { calculateLeafActualProgress } from '../../src/utils/actualProgress';
import { InvalidProgressError } from '../../src/utils/errors';
import { calculateProjectProgress } from '../../src/utils/hierarchyAggregation';

describe('Actual Progress Calculation', () => {
  it('treats explicit 0% activePercentage as valid and non-estimated', () => {
    const result = calculateLeafActualProgress(0, 'IN_PROGRESS');
    expect(result).toEqual({
      actualProgress: 0,
      source: 'EXPLICIT_PERCENTAGE',
      isEstimated: false
    });
  });

  it('uses explicit 50% and 100% activePercentage without status fallback', () => {
    expect(calculateLeafActualProgress(50, 'NOT_STARTED')).toEqual({
      actualProgress: 50,
      source: 'EXPLICIT_PERCENTAGE',
      isEstimated: false
    });

    expect(calculateLeafActualProgress(100, 'IN_PROGRESS')).toEqual({
      actualProgress: 100,
      source: 'EXPLICIT_PERCENTAGE',
      isEstimated: false
    });
  });

  it('uses status fallback when activePercentage is null or undefined', () => {
    const expected: Record<TaskStatus, number> = {
      NOT_STARTED: 0,
      OPEN: 0,
      IN_PROGRESS: 50,
      COMPLETED: 100,
      CLOSED: 100
    };

    for (const [status, value] of Object.entries(expected) as Array<[TaskStatus, number]>) {
      expect(calculateLeafActualProgress(null, status)).toEqual({
        actualProgress: value,
        source: 'STATUS_FALLBACK',
        isEstimated: true
      });
      expect(calculateLeafActualProgress(undefined, status)).toEqual({
        actualProgress: value,
        source: 'STATUS_FALLBACK',
        isEstimated: true
      });
    }
  });

  it('supports configurable status fallback mappings', () => {
    const customFallback = {
      ...DEFAULT_STATUS_PROGRESS_FALLBACK,
      IN_PROGRESS: 40,
      OPEN: 10
    };

    expect(calculateLeafActualProgress(null, 'IN_PROGRESS', customFallback)).toEqual({
      actualProgress: 40,
      source: 'STATUS_FALLBACK',
      isEstimated: true
    });
    expect(calculateLeafActualProgress(undefined, 'OPEN', customFallback)).toEqual({
      actualProgress: 10,
      source: 'STATUS_FALLBACK',
      isEstimated: true
    });
  });

  it('rejects negative, >100, NaN, and Infinity percentages without silent fallback', () => {
    expect(() => calculateLeafActualProgress(-1, 'IN_PROGRESS')).toThrow(InvalidProgressError);
    expect(() => calculateLeafActualProgress(101, 'IN_PROGRESS')).toThrow(InvalidProgressError);
    expect(() => calculateLeafActualProgress(100.01, 'COMPLETED')).toThrow(InvalidProgressError);
    expect(() => calculateLeafActualProgress(Number.NaN, 'IN_PROGRESS')).toThrow(
      InvalidProgressError
    );
    expect(() => calculateLeafActualProgress(Number.POSITIVE_INFINITY, 'IN_PROGRESS')).toThrow(
      InvalidProgressError
    );
    expect(() => calculateLeafActualProgress(Number.NEGATIVE_INFINITY, 'IN_PROGRESS')).toThrow(
      InvalidProgressError
    );
  });

  it('communicates historical asOfDate limitation without fabricating historical actual progress', () => {
    const project: ProjectDTO = {
      projectId: 'proj-hist',
      projectName: 'Historical Test',
      description: '',
      timezone: 'UTC',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      isDeleted: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-16T10:00:00.000Z'
    };

    const tasks: TaskDTO[] = [
      {
        taskId: 'leaf-1',
        projectId: 'proj-hist',
        parentId: null,
        taskName: 'Leaf',
        taskType: 'LEAF_TASK',
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 80,
        isDeleted: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-16T10:00:00.000Z'
      }
    ];

    const pastResult = calculateProjectProgress(project, tasks, null, {
      asOfDate: '2026-12-10',
      now: new Date('2026-12-16T12:00:00.000Z')
    });

    expect(pastResult.calculationDate).toBe('2026-12-10');
    expect(pastResult.isHistoricalAsOfDate).toBe(true);
    expect(pastResult.actualProgressDataLimitation).toContain('Historical actual progress snapshots');
    // Planned on Dec 10 (4/10 days = 40%), actual remains latest recorded 80%
    expect(pastResult.plannedProgress).toBe(40);
    expect(pastResult.actualProgress).toBe(80);
  });
});
