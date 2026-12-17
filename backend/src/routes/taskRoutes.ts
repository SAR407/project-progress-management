import { Router } from 'express';
import { ProgressController } from '../controllers/progressController';
import { TaskController } from '../controllers/taskController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createTaskRouter(
  taskController: TaskController,
  progressController: ProgressController
): Router {
  const router = Router({ mergeParams: true });

  router.get('/', asyncHandler(taskController.listTasks));
  router.post('/', asyncHandler(taskController.createTask));
  router.put('/:taskId', asyncHandler(taskController.updateTask));
  router.delete('/:taskId', asyncHandler(taskController.deleteTask));
  router.get('/:taskId/progress', asyncHandler(progressController.getTaskProgress));
  router.patch('/:taskId/progress', asyncHandler(taskController.updateLeafProgress));

  return router;
}
