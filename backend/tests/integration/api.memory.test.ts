import request from 'supertest';
import { createApp } from '../../src/app';
import { InMemoryCalendarRepository } from '../../src/repositories/memory/InMemoryCalendarRepository';
import { InMemoryProjectRepository } from '../../src/repositories/memory/InMemoryProjectRepository';
import { InMemoryTaskRepository } from '../../src/repositories/memory/InMemoryTaskRepository';
import { seedIfEmpty } from '../../src/seed/seedRunner';

describe('REST API Integration Tests (In-Memory Repository)', () => {
  const projectRepo = new InMemoryProjectRepository();
  const taskRepo = new InMemoryTaskRepository();
  const calendarRepo = new InMemoryCalendarRepository();

  const app = createApp({
    projectRepo,
    taskRepo,
    calendarRepo,
    usesDatabase: false
  });

  beforeEach(async () => {
    projectRepo.clear();
    taskRepo.clear();
    calendarRepo.clear();
    await seedIfEmpty(projectRepo, taskRepo, calendarRepo);
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
  });

  it('GET /api/projects returns seeded Website Development Project and supports search & portfolio progress', async () => {
    const listRes = await request(app).get('/api/projects');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].projectName).toBe('Website Development Project');

    const overviewRes = await request(app).get(
      '/api/projects?includeProgress=true&asOfDate=2026-12-16'
    );
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.summary.totalProjects).toBe(1);
    expect(overviewRes.body.summary.activeProjects).toBe(1);
    expect(overviewRes.body.data[0].progress.totalTaskCount).toBe(21);
    expect(overviewRes.body.data[0].progress.leafTaskCount).toBe(12);

    const searchRes = await request(app).get('/api/projects?search=Nonexistent');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(0);
  });

  it('supports full project CRUD and soft deletion', async () => {
    const createRes = await request(app).post('/api/projects').send({
      projectName: 'Cloud Migration',
      description: 'Infrastructure modernization',
      timezone: 'America/New_York'
    });
    expect(createRes.status).toBe(201);
    const projectId = createRes.body.data.projectId;
    expect(projectId).toBeTruthy();
    expect(createRes.body.data.calculationMethod).toBe('DURATION_BASED');

    const getRes = await request(app).get(`/api/projects/${projectId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.projectName).toBe('Cloud Migration');

    const updateRes = await request(app).put(`/api/projects/${projectId}`).send({
      projectName: 'Cloud Infrastructure Migration',
      timezone: 'Europe/London'
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.projectName).toBe('Cloud Infrastructure Migration');
    expect(updateRes.body.data.timezone).toBe('Europe/London');

    // Calendar timezone should also reflect project update
    const calRes = await request(app).get(`/api/projects/${projectId}/calendar`);
    expect(calRes.status).toBe(200);
    expect(calRes.body.data.timezone).toBe('Europe/London');

    const delRes = await request(app).delete(`/api/projects/${projectId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const missingRes = await request(app).get(`/api/projects/${projectId}`);
    expect(missingRes.status).toBe(404);
  });

  it('rejects invalid project payloads with 400', async () => {
    const emptyName = await request(app).post('/api/projects').send({ projectName: '   ' });
    expect(emptyName.status).toBe(400);

    const badTz = await request(app).post('/api/projects').send({
      projectName: 'Bad TZ',
      timezone: 'Mars/Phobos'
    });
    expect(badTz.status).toBe(400);

    const manualProjDates = await request(app).post('/api/projects').send({
      projectName: 'Manual Dates Rejected',
      startDate: '2026-12-10',
      endDate: '2026-12-20'
    });
    expect(manualProjDates.status).toBe(400);
  });

  it('creates hierarchy tasks, validates parent rules, updates leaf progress, and recalculates parent/project progress', async () => {
    const projectRes = await request(app).post('/api/projects').send({
      projectName: 'Mobile App Build',
      timezone: 'UTC'
    });
    const projectId = projectRes.body.data.projectId;

    const phaseRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Delivery Phase',
      taskType: 'PHASE',
      parentId: null
    });
    expect(phaseRes.status).toBe(201);
    const phaseId = phaseRes.body.data.taskId;

    const groupRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Core Features',
      taskType: 'TASK_GROUP',
      parentId: phaseId
    });
    expect(groupRes.status).toBe(201);
    const groupId = groupRes.body.data.taskId;

    const leaf1Res = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'API Integration',
      taskType: 'LEAF_TASK',
      parentId: groupId,
      startDate: '2026-12-07',
      endDate: '2026-12-18', // 10 working days; on Dec 14 => 60%
      status: 'IN_PROGRESS',
      activePercentage: 50
    });
    expect(leaf1Res.status).toBe(201);
    const leaf1Id = leaf1Res.body.data.taskId;

    const leaf2Res = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'QA Verification',
      taskType: 'LEAF_TASK',
      parentId: groupId,
      startDate: '2026-12-07',
      endDate: '2026-12-11', // 100% by Dec 14
      status: 'COMPLETED',
      activePercentage: 100
    });
    expect(leaf2Res.status).toBe(201);

    // Reject manual progress update on parent task
    const parentPatch = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${groupId}/progress`)
      .send({ activePercentage: 90 });
    expect(parentPatch.status).toBe(400);

    // Reject invalid activePercentage on leaf task
    const invalidLeafPatch = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${leaf1Id}/progress`)
      .send({ activePercentage: 150 });
    expect(invalidLeafPatch.status).toBe(400);

    // Reject adding child under leaf task
    const childUnderLeaf = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Illegal Subtask',
      taskType: 'LEAF_TASK',
      parentId: leaf1Id
    });
    expect(childUnderLeaf.status).toBe(400);

    // Verify project progress as of Dec 14
    const progressBefore = await request(app).get(
      `/api/projects/${projectId}/progress?asOfDate=2026-12-14`
    );
    expect(progressBefore.status).toBe(200);
    expect(progressBefore.body.data.plannedProgress).toBe(80); // mean(60, 100)
    expect(progressBefore.body.data.actualProgress).toBe(75); // mean(50, 100)
    expect(progressBefore.body.data.progressVariance).toBe(-5);
    expect(progressBefore.body.data.scheduleIndicator).toBe('BEHIND_SCHEDULE');

    // Update leaf 1 progress to 90% and inspect recalculation
    const patchRes = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${leaf1Id}/progress?asOfDate=2026-12-14`)
      .send({ activePercentage: 90, status: 'IN_PROGRESS' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.task.activePercentage).toBe(90);
    expect(patchRes.body.data.projectProgress.actualProgress).toBe(95); // mean(90, 100)
    expect(patchRes.body.data.projectProgress.scheduleIndicator).toBe('AHEAD_OF_SCHEDULE');

    // Verify subtree progress endpoint
    const subtreeRes = await request(app).get(
      `/api/projects/${projectId}/tasks/${groupId}/progress?asOfDate=2026-12-14`
    );
    expect(subtreeRes.status).toBe(200);
    expect(subtreeRes.body.data.task.taskId).toBe(groupId);
    expect(subtreeRes.body.data.task.actualProgress).toBe(95);
  });

  it('updates project calendar holidays and working days and recalculates planned progress', async () => {
    const projectRes = await request(app).post('/api/projects').send({
      projectName: 'Calendar Effect Project',
      timezone: 'UTC'
    });
    const projectId = projectRes.body.data.projectId;

    const phaseRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Phase 1',
      taskType: 'PHASE',
      parentId: null
    });
    await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Work Item',
      taskType: 'LEAF_TASK',
      parentId: phaseRes.body.data.taskId,
      startDate: '2026-12-07',
      endDate: '2026-12-18', // 10 Mon-Fri working days initially
      status: 'IN_PROGRESS',
      activePercentage: 50
    });

    // Add 2 holidays inside Dec 7 - Dec 18 (Dec 9 & Dec 16) => total working days becomes 8
    // By Dec 14: Dec 7, 8, (9 holiday), 10, 11, 14 = 5/8 = 62.5%
    const calUpdate = await request(app)
      .put(`/api/projects/${projectId}/calendar`)
      .send({
        workingDaysOfWeek: [1, 2, 3, 4, 5],
        holidays: [
          { date: '2026-12-09', name: 'Midweek Break' },
          { date: '2026-12-16', name: 'Company Holiday' }
        ],
        timezone: 'UTC'
      });
    expect(calUpdate.status).toBe(200);
    expect(calUpdate.body.data.holidays).toEqual(['2026-12-09', '2026-12-16']);

    const progressRes = await request(app).get(
      `/api/projects/${projectId}/progress?asOfDate=2026-12-14`
    );
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.plannedProgress).toBe(62.5);
    expect(progressRes.body.data.calendarSummary.holidaysCount).toBe(2);
  });

  it('cascades soft-deletion to child tasks and omits hierarchy when includeHierarchy=false', async () => {
    const progressNoHierarchy = await request(app).get(
      '/api/projects/proj-website-dev/progress?includeHierarchy=false'
    );
    expect(progressNoHierarchy.status).toBe(200);
    expect(progressNoHierarchy.body.data.hierarchy).toBeUndefined();

    const delPhase = await request(app).delete(
      '/api/projects/proj-website-dev/tasks/task-phase-testing'
    );
    expect(delPhase.status).toBe(200);
    expect(delPhase.body.data.deletedCount).toBe(7); // 1 phase + 2 groups + 4 leaves

    const remainingTasks = await request(app).get('/api/projects/proj-website-dev/tasks');
    expect(remainingTasks.body.data).toHaveLength(14); // 21 - 7
  });
});
