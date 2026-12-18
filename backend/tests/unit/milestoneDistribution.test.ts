import { TaskDTO } from '../../src/types/domain';
import { InvalidProgressError } from '../../src/utils/errors';
import { buildProjectHierarchy } from '../../src/utils/hierarchyAggregation';
import {
  distributeProjectAllocations,
  distributeSiblingRoundingRemainder,
  validateManualPercentage
} from '../../src/utils/percentageDistribution';

const TS = '2026-12-01T00:00:00.000Z';

function makeTask(
  overrides: Partial<TaskDTO> & Pick<TaskDTO, 'taskId' | 'taskName' | 'taskType'>
): TaskDTO {
  return {
    projectId: 'proj-m',
    parentId: null,
    startDate: null,
    endDate: null,
    status: 'NOT_STARTED',
    activePercentage: null,
    manualPercentage: null,
    isDeleted: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides
  };
}

describe('Milestone Percentage Distribution & Validation Modes', () => {
  it('Scenario A: distributes parent 60% equally across all automatic children (20% each)', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p2', taskName: 'Phase 2', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({ taskId: 'c1', taskName: 'Child 1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'c2', taskName: 'Child 2', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'c3', taskName: 'Child 3', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'c4', taskName: 'Leaf 2', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: 40 })
    ];

    const { roots } = buildProjectHierarchy('proj-m', tasks);
    const result = distributeProjectAllocations(roots, 'STRICT');

    expect(result.nodeAllocations.get('c1')?.displayEffectivePercentage).toBe(20);
    expect(result.nodeAllocations.get('c2')?.displayEffectivePercentage).toBe(20);
    expect(result.nodeAllocations.get('c3')?.displayEffectivePercentage).toBe(20);
    expect(result.nodeAllocations.get('c1')?.percentageSource).toBe('AUTO');
    expect(result.summary.isValid).toBe(true);
  });

  it('Scenario B: distributes mixed manual (25%) and automatic children under 60% parent (25%, 17.5%, 17.5%)', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p2', taskName: 'Phase 2', taskType: 'PHASE', manualPercentage: null }),
      makeTask({ taskId: 'c1', taskName: 'Child 1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 25 }),
      makeTask({ taskId: 'c2', taskName: 'Child 2', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'c3', taskName: 'Child 3', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'c4', taskName: 'P2 Leaf', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: null })
    ];

    const { roots } = buildProjectHierarchy('proj-m', tasks);
    const result = distributeProjectAllocations(roots, 'STRICT');

    expect(result.nodeAllocations.get('p2')?.displayEffectivePercentage).toBe(40);
    expect(result.nodeAllocations.get('c1')?.displayEffectivePercentage).toBe(25);
    expect(result.nodeAllocations.get('c1')?.percentageSource).toBe('MANUAL');
    expect(result.nodeAllocations.get('c2')?.displayEffectivePercentage).toBe(17.5);
    expect(result.nodeAllocations.get('c3')?.displayEffectivePercentage).toBe(17.5);
    expect(result.summary.isValid).toBe(true);
  });

  it('Scenario C & D: preserves nested manual allocations and recursive distribution across depth', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p-plan', taskName: 'Planning', taskType: 'PHASE', manualPercentage: 20 }),
      makeTask({ taskId: 'p-tech', taskName: 'Technology', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p-chg', taskName: 'Change Management', taskType: 'PHASE', manualPercentage: 20 }),
      makeTask({ taskId: 'g-infra', taskName: 'Infrastructure', taskType: 'TASK_GROUP', parentId: 'p-tech', manualPercentage: 25 }),
      makeTask({ taskId: 'g-app', taskName: 'Application', taskType: 'TASK_GROUP', parentId: 'p-tech', manualPercentage: null }),
      makeTask({ taskId: 'g-test', taskName: 'Testing', taskType: 'TASK_GROUP', parentId: 'p-tech', manualPercentage: null }),
      makeTask({ taskId: 'l-srv', taskName: 'Server Setup', taskType: 'LEAF_TASK', parentId: 'g-infra', manualPercentage: null }),
      makeTask({ taskId: 'l-net', taskName: 'Network Setup', taskType: 'LEAF_TASK', parentId: 'g-infra', manualPercentage: null }),
      makeTask({ taskId: 'l-fe', taskName: 'Frontend Dev', taskType: 'LEAF_TASK', parentId: 'g-app', manualPercentage: null }),
      makeTask({ taskId: 'l-be', taskName: 'Backend Dev', taskType: 'LEAF_TASK', parentId: 'g-app', manualPercentage: null }),
      makeTask({ taskId: 'l-int', taskName: 'Integration Test', taskType: 'LEAF_TASK', parentId: 'g-test', manualPercentage: 10 }),
      makeTask({ taskId: 'l-uat', taskName: 'UAT', taskType: 'LEAF_TASK', parentId: 'g-test', manualPercentage: null }),
      makeTask({ taskId: 'l-plan', taskName: 'Plan Leaf', taskType: 'LEAF_TASK', parentId: 'p-plan', manualPercentage: null }),
      makeTask({ taskId: 'l-chg', taskName: 'Change Leaf', taskType: 'LEAF_TASK', parentId: 'p-chg', manualPercentage: null })
    ];

    const { roots } = buildProjectHierarchy('proj-m', tasks);
    const result = distributeProjectAllocations(roots, 'STRICT');

    expect(result.nodeAllocations.get('g-app')?.displayEffectivePercentage).toBe(17.5);
    expect(result.nodeAllocations.get('g-test')?.displayEffectivePercentage).toBe(17.5);
    expect(result.nodeAllocations.get('l-srv')?.displayEffectivePercentage).toBe(12.5);
    expect(result.nodeAllocations.get('l-net')?.displayEffectivePercentage).toBe(12.5);
    expect(result.nodeAllocations.get('l-fe')?.displayEffectivePercentage).toBe(8.75);
    expect(result.nodeAllocations.get('l-be')?.displayEffectivePercentage).toBe(8.75);
    expect(result.nodeAllocations.get('l-int')?.displayEffectivePercentage).toBe(10);
    expect(result.nodeAllocations.get('l-uat')?.displayEffectivePercentage).toBe(7.5);
    expect(result.summary.isValid).toBe(true);
  });

  it('STRICT mode detects over-allocation errors and incomplete draft warnings', () => {
    const overAllocated: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p2', taskName: 'Phase 2', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({ taskId: 'c1', taskName: 'C1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 25 }),
      makeTask({ taskId: 'c2', taskName: 'C2', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 20 }),
      makeTask({ taskId: 'c3', taskName: 'C3', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 20 })
    ];

    const overRes = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', overAllocated).roots,
      'STRICT'
    );
    expect(overRes.summary.errors.length).toBeGreaterThan(0);
    expect(overRes.summary.isValid).toBe(false);
    expect(overRes.summary.isValidForFinalization).toBe(false);

    const incomplete: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Phase 1', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p2', taskName: 'Phase 2', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({ taskId: 'c1', taskName: 'C1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 25 }),
      makeTask({ taskId: 'c2', taskName: 'C2', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 20 }),
      makeTask({ taskId: 'l2', taskName: 'L2', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: 40 })
    ];

    const incRes = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', incomplete).roots,
      'STRICT'
    );
    expect(incRes.summary.errors).toHaveLength(0);
    expect(incRes.summary.warnings.some((w) => w.includes('15%'))).toBe(true);
    expect(incRes.summary.isProvisional).toBe(true);
    expect(incRes.summary.isValidForFinalization).toBe(false);
  });

  it('NORMALIZATION mode normalizes 70%, 40%, 30% to 50%, 28.57%, 21.43% and preserves original values', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'A', taskType: 'PHASE', manualPercentage: 70 }),
      makeTask({ taskId: 'p2', taskName: 'B', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({ taskId: 'p3', taskName: 'C', taskType: 'PHASE', manualPercentage: 30 }),
      makeTask({ taskId: 'l1', taskName: 'L1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'l2', taskName: 'L2', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: null }),
      makeTask({ taskId: 'l3', taskName: 'L3', taskType: 'LEAF_TASK', parentId: 'p3', manualPercentage: null })
    ];

    const res = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', tasks).roots,
      'NORMALIZATION'
    );

    expect(res.nodeAllocations.get('p1')?.manualPercentage).toBe(70);
    expect(res.nodeAllocations.get('p1')?.rawEffectivePercentage).toBeCloseTo(50, 6);
    expect(res.nodeAllocations.get('p2')?.rawEffectivePercentage).toBeCloseTo((40 / 140) * 100, 6);
    expect(res.nodeAllocations.get('p3')?.rawEffectivePercentage).toBeCloseTo((30 / 140) * 100, 6);
    expect(res.nodeAllocations.get('p1')?.percentageSource).toBe('NORMALIZED');

    const dispSum =
      (res.nodeAllocations.get('p1')?.displayEffectivePercentage ?? 0) +
      (res.nodeAllocations.get('p2')?.displayEffectivePercentage ?? 0) +
      (res.nodeAllocations.get('p3')?.displayEffectivePercentage ?? 0);
    expect(dispSum).toBeCloseTo(100, 2);

    // Mixed manual exceeding parent with automatic sibling -> automatic receives 0%
    const mixedOver: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'P1', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p2', taskName: 'P2', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({ taskId: 'c1', taskName: 'C1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 45 }),
      makeTask({ taskId: 'c2', taskName: 'C2', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: 45 }),
      makeTask({ taskId: 'c3', taskName: 'C3 Auto', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'l2', taskName: 'L2', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: 40 })
    ];
    const mixedRes = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', mixedOver).roots,
      'NORMALIZATION'
    );
    expect(mixedRes.nodeAllocations.get('c1')?.rawEffectivePercentage).toBeCloseTo(30, 6);
    expect(mixedRes.nodeAllocations.get('c2')?.rawEffectivePercentage).toBeCloseTo(30, 6);
    expect(mixedRes.nodeAllocations.get('c3')?.rawEffectivePercentage).toBe(0);

    // Zero-total manual allocation under positive parent must not divide by zero
    const zeroManual: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Zero', taskType: 'PHASE', manualPercentage: 0 }),
      makeTask({ taskId: 'p2', taskName: 'Zero 2', taskType: 'PHASE', manualPercentage: 0 })
    ];
    const zeroRes = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', zeroManual).roots,
      'NORMALIZATION'
    );
    expect(zeroRes.summary.errors.length).toBeGreaterThan(0);
    expect(zeroRes.summary.isValid).toBe(false);
  });

  it('FLEXIBLE mode preserves over/under allocations, assigns 0 to auto on negative remainder, and flags provisional', () => {
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'P1', taskType: 'PHASE', manualPercentage: 70 }),
      makeTask({ taskId: 'p2', taskName: 'P2', taskType: 'PHASE', manualPercentage: 50 }),
      makeTask({ taskId: 'p3', taskName: 'P3 Auto', taskType: 'PHASE', manualPercentage: null }),
      makeTask({ taskId: 'l1', taskName: 'L1', taskType: 'LEAF_TASK', parentId: 'p1', manualPercentage: null }),
      makeTask({ taskId: 'l2', taskName: 'L2', taskType: 'LEAF_TASK', parentId: 'p2', manualPercentage: null }),
      makeTask({ taskId: 'l3', taskName: 'L3', taskType: 'LEAF_TASK', parentId: 'p3', manualPercentage: null })
    ];

    const res = distributeProjectAllocations(
      buildProjectHierarchy('proj-m', tasks).roots,
      'FLEXIBLE'
    );

    expect(res.nodeAllocations.get('p1')?.displayEffectivePercentage).toBe(70);
    expect(res.nodeAllocations.get('p2')?.displayEffectivePercentage).toBe(50);
    expect(res.nodeAllocations.get('p3')?.displayEffectivePercentage).toBe(0);
    expect(res.summary.allocatedPercentage).toBe(120);
    expect(res.summary.excessAllocation).toBe(20);
    expect(res.summary.isProvisional).toBe(true);
    expect(res.summary.warnings.length).toBeGreaterThan(0);
  });

  it('handles deterministic remainder distribution for 25 / 3 => [8.33, 8.33, 8.34] and rejects invalid inputs', () => {
    const rounded = distributeSiblingRoundingRemainder(
      [25 / 3, 25 / 3, 25 / 3],
      ['AUTO', 'AUTO', 'AUTO'],
      25,
      true
    );
    expect(rounded).toEqual([8.33, 8.33, 8.34]);
    expect(rounded.reduce((a, b) => a + b, 0)).toBeCloseTo(25, 2);

    expect(() => validateManualPercentage(-1, 'STRICT')).toThrow(InvalidProgressError);
    expect(() => validateManualPercentage(101, 'STRICT')).toThrow(InvalidProgressError);
    expect(() => validateManualPercentage(Number.NaN, 'STRICT')).toThrow(InvalidProgressError);
    expect(() => validateManualPercentage(Number.POSITIVE_INFINITY, 'FLEXIBLE')).toThrow(
      InvalidProgressError
    );
    expect(validateManualPercentage(0, 'STRICT')).toBe(0);
  });
});
