import { Router } from 'express';
import { ProgressController } from '../controllers/progressController';
import { ProjectController } from '../controllers/projectController';
import { asyncHandler } from '../middleware/asyncHandler';

export function createProjectRouter(
  projectController: ProjectController,
  progressController: ProgressController
): Router {
  const router = Router();

  router.get('/', asyncHandler(projectController.listProjects));
  router.post('/', asyncHandler(projectController.createProject));
  router.get('/:projectId', asyncHandler(projectController.getProjectById));
  router.put('/:projectId', asyncHandler(projectController.updateProject));
  router.delete('/:projectId', asyncHandler(projectController.deleteProject));
  router.get('/:projectId/progress', asyncHandler(progressController.getProjectProgress));
  router.post(
    '/:projectId/allocation/finalize',
    asyncHandler(projectController.finalizeAllocation)
  );
  router.post(
    '/:projectId/allocation/reopen',
    asyncHandler(projectController.reopenAllocation)
  );

  return router;
}
