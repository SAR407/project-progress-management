import { Request, Response } from 'express';
import {
  parseBooleanQuery,
  parseCreateProjectBody,
  parseUpdateProjectBody
} from '../middleware/validateRequest';
import { ProjectService } from '../services/projectService';

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  listProjects = async (req: Request, res: Response): Promise<void> => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const includeProgress = parseBooleanQuery(
      req.query.includeProgress,
      'includeProgress',
      false
    );
    const asOfDate =
      typeof req.query.asOfDate === 'string' && req.query.asOfDate.trim()
        ? req.query.asOfDate.trim()
        : undefined;

    if (includeProgress) {
      const overview = await this.projectService.getPortfolioOverview(search, asOfDate);
      res.status(200).json({
        success: true,
        data: overview.projects,
        summary: overview.summary,
        meta: { count: overview.projects.length }
      });
      return;
    }

    const projects = await this.projectService.listProjects(search);
    res.status(200).json({
      success: true,
      data: projects,
      meta: { count: projects.length }
    });
  };

  getProjectById = async (req: Request, res: Response): Promise<void> => {
    const project = await this.projectService.getProjectById(req.params.projectId);
    res.status(200).json({
      success: true,
      data: project
    });
  };

  createProject = async (req: Request, res: Response): Promise<void> => {
    const payload = parseCreateProjectBody(req.body);
    const created = await this.projectService.createProject(payload);
    res.status(201).json({
      success: true,
      data: created
    });
  };

  updateProject = async (req: Request, res: Response): Promise<void> => {
    const payload = parseUpdateProjectBody(req.body);
    const updated = await this.projectService.updateProject(
      req.params.projectId,
      payload
    );
    res.status(200).json({
      success: true,
      data: updated
    });
  };

  finalizeAllocation = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.projectService.finalizeAllocation(req.params.projectId);
    res.status(200).json({
      success: true,
      data: updated
    });
  };

  reopenAllocation = async (req: Request, res: Response): Promise<void> => {
    const updated = await this.projectService.reopenAllocation(req.params.projectId);
    res.status(200).json({
      success: true,
      data: updated
    });
  };

  deleteProject = async (req: Request, res: Response): Promise<void> => {
    await this.projectService.deleteProject(req.params.projectId);
    res.status(200).json({
      success: true,
      data: {
        projectId: req.params.projectId,
        deleted: true
      }
    });
  };
}
