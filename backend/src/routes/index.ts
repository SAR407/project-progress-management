import { Router } from 'express';
import { CalendarController } from '../controllers/calendarController';
import { HealthController } from '../controllers/healthController';
import { ProgressController } from '../controllers/progressController';
import { ProjectController } from '../controllers/projectController';
import { TaskController } from '../controllers/taskController';
import { createCalendarRouter } from './calendarRoutes';
import { createHealthRouter } from './healthRoutes';
import { createProjectRouter } from './projectRoutes';
import { createTaskRouter } from './taskRoutes';

export interface ApiControllers {
  healthController: HealthController;
  projectController: ProjectController;
  taskController: TaskController;
  progressController: ProgressController;
  calendarController: CalendarController;
}

export function createApiRouter(controllers: ApiControllers): Router {
  const apiRouter = Router();

  apiRouter.use('/health', createHealthRouter(controllers.healthController));
  apiRouter.use(
    '/projects',
    createProjectRouter(controllers.projectController, controllers.progressController)
  );
  apiRouter.use(
    '/projects/:projectId/tasks',
    createTaskRouter(controllers.taskController, controllers.progressController)
  );
  apiRouter.use(
    '/projects/:projectId/calendar',
    createCalendarRouter(controllers.calendarController)
  );

  return apiRouter;
}
