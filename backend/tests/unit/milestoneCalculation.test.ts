import { ProjectDTO, TaskDTO } from '../../src/types/domain';
import { calculateProjectProgress } from '../../src/utils/hierarchyAggregation';

const TS = '2026-12-01T00:00:00.000Z';

function makeMilestoneProject(
  overrides: Partial<ProjectDTO> = {}
): ProjectDTO {
  return {
    projectId: 'proj-milestone',
    projectName: 'Milestone Project',
    description: '',
    timezone: 'UTC',
    calculationMethod: 'MILESTONE_BASED',
    percentageValidationMode: 'STRICT',
    isAllocationFinalized: false,
    allocationFinalizedAt: null,
    startDate: null,
    endDate: null,
    isDeleted: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides
  };
}

function makeTask(
  overrides: Partial<TaskDTO> & Pick<TaskDTO, 'taskId' | 'taskName' | 'taskType'>
): TaskDTO {
  return {
    projectId: 'proj-milestone',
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

describe('Milestone-Based Progress Calculation Engine', () => {
  it('Section 20 Mandatory Example: verifies Technology Implementation 60% phase math', () => {
    const project = makeMilestoneProject();
    // 10 working days: 2026-12-07 (Mon) to 2026-12-18 (Fri)
    // Evaluation date 2026-12-11 (Fri) = 5/10 = 50%
    // Evaluation date 2026-12-14 (Mon) = 6/10 = 60%
    // Evaluation date 2026-12-08 (Tue) = 2/10 = 20%
    // Set leaf date windows so on asOfDate = 2026-12-11:
    // Infra = 50% local planned, AppDev = 60% local planned, IntTest = 20% local planned
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p-tech', taskName: 'Technology Implementation', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'p-other', taskName: 'Other Phase', taskType: 'PHASE', manualPercentage: 40 }),
      makeTask({
        taskId: 'l-infra',
        taskName: 'Infrastructure Setup',
        taskType: 'LEAF_TASK',
        parentId: 'p-tech',
        manualPercentage: 25,
        startDate: '2026-12-07',
        endDate: '2026-12-18', // on Dec 11: 5/10 = 50%
        status: 'IN_PROGRESS',
        activePercentage: 80
      }),
      makeTask({
        taskId: 'l-app',
        taskName: 'Application Development',
        taskType: 'LEAF_TASK',
        parentId: 'p-tech',
        manualPercentage: 17.5,
        startDate: '2026-12-09',
        endDate: '2026-12-15', // Dec 9,10,11,14,15 = 5 days; on Dec 11 = 3/5 = 60%
        status: 'IN_PROGRESS',
        activePercentage: 40
      }),
      makeTask({
        taskId: 'l-int',
        taskName: 'Integration & Testing',
        taskType: 'LEAF_TASK',
        parentId: 'p-tech',
        manualPercentage: 17.5,
        startDate: '2026-12-11',
        endDate: '2026-12-17', // Dec 11,14,15,16,17 = 5 days; on Dec 11 = 1/5 = 20%
        status: 'IN_PROGRESS',
        activePercentage: 10
      }),
      makeTask({
        taskId: 'l-other',
        taskName: 'Other Leaf',
        taskType: 'LEAF_TASK',
        parentId: 'p-other',
        manualPercentage: 40,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 50
      })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-11' });
    const techPhase = result.hierarchy![0];
    const [infra, app, intTest] = techPhase.children;

    expect(infra.plannedContribution).toBe(12.5);
    expect(infra.actualContribution).toBe(20);
    expect(app.plannedContribution).toBe(10.5);
    expect(app.actualContribution).toBe(7);
    expect(intTest.plannedContribution).toBe(3.5);
    expect(intTest.actualContribution).toBe(1.75);

    expect(techPhase.effectivePercentage).toBe(60);
    expect(techPhase.plannedContribution).toBe(26.5);
    expect(techPhase.actualContribution).toBe(28.75);
    expect(techPhase.contributionVariance).toBe(2.25);
    expect(techPhase.localPlannedProgress).toBe(44.17); // 26.5 / 60 * 100 = 44.1666...
    expect(techPhase.localActualProgress).toBe(47.92);  // 28.75 / 60 * 100 = 47.9166...
    expect(techPhase.localVariance).toBe(3.75);
  });

  it('Section 21 Mandatory SAP Activate Example: derives project actual progress of 36% from leaf tasks', () => {
    const project = makeMilestoneProject({
      projectId: 'proj-sap-activate',
      projectName: 'SAP S/4HANA Cloud Implementation'
    });

    const tasks: TaskDTO[] = [
      makeTask({ projectId: 'proj-sap-activate', taskId: 'ph-disc', taskName: 'Discover', taskType: 'PHASE', manualPercentage: 10 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'ph-prep', taskName: 'Prepare', taskType: 'PHASE', manualPercentage: 15 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'ph-expl', taskName: 'Explore', taskType: 'PHASE', manualPercentage: 35 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'ph-real', taskName: 'Realize', taskType: 'PHASE', manualPercentage: 25 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'ph-depl', taskName: 'Deploy', taskType: 'PHASE', manualPercentage: 15 }),

      // Discover (10%): 5% + 5% at 100% => 10%
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-bpd', taskName: 'Business Process Discovery', taskType: 'LEAF_TASK', parentId: 'ph-disc', manualPercentage: 5, startDate: '2026-11-02', endDate: '2026-11-06', status: 'COMPLETED', activePercentage: 100 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-sld', taskName: 'System Landscape Design', taskType: 'LEAF_TASK', parentId: 'ph-disc', manualPercentage: 5, startDate: '2026-11-09', endDate: '2026-11-13', status: 'COMPLETED', activePercentage: 100 }),

      // Prepare (15%): 8% + 7% at 80% => 12%
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-prov', taskName: 'System Provisioning', taskType: 'LEAF_TASK', parentId: 'ph-prep', manualPercentage: 8, startDate: '2026-11-16', endDate: '2026-11-27', status: 'IN_PROGRESS', activePercentage: 80 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-mdp', taskName: 'Master Data Preparation', taskType: 'LEAF_TASK', parentId: 'ph-prep', manualPercentage: 7, startDate: '2026-11-16', endDate: '2026-11-27', status: 'IN_PROGRESS', activePercentage: 80 }),

      // Explore (35%): 15% + 12% + 8% at 40% => 14%
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-fi', taskName: 'Finance Configuration', taskType: 'LEAF_TASK', parentId: 'ph-expl', manualPercentage: 15, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-sd', taskName: 'Sales & Distribution Setup', taskType: 'LEAF_TASK', parentId: 'ph-expl', manualPercentage: 12, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-mm', taskName: 'Material Management', taskType: 'LEAF_TASK', parentId: 'ph-expl', manualPercentage: 8, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 }),

      // Realize (25%): 3 Auto children (8.333...% each) at 0% => 0%
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-uat', taskName: 'User Acceptance Testing', taskType: 'LEAF_TASK', parentId: 'ph-real', manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-mig', taskName: 'Data Migration', taskType: 'LEAF_TASK', parentId: 'ph-real', manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-glp', taskName: 'Go-Live Preparation', taskType: 'LEAF_TASK', parentId: 'ph-real', manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 }),

      // Deploy (15%): 7.5% + 7.5% at 0% => 0%
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-gle', taskName: 'Go-Live Execution', taskType: 'LEAF_TASK', parentId: 'ph-depl', manualPercentage: 7.5, startDate: '2027-01-18', endDate: '2027-01-22', status: 'NOT_STARTED', activePercentage: null }),
      makeTask({ projectId: 'proj-sap-activate', taskId: 'l-hyp', taskName: 'Hypercare Support', taskType: 'LEAF_TASK', parentId: 'ph-depl', manualPercentage: 7.5, startDate: '2027-01-25', endDate: '2027-01-29', status: 'NOT_STARTED', activePercentage: null })
    ];

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-10' });
    const [disc, prep, expl, real, depl] = result.hierarchy!;

    expect(disc.actualContribution).toBe(10);
    expect(disc.localActualProgress).toBe(100);
    expect(prep.actualContribution).toBe(12);
    expect(prep.localActualProgress).toBe(80);
    expect(expl.actualContribution).toBe(14);
    expect(expl.localActualProgress).toBe(40);
    expect(real.actualContribution).toBe(0);
    expect(real.localActualProgress).toBe(0);
    expect(depl.actualContribution).toBe(0);
    expect(depl.localActualProgress).toBe(0);

    expect(result.actualProgress).toBe(36);
    expect(result.allocationSummary?.isValid).toBe(true);
    expect(result.startDate).toBe('2026-11-02');
    expect(result.endDate).toBe('2027-01-29');
  });

  it('Section 22 Mandatory Multi-Level Hierarchy Test: verifies exact task group, phase, and project totals', () => {
    const project = makeMilestoneProject();
    // Use asOfDate = 2026-12-11 (Friday) with calendar-aligned leaf ranges for exact local planned percentages:
    // 100%: 2026-12-07..2026-12-11 (5/5)
    // 80%:  2026-12-08..2026-12-14 (4/5: Dec 8,9,10,11 out of Dec 8,9,10,11,14)
    // 60%:  2026-12-09..2026-12-15 (3/5)
    // 40%:  2026-12-10..2026-12-16 (2/5)
    // 20%:  2026-12-11..2026-12-17 (1/5)
    // 0%:   2026-12-14..2026-12-18 (before start)
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'ph-strat', taskName: 'Strategy', taskType: 'PHASE', manualPercentage: 20 }),
      makeTask({ taskId: 'ph-tech', taskName: 'Technology', taskType: 'PHASE', manualPercentage: 60 }),
      makeTask({ taskId: 'ph-chg', taskName: 'Change Management', taskType: 'PHASE', manualPercentage: 20 }),

      makeTask({ taskId: 'l-strat', taskName: 'Strategy Work', taskType: 'LEAF_TASK', parentId: 'ph-strat', manualPercentage: 20, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 }),
      makeTask({ taskId: 'l-chg', taskName: 'Change Work', taskType: 'LEAF_TASK', parentId: 'ph-chg', manualPercentage: 20, startDate: '2026-12-07', endDate: '2026-12-22', status: 'IN_PROGRESS', activePercentage: 10 }), // on Dec 11: 5/12? Let's use 4/16 = 25% => 25% of 20% = 5% planned!
      makeTask({ taskId: 'g-infra', taskName: 'Infrastructure', taskType: 'TASK_GROUP', parentId: 'ph-tech', manualPercentage: 25 }),
      makeTask({ taskId: 'g-app', taskName: 'Application', taskType: 'TASK_GROUP', parentId: 'ph-tech', manualPercentage: 17.5 }),
      makeTask({ taskId: 'g-test', taskName: 'Testing', taskType: 'TASK_GROUP', parentId: 'ph-tech', manualPercentage: 17.5 }),

      makeTask({ taskId: 'l-srv', taskName: 'Server Setup', taskType: 'LEAF_TASK', parentId: 'g-infra', manualPercentage: 12.5, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 }),
      makeTask({ taskId: 'l-net', taskName: 'Network Setup', taskType: 'LEAF_TASK', parentId: 'g-infra', manualPercentage: 12.5, startDate: '2026-12-08', endDate: '2026-12-14', status: 'IN_PROGRESS', activePercentage: 60 }),
      makeTask({ taskId: 'l-fe', taskName: 'Frontend Development', taskType: 'LEAF_TASK', parentId: 'g-app', manualPercentage: 8.75, startDate: '2026-12-09', endDate: '2026-12-15', status: 'IN_PROGRESS', activePercentage: 40 }),
      makeTask({ taskId: 'l-be', taskName: 'Backend Development', taskType: 'LEAF_TASK', parentId: 'g-app', manualPercentage: 8.75, startDate: '2026-12-10', endDate: '2026-12-16', status: 'IN_PROGRESS', activePercentage: 20 }),
      makeTask({ taskId: 'l-int', taskName: 'Integration Testing', taskType: 'LEAF_TASK', parentId: 'g-test', manualPercentage: 10, startDate: '2026-12-11', endDate: '2026-12-17', status: 'IN_PROGRESS', activePercentage: 10 }),
      makeTask({ taskId: 'l-uat', taskName: 'UAT', taskType: 'LEAF_TASK', parentId: 'g-test', manualPercentage: 7.5, startDate: '2026-12-14', endDate: '2026-12-18', status: 'NOT_STARTED', activePercentage: 0 })
    ];

    // Make Change Work exactly 25% planned on Dec 11 => 20% * 25% = 5% planned, 10% * 20% = 2% actual
    // Dec 7..Dec 11 = 5 working days; Dec 7..Jan 1 = 20 working days (5/20 = 25%)!
    const chgIdx = tasks.findIndex((t) => t.taskId === 'l-chg');
    tasks[chgIdx] = { ...tasks[chgIdx], startDate: '2026-12-07', endDate: '2027-01-01', activePercentage: 10 };

    const result = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-11' });
    const [strat, tech, chg] = result.hierarchy!;
    const [infra, app, testing] = tech.children;

    expect(infra.plannedContribution).toBe(22.5);
    expect(infra.actualContribution).toBe(20);
    expect(app.plannedContribution).toBe(8.75);
    expect(app.actualContribution).toBe(5.25);
    expect(testing.plannedContribution).toBe(2);
    expect(testing.actualContribution).toBe(1);

    expect(tech.plannedContribution).toBe(33.25);
    expect(tech.actualContribution).toBe(26.25);
    expect(strat.plannedContribution).toBe(20);
    expect(strat.actualContribution).toBe(20);
    expect(chg.plannedContribution).toBe(5);
    expect(chg.actualContribution).toBe(2);

    expect(result.plannedProgress).toBe(58.25);
    expect(result.actualProgress).toBe(48.25);
    expect(result.progressVariance).toBe(-10);
    expect(result.scheduleIndicator).toBe('BEHIND_SCHEDULE');
  });

  it('handles zero-allocation parent and zero-allocation leaf without dividing by zero', () => {
    const project = makeMilestoneProject();
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'Main Phase', taskType: 'PHASE', manualPercentage: 100 }),
      makeTask({ taskId: 'p0', taskName: 'Zero Phase', taskType: 'PHASE', manualPercentage: 0 }),
      makeTask({
        taskId: 'l1',
        taskName: 'Main Leaf',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        manualPercentage: 100,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'COMPLETED',
        activePercentage: 100
      }),
      makeTask({
        taskId: 'l0',
        taskName: 'Zero Leaf',
        taskType: 'LEAF_TASK',
        parentId: 'p0',
        manualPercentage: 0,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 75
      })
    ];

    const res = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    const zeroPhase = res.hierarchy![1];
    const zeroLeaf = zeroPhase.children[0];

    // Zero-allocation leaf preserves its local progress while project contribution is 0
    expect(zeroLeaf.localPlannedProgress).toBe(60);
    expect(zeroLeaf.localActualProgress).toBe(75);
    expect(zeroLeaf.plannedContribution).toBe(0);
    expect(zeroLeaf.actualContribution).toBe(0);

    // Zero-allocation parent returns null for allocation-derived local progress (no division by zero)
    expect(zeroPhase.localPlannedProgress).toBeNull();
    expect(zeroPhase.localActualProgress).toBeNull();
    expect(zeroPhase.plannedContribution).toBe(0);
    expect(zeroPhase.actualContribution).toBe(0);
  });

  it('allows FLEXIBLE mode raw progress > 100% and marks results provisional', () => {
    const project = makeMilestoneProject({ percentageValidationMode: 'FLEXIBLE' });
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'P1', taskType: 'PHASE', manualPercentage: 80 }),
      makeTask({ taskId: 'p2', taskName: 'P2', taskType: 'PHASE', manualPercentage: 50 }),
      makeTask({
        taskId: 'l1',
        taskName: 'L1',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        manualPercentage: 80,
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        status: 'COMPLETED',
        activePercentage: 100
      }),
      makeTask({
        taskId: 'l2',
        taskName: 'L2',
        taskType: 'LEAF_TASK',
        parentId: 'p2',
        manualPercentage: 50,
        startDate: '2026-12-07',
        endDate: '2026-12-11',
        status: 'COMPLETED',
        activePercentage: 100
      })
    ];

    const res = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    expect(res.isProvisional).toBe(true);
    expect(res.plannedProgress).toBe(130);
    expect(res.actualProgress).toBe(130);
    expect(res.allocationSummary?.excessAllocation).toBe(30);
  });

  it('uses status fallback mapping and explicit 0% override in milestone actual contributions', () => {
    const project = makeMilestoneProject();
    const tasks: TaskDTO[] = [
      makeTask({ taskId: 'p1', taskName: 'P1', taskType: 'PHASE', manualPercentage: 100 }),
      makeTask({
        taskId: 'l-fallback',
        taskName: 'Fallback In Progress',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        manualPercentage: 60,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: null
      }),
      makeTask({
        taskId: 'l-explicit-zero',
        taskName: 'Explicit 0% Overrides Completed',
        taskType: 'LEAF_TASK',
        parentId: 'p1',
        manualPercentage: 40,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'COMPLETED',
        activePercentage: 0
      })
    ];

    const res = calculateProjectProgress(project, tasks, null, { asOfDate: '2026-12-14' });
    const [leafFb, leafZero] = res.hierarchy![0].children;

    expect(leafFb.localActualProgress).toBe(50);
    expect(leafFb.actualContribution).toBe(30); // 50% of 60%
    expect(leafFb.isEstimated).toBe(true);

    expect(leafZero.localActualProgress).toBe(0);
    expect(leafZero.actualContribution).toBe(0);
    expect(leafZero.isEstimated).toBe(false);
    expect(res.actualProgress).toBe(30);
  });
});
