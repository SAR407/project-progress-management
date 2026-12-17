import { Request, Response } from 'express';
import { parseBooleanQuery } from '../middleware/validateRequest';
import { ProgressService } from '../services/progressService';

export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  getProjectProgress = async (req: Request, res: Response): Promise<void> => {
    const asOfDate =
      typeof req.query.asOfDate === 'string' && req.query.asOfDate.trim()
        ? req.query.asOfDate.trim()
        : undefined;
    const includeHierarchy = parseBooleanQuery(
      req.query.includeHierarchy,
      'includeHierarchy',
      true
    );

    const progress = await this.progressService.getProjectProgress(
      req.params.projectId,
      { asOfDate, includeHierarchy }
    );

    res.status(200).json({
      success: true,
      data: progress
    });
  };

  getTaskProgress = async (req: Request, res: Response): Promise<void> => {
    const asOfDate =
      typeof req.query.asOfDate === 'string' && req.query.asOfDate.trim()
        ? req.query.asOfDate.trim()
        : undefined;

    const progress = await this.progressService.getTaskProgress(
      req.params.projectId,
      req.params.taskId,
      { asOfDate }
    );

    res.status(200).json({
      success: true,
      data: progress
    });
  };
}
