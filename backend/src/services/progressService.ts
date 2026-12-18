import {
  ICalendarRepository,
  IProjectRepository,
  ITaskRepository
} from '../repositories/interfaces';
import {
  ProjectProgressResponse,
  TaskSubtreeProgressResponse
} from '../types/progress';
import { NotFoundError } from '../utils/errors';
import {
  calculateProjectProgress,
  findEvaluatedNodeById
} from '../utils/hierarchyAggregation';

export class ProgressService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly taskRepo: ITaskRepository,
    private readonly calendarRepo: ICalendarRepository
  ) {}

  async getProjectProgress(
    projectId: string,
    options: { asOfDate?: string; includeHierarchy?: boolean } = {}
  ): Promise<ProjectProgressResponse> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const [tasks, calendar] = await Promise.all([
      this.taskRepo.findActiveByProjectId(projectId),
      this.calendarRepo.findByProjectId(projectId)
    ]);

    return calculateProjectProgress(project, tasks, calendar, {
      asOfDate: options.asOfDate,
      includeHierarchy: options.includeHierarchy
    });
  }

  async getTaskProgress(
    projectId: string,
    taskId: string,
    options: { asOfDate?: string } = {}
  ): Promise<TaskSubtreeProgressResponse> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const [tasks, calendar] = await Promise.all([
      this.taskRepo.findActiveByProjectId(projectId),
      this.calendarRepo.findByProjectId(projectId)
    ]);

    const evaluated = calculateProjectProgress(project, tasks, calendar, {
      asOfDate: options.asOfDate,
      includeHierarchy: true
    });

    const node = evaluated.hierarchy
      ? findEvaluatedNodeById(evaluated.hierarchy, taskId)
      : null;

    if (!node) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }

    return {
      projectId: evaluated.projectId,
      projectName: evaluated.projectName,
      timezone: evaluated.timezone,
      calculationMethodType: evaluated.calculationMethodType,
      percentageValidationMode: evaluated.percentageValidationMode,
      calculationDate: evaluated.calculationDate,
      isHistoricalAsOfDate: evaluated.isHistoricalAsOfDate,
      actualProgressDataLimitation: evaluated.actualProgressDataLimitation,
      actualProgressDataTimestamp: evaluated.actualProgressDataTimestamp,
      onTrackTolerance: evaluated.calculationMethod.onTrackTolerance,
      task: node
    };
  }
}
