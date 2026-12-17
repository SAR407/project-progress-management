import { Request, Response } from 'express';
import {
  parseCreateTaskBody,
  parseUpdateLeafProgressBody,
  parseUpdateTaskBody
} from '../middleware/validateRequest';
import { ProgressService } from '../services/progressService';
import { TaskService } from '../services/taskService';
import { findEvaluatedNodeById } from '../utils/hierarchyAggregation';

export class TaskController {
  constructor(
    private readonly taskService: TaskService,
    private readonly progressService: ProgressService
  ) {}

  listTasks = async (req: Request, res: Response): Promise<void> => {
    const tasks = await this.taskService.listTasks(req.params.projectId);
    res.status(200).json({
      success: true,
      data: tasks,
      meta: { count: tasks.length }
    });
  };

  createTask = async (req: Request, res: Response): Promise<void> => {
    const payload = parseCreateTaskBody(req.body);
    const created = await this.taskService.createTask(req.params.projectId, payload);
    res.status(201).json({
      success: true,
      data: created
    });
  };

  updateTask = async (req: Request, res: Response): Promise<void> => {
    const payload = parseUpdateTaskBody(req.body);
    const updated = await this.taskService.updateTask(
      req.params.projectId,
      req.params.taskId,
      payload
    );
    res.status(200).json({
      success: true,
      data: updated
    });
  };

  updateLeafProgress = async (req: Request, res: Response): Promise<void> => {
    const payload = parseUpdateLeafProgressBody(req.body);
    const updatedTask = await this.taskService.updateLeafProgress(
      req.params.projectId,
      req.params.taskId,
      payload
    );

    const asOfDate =
      typeof req.query.asOfDate === 'string' && req.query.asOfDate.trim()
        ? req.query.asOfDate.trim()
        : undefined;

    const projectProgress = await this.progressService.getProjectProgress(
      req.params.projectId,
      { asOfDate, includeHierarchy: true }
    );
    const taskNode = projectProgress.hierarchy
      ? findEvaluatedNodeById(projectProgress.hierarchy, req.params.taskId)
      : null;

    res.status(200).json({
      success: true,
      data: {
        task: updatedTask,
        taskProgress: taskNode,
        projectProgress: {
          plannedProgress: projectProgress.plannedProgress,
          actualProgress: projectProgress.actualProgress,
          progressVariance: projectProgress.progressVariance,
          scheduleIndicator: projectProgress.scheduleIndicator,
          isProvisional: projectProgress.isProvisional
        }
      }
    });
  };

  deleteTask = async (req: Request, res: Response): Promise<void> => {
    const result = await this.taskService.deleteTask(
      req.params.projectId,
      req.params.taskId
    );
    res.status(200).json({
      success: true,
      data: {
        taskId: req.params.taskId,
        deletedCount: result.deletedCount
      }
    });
  };
}
