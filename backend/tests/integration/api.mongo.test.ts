import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectToDatabase, disconnectFromDatabase } from '../../src/config/database';
import { ProjectModel } from '../../src/models/Project.model';
import { ProjectCalendarModel } from '../../src/models/ProjectCalendar.model';
import { TaskModel } from '../../src/models/Task.model';
import { MongoCalendarRepository } from '../../src/repositories/mongo/MongoCalendarRepository';
import { MongoProjectRepository } from '../../src/repositories/mongo/MongoProjectRepository';
import { MongoTaskRepository } from '../../src/repositories/mongo/MongoTaskRepository';
import { seedIfEmpty } from '../../src/seed/seedRunner';

const TEST_MONGO_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/duration_progress_test';

describe('MongoDB Persistence & REST API Integration Tests', () => {
  const projectRepo = new MongoProjectRepository();
  const taskRepo = new MongoTaskRepository();
  const calendarRepo = new MongoCalendarRepository();

  const app = createApp({
    projectRepo,
    taskRepo,
    calendarRepo,
    usesDatabase: true
  });

  beforeAll(async () => {
    await connectToDatabase(TEST_MONGO_URI);
    await Promise.all([
      ProjectModel.syncIndexes(),
      TaskModel.syncIndexes(),
      ProjectCalendarModel.syncIndexes()
    ]);
  });

  beforeEach(async () => {
    await Promise.all([
      ProjectModel.deleteMany({}),
      TaskModel.deleteMany({}),
      ProjectCalendarModel.deleteMany({})
    ]);
    await seedIfEmpty(projectRepo, taskRepo, calendarRepo);
  });

  afterAll(async () => {
    await Promise.all([
      ProjectModel.deleteMany({}),
      TaskModel.deleteMany({}),
      ProjectCalendarModel.deleteMany({})
    ]);
    await disconnectFromDatabase();
  });

  it('verifies required MongoDB indexes are created on Project, Task, and ProjectCalendar', async () => {
    const projectIndexes = await ProjectModel.collection.indexes();
    const taskIndexes = await TaskModel.collection.indexes();
    const calendarIndexes = await ProjectCalendarModel.collection.indexes();

    expect(projectIndexes.some((idx) => idx.key.projectId === 1)).toBe(true);
    expect(taskIndexes.some((idx) => idx.key.projectId === 1 && idx.key.taskId === 1)).toBe(true);
    expect(taskIndexes.some((idx) => idx.key.projectId === 1 && idx.key.parentId === 1)).toBe(true);
    expect(taskIndexes.some((idx) => idx.key.projectId === 1 && idx.key.isDeleted === 1)).toBe(true);
    expect(calendarIndexes.some((idx) => idx.key.projectId === 1)).toBe(true);
  });

  it('seeds Website Development Project once and does not re-seed after soft-deletion', async () => {
    const initialProjects = await request(app).get('/api/projects');
    expect(initialProjects.status).toBe(200);
    expect(initialProjects.body.data).toHaveLength(1);
    expect(initialProjects.body.data[0].projectName).toBe('Website Development Project');

    // Soft-delete the sample project
    const delRes = await request(app).delete('/api/projects/proj-website-dev');
    expect(delRes.status).toBe(200);

    // Calling seedIfEmpty again must NOT resurrect a soft-deleted project
    const reseeded = await seedIfEmpty(projectRepo, taskRepo, calendarRepo);
    expect(reseeded).toBe(false);

    const activeAfterDelete = await request(app).get('/api/projects');
    expect(activeAfterDelete.body.data).toHaveLength(0);

    // Verify record still exists in MongoDB with isDeleted: true
    const rawDoc = await ProjectModel.findOne({ projectId: 'proj-website-dev' }).lean();
    expect(rawDoc?.isDeleted).toBe(true);
  });

  it('persists projects, task hierarchies, leaf progress updates, and calendar configuration in MongoDB', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.database.connected).toBe(true);
    expect(mongoose.connection.readyState).toBe(1);

    const projRes = await request(app).post('/api/projects').send({
      projectName: 'Construction Complex Alpha',
      description: 'Commercial site build',
      timezone: 'America/Chicago',
      startDate: '2026-12-01',
      endDate: '2027-03-31'
    });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.data.projectId;

    const phaseRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Site Preparation',
      taskType: 'PHASE',
      parentId: null
    });
    const phaseId = phaseRes.body.data.taskId;

    const groupRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Foundation Works',
      taskType: 'TASK_GROUP',
      parentId: phaseId
    });
    const groupId = groupRes.body.data.taskId;

    const leafRes = await request(app).post(`/api/projects/${projectId}/tasks`).send({
      taskName: 'Excavation & Grading',
      taskType: 'LEAF_TASK',
      parentId: groupId,
      startDate: '2026-12-07',
      endDate: '2026-12-18',
      status: 'IN_PROGRESS',
      activePercentage: 75
    });
    const leafId = leafRes.body.data.taskId;

    await request(app)
      .put(`/api/projects/${projectId}/calendar`)
      .send({
        workingDaysOfWeek: [1, 2, 3, 4, 5, 6],
        holidays: [{ date: '2026-12-12', name: 'Site Safety Inspection' }],
        timezone: 'America/Chicago'
      });

    const patchRes = await request(app)
      .patch(`/api/projects/${projectId}/tasks/${leafId}/progress?asOfDate=2026-12-14`)
      .send({ activePercentage: 85, status: 'IN_PROGRESS' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.projectProgress.actualProgress).toBe(85);

    const progressRes = await request(app).get(
      `/api/projects/${projectId}/progress?asOfDate=2026-12-14`
    );
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.calendarSummary.workingDaysOfWeek).toEqual([1, 2, 3, 4, 5, 6]);
    expect(progressRes.body.data.calendarSummary.holidaysCount).toBe(1);
    expect(progressRes.body.data.hierarchy[0].children[0].children[0].actualProgress).toBe(85);
  });
});
