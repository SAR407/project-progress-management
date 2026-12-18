import request from 'supertest';
import { createApp } from '../../src/app';
import { InMemoryCalendarRepository } from '../../src/repositories/memory/InMemoryCalendarRepository';
import { InMemoryProjectRepository } from '../../src/repositories/memory/InMemoryProjectRepository';
import { InMemoryTaskRepository } from '../../src/repositories/memory/InMemoryTaskRepository';

describe('Milestone-Based Progress Calculation REST API Integration Tests', () => {
  const projectRepo = new InMemoryProjectRepository();
  const taskRepo = new InMemoryTaskRepository();
  const calendarRepo = new InMemoryCalendarRepository();

  const app = createApp({
    projectRepo,
    taskRepo,
    calendarRepo,
    usesDatabase: false
  });

  beforeEach(() => {
    projectRepo.clear();
    taskRepo.clear();
    calendarRepo.clear();
  });

  it('rejects invalid calculationMethod/validationMode, immutable calculationMethod change, and manual parent/project dates', async () => {
    const badMethod = await request(app).post('/api/projects').send({
      projectName: 'Invalid Method',
      calculationMethod: 'EARNED_VALUE'
    });
    expect(badMethod.status).toBe(400);

    const badMode = await request(app).post('/api/projects').send({
      projectName: 'Invalid Mode',
      calculationMethod: 'MILESTONE_BASED',
      percentageValidationMode: 'AUTO_MAGIC'
    });
    expect(badMode.status).toBe(400);

    const createRes = await request(app).post('/api/projects').send({
      projectName: 'Milestone Program',
      calculationMethod: 'MILESTONE_BASED',
      percentageValidationMode: 'STRICT'
    });
    expect(createRes.status).toBe(201);
    const projectId = createRes.body.data.projectId;
    expect(createRes.body.data.calculationMethod).toBe('MILESTONE_BASED');
    expect(createRes.body.data.percentageValidationMode).toBe('STRICT');

    // Calculation method is immutable after creation
    const changeMethod = await request(app)
      .put(`/api/projects/${projectId}`)
      .send({ calculationMethod: 'DURATION_BASED' });
    expect(changeMethod.status).toBe(409);

    // Reject manual project dates
    const manualProjDates = await request(app)
      .put(`/api/projects/${projectId}`)
      .send({ startDate: '2026-12-01' });
    expect(manualProjDates.status).toBe(400);

    // Reject manual dates on PHASE
    const manualPhaseDates = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .send({
        taskName: 'Phase 1',
        taskType: 'PHASE',
        parentId: null,
        startDate: '2026-12-01',
        endDate: '2026-12-10'
      });
    expect(manualPhaseDates.status).toBe(400);
  });

  it('implements dynamic recalculation, STRICT rejection, finalization lock, and reopen workflow', async () => {
    const createRes = await request(app).post('/api/projects').send({
      projectName: 'Strict Milestone Build',
      calculationMethod: 'MILESTONE_BASED',
      percentageValidationMode: 'STRICT'
    });
    const projectId = createRes.body.data.projectId;

    // Phase 1 = 60%, Phase 2 = 40%
    const p1 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'Phase 1',
        taskType: 'PHASE',
        parentId: null,
        manualPercentage: 60
      })
    ).body.data.taskId;

    const p2 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'Phase 2',
        taskType: 'PHASE',
        parentId: null,
        manualPercentage: 40
      })
    ).body.data.taskId;

    // Reject over-allocation at root (already 100%, adding 10% -> 110%)
    const overPhase = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Over Phase',
      taskType: 'PHASE',
      parentId: null,
      manualPercentage: 10
    });
    expect(overPhase.status).toBe(400);

    // Under Phase 1 (60%): C1 = Manual 25%, C2 = Auto, C3 = Auto => 25, 17.5, 17.5
    const c1 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'C1 Manual',
        taskType: 'LEAF_TASK',
        parentId: p1,
        manualPercentage: 25,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 100
      })
    ).body.data.taskId;

    const c2 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'C2 Auto',
        taskType: 'LEAF_TASK',
        parentId: p1,
        manualPercentage: null,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'IN_PROGRESS',
        activePercentage: 0
      })
    ).body.data.taskId;

    const c3 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'C3 Auto',
        taskType: 'LEAF_TASK',
        parentId: p1,
        manualPercentage: null,
        startDate: '2026-12-07',
        endDate: '2026-12-18',
        status: 'NOT_STARTED',
        activePercentage: 0
      })
    ).body.data.taskId;

    // Cannot finalize while Phase 2 is an empty parent with 40% allocation
    const blockedFinalize = await request(app).post(
      `/api/projects/${projectId}/allocation/finalize`
    );
    expect(blockedFinalize.status).toBe(400);

    // Add leaf under Phase 2 (auto = 40%)
    await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'P2 Leaf',
      taskType: 'LEAF_TASK',
      parentId: p2,
      manualPercentage: null,
      startDate: '2026-12-07',
      endDate: '2026-12-18',
      status: 'COMPLETED',
      activePercentage: 100
    });

    // Add 4th auto child under Phase 1 -> C2, C3, C4 become 11.67% each (35 / 3)
    const c4 = (
      await request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'C4 Auto',
        taskType: 'LEAF_TASK',
        parentId: p1,
        manualPercentage: null,
        startDate: '2026-12-09',
        endDate: '2026-12-22',
        status: 'NOT_STARTED',
        activePercentage: 0
      })
    ).body.data.taskId;

    let prog = (
      await request(app).get(`/api/projects/${projectId}/progress?asOfDate=2026-12-14`)
    ).body.data;
    expect(prog.hierarchy[0].children[1].effectivePercentage).toBeCloseTo(11.67, 1);
    expect(prog.startDate).toBe('2026-12-07');
    expect(prog.endDate).toBe('2026-12-22');

    // Delete C4 -> C2 and C3 redistribute back to 17.5% and endDate rolls back to 2026-12-18
    await request(app).delete(`/api/projects/${projectId}/tasks/${c4}`);
    prog = (
      await request(app).get(`/api/projects/${projectId}/progress?asOfDate=2026-12-14`)
    ).body.data;
    expect(prog.hierarchy[0].children[1].effectivePercentage).toBe(17.5);
    expect(prog.hierarchy[0].children[2].effectivePercentage).toBe(17.5);
    expect(prog.endDate).toBe('2026-12-18');

    // Edit C1 manual percentage 25 -> 30 => C2 & C3 become 15% each
    await request(app)
      .put(`/api/projects/${projectId}/tasks/${c1}`)
      .send({ manualPercentage: 30 });
    prog = (
      await request(app).get(`/api/projects/${projectId}/progress?asOfDate=2026-12-14`)
    ).body.data;
    expect(prog.hierarchy[0].children[0].effectivePercentage).toBe(30);
    expect(prog.hierarchy[0].children[1].effectivePercentage).toBe(15);
    expect(prog.hierarchy[0].children[2].effectivePercentage).toBe(15);

    // Finalize allocation
    const finRes = await request(app).post(`/api/projects/${projectId}/allocation/finalize`);
    expect(finRes.status).toBe(200);
    expect(finRes.body.data.isAllocationFinalized).toBe(true);

    // Structural / manual allocation edits blocked while finalized
    const blockedEdit = await request(app)
      .put(`/api/projects/${projectId}/tasks/${c1}`)
      .send({ manualPercentage: 20 });
    expect(blockedEdit.status).toBe(409);

    const blockedAdd = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Blocked Task',
      taskType: 'LEAF_TASK',
      parentId: p1,
      startDate: '2026-12-07',
      endDate: '2026-12-18'
    });
    expect(blockedAdd.status).toBe(409);

    // Leaf actual progress update still works while finalized
    const leafPatch = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${c2}/progress`)
      .send({ activePercentage: 100, status: 'COMPLETED' });
    expect(leafPatch.status).toBe(200);

    // Reopen allocation
    const reopenRes = await request(app).post(`/api/projects/${projectId}/allocation/reopen`);
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.isAllocationFinalized).toBe(false);

    // Convert C1 from manual to automatic
    const toAuto = await request(app)
      .put(`/api/projects/${projectId}/tasks/${c1}`)
      .send({ manualPercentage: null });
    expect(toAuto.status).toBe(200);
    prog = (
      await request(app).get(`/api/projects/${projectId}/progress?asOfDate=2026-12-14`)
    ).body.data;
    expect(prog.hierarchy[0].children.map((c: { effectivePercentage: number }) => c.effectivePercentage)).toEqual([20, 20, 20]);
    expect(c3).toBeTruthy();
  });

  it('prevents concurrent allocation requests from bypassing STRICT mode over-allocation', async () => {
    const projectId = (
      await request(app).post('/api/projects').send({
        projectName: 'Concurrency Lock Test',
        calculationMethod: 'MILESTONE_BASED',
        percentageValidationMode: 'STRICT'
      })
    ).body.data.projectId;

    const results = await Promise.all([
      request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'Phase A',
        taskType: 'PHASE',
        parentId: null,
        manualPercentage: 60
      }),
      request(app).post(`/api/projects/${projectId}/tasks`).send({
        taskName: 'Phase B',
        taskType: 'PHASE',
        parentId: null,
        manualPercentage: 60
      })
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 400]);
  });

  it('supports SAP S/4HANA Cloud Activate end-to-end API flow and verifies 36% project actual progress', async () => {
    const projRes = await request(app).post('/api/projects').send({
      projectName: 'SAP S/4HANA Cloud Implementation',
      calculationMethod: 'MILESTONE_BASED',
      percentageValidationMode: 'STRICT'
    });
    const projectId = projRes.body.data.projectId;

    const createNode = async (payload: Record<string, unknown>): Promise<string> => {
      const res = await request(app).post(`/api/projects/${projectId}/tasks`).send(payload);
      expect(res.status).toBe(201);
      return res.body.data.taskId;
    };

    const disc = await createNode({ taskName: 'Discover', taskType: 'PHASE', parentId: null, manualPercentage: 10 });
    const prep = await createNode({ taskName: 'Prepare', taskType: 'PHASE', parentId: null, manualPercentage: 15 });
    const expl = await createNode({ taskName: 'Explore', taskType: 'PHASE', parentId: null, manualPercentage: 35 });
    const real = await createNode({ taskName: 'Realize', taskType: 'PHASE', parentId: null, manualPercentage: 25 });
    const depl = await createNode({ taskName: 'Deploy', taskType: 'PHASE', parentId: null, manualPercentage: 15 });

    await createNode({ taskName: 'Business Process Discovery', taskType: 'LEAF_TASK', parentId: disc, manualPercentage: 5, startDate: '2026-11-02', endDate: '2026-11-06', status: 'COMPLETED', activePercentage: 100 });
    await createNode({ taskName: 'System Landscape Design', taskType: 'LEAF_TASK', parentId: disc, manualPercentage: 5, startDate: '2026-11-09', endDate: '2026-11-13', status: 'COMPLETED', activePercentage: 100 });

    await createNode({ taskName: 'System Provisioning', taskType: 'LEAF_TASK', parentId: prep, manualPercentage: 8, startDate: '2026-11-16', endDate: '2026-11-27', status: 'IN_PROGRESS', activePercentage: 80 });
    await createNode({ taskName: 'Master Data Preparation', taskType: 'LEAF_TASK', parentId: prep, manualPercentage: 7, startDate: '2026-11-16', endDate: '2026-11-27', status: 'IN_PROGRESS', activePercentage: 80 });

    await createNode({ taskName: 'Finance Configuration', taskType: 'LEAF_TASK', parentId: expl, manualPercentage: 15, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 });
    await createNode({ taskName: 'Sales & Distribution Setup', taskType: 'LEAF_TASK', parentId: expl, manualPercentage: 12, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 });
    await createNode({ taskName: 'Material Management', taskType: 'LEAF_TASK', parentId: expl, manualPercentage: 8, startDate: '2026-12-01', endDate: '2026-12-18', status: 'IN_PROGRESS', activePercentage: 40 });

    await createNode({ taskName: 'User Acceptance Testing', taskType: 'LEAF_TASK', parentId: real, manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 });
    await createNode({ taskName: 'Data Migration', taskType: 'LEAF_TASK', parentId: real, manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 });
    await createNode({ taskName: 'Go-Live Preparation', taskType: 'LEAF_TASK', parentId: real, manualPercentage: null, startDate: '2027-01-04', endDate: '2027-01-15', status: 'NOT_STARTED', activePercentage: 0 });

    await createNode({ taskName: 'Go-Live Execution', taskType: 'LEAF_TASK', parentId: depl, manualPercentage: 7.5, startDate: '2027-01-18', endDate: '2027-01-22', status: 'NOT_STARTED', activePercentage: 0 });
    await createNode({ taskName: 'Hypercare Support', taskType: 'LEAF_TASK', parentId: depl, manualPercentage: 7.5, startDate: '2027-01-25', endDate: '2027-01-29', status: 'NOT_STARTED', activePercentage: 0 });

    const progressRes = await request(app).get(
      `/api/projects/${projectId}/progress?asOfDate=2026-12-10`
    );
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.actualProgress).toBe(36);
    expect(progressRes.body.data.allocationSummary.isValid).toBe(true);

    // Check task subtree progress endpoint returns milestone fields cleanly
    const subtreeRes = await request(app).get(
      `/api/projects/${projectId}/tasks/${expl}/progress?asOfDate=2026-12-10`
    );
    expect(subtreeRes.status).toBe(200);
    expect(subtreeRes.body.data.task.effectivePercentage).toBe(35);
    expect(subtreeRes.body.data.task.actualContribution).toBe(14);
    expect(subtreeRes.body.data.task.localActualProgress).toBe(40);
  });

  it('supports NORMALIZATION and FLEXIBLE modes via REST API and portfolio exclusion of provisional projects', async () => {
    // 1. Normalization project: 70, 40, 30 -> 50, 28.57, 21.43
    const normProjId = (
      await request(app).post('/api/projects').send({
        projectName: 'Normalized Initiative',
        calculationMethod: 'MILESTONE_BASED',
        percentageValidationMode: 'NORMALIZATION'
      })
    ).body.data.projectId;

    const p1 = (await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'P1', taskType: 'PHASE', parentId: null, manualPercentage: 70 })).body.data.taskId;
    const p2 = (await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'P2', taskType: 'PHASE', parentId: null, manualPercentage: 40 })).body.data.taskId;
    const p3 = (await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'P3', taskType: 'PHASE', parentId: null, manualPercentage: 30 })).body.data.taskId;
    await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'L1', taskType: 'LEAF_TASK', parentId: p1, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 });
    await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'L2', taskType: 'LEAF_TASK', parentId: p2, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 });
    await request(app).post(`/api/projects/${normProjId}/tasks`).send({ taskName: 'L3', taskType: 'LEAF_TASK', parentId: p3, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 });

    const normProg = (await request(app).get(`/api/projects/${normProjId}/progress?asOfDate=2026-12-14`)).body.data;
    expect(normProg.actualProgress).toBe(100);
    expect(normProg.hierarchy[0].manualPercentage).toBe(70);
    expect(normProg.hierarchy[0].effectivePercentage).toBe(50);

    // 2. Flexible project with 120% over-allocation -> provisional and excluded from overall portfolio average
    const flexProjId = (
      await request(app).post('/api/projects').send({
        projectName: 'Flexible Draft',
        calculationMethod: 'MILESTONE_BASED',
        percentageValidationMode: 'FLEXIBLE'
      })
    ).body.data.projectId;
    const fp1 = (await request(app).post(`/api/projects/${flexProjId}/tasks`).send({ taskName: 'FP1', taskType: 'PHASE', parentId: null, manualPercentage: 120 })).body.data.taskId;
    await request(app).post(`/api/projects/${flexProjId}/tasks`).send({ taskName: 'FL1', taskType: 'LEAF_TASK', parentId: fp1, startDate: '2026-12-07', endDate: '2026-12-11', status: 'COMPLETED', activePercentage: 100 });

    const overview = (await request(app).get('/api/projects?includeProgress=true&asOfDate=2026-12-14')).body;
    expect(overview.summary.milestoneProjectsCount).toBe(2);
    expect(overview.summary.provisionalMilestoneProjectsCount).toBe(1);
    // Overall portfolio average only includes the valid non-provisional normalized project (100%)
    expect(overview.summary.overallActualProgress).toBe(100);
  });
});
