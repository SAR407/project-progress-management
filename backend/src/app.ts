import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { CalendarController } from './controllers/calendarController';
import { HealthController } from './controllers/healthController';
import { ProgressController } from './controllers/progressController';
import { ProjectController } from './controllers/projectController';
import { TaskController } from './controllers/taskController';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  ICalendarRepository,
  IProjectRepository,
  ITaskRepository
} from './repositories/interfaces';
import { MongoCalendarRepository } from './repositories/mongo/MongoCalendarRepository';
import { MongoProjectRepository } from './repositories/mongo/MongoProjectRepository';
import { MongoTaskRepository } from './repositories/mongo/MongoTaskRepository';
import { createApiRouter } from './routes';
import { CalendarService } from './services/calendarService';
import { ProgressService } from './services/progressService';
import { ProjectService } from './services/projectService';
import { TaskService } from './services/taskService';

export interface AppDependencies {
  projectRepo: IProjectRepository;
  taskRepo: ITaskRepository;
  calendarRepo: ICalendarRepository;
  usesDatabase?: boolean;
}

export function createApp(deps?: AppDependencies): Express {
  const projectRepo = deps?.projectRepo ?? new MongoProjectRepository();
  const taskRepo = deps?.taskRepo ?? new MongoTaskRepository();
  const calendarRepo = deps?.calendarRepo ?? new MongoCalendarRepository();
  const usesDatabase = deps?.usesDatabase ?? true;

  const projectService = new ProjectService(projectRepo, taskRepo, calendarRepo);
  const taskService = new TaskService(projectRepo, taskRepo);
  const calendarService = new CalendarService(projectRepo, calendarRepo);
  const progressService = new ProgressService(projectRepo, taskRepo, calendarRepo);

  const healthController = new HealthController(usesDatabase);
  const projectController = new ProjectController(projectService);
  const taskController = new TaskController(taskService, progressService);
  const progressController = new ProgressController(progressService);
  const calendarController = new CalendarController(calendarService);

  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((origin) => origin.trim()),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/api',
    createApiRouter({
      healthController,
      projectController,
      taskController,
      progressController,
      calendarController
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
