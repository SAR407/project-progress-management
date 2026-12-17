// import { DEFAULT_WORKING_DAYS_OF_WEEK } from '../config/progressConfig';
// import {
//   ICalendarRepository,
//   IProjectRepository,
//   ITaskRepository
// } from '../repositories/interfaces';
// import {
//   CreateProjectInput,
//   ProjectCalendarDTO,
//   ProjectDTO,
//   TaskDTO,
//   UpdateProjectInput
// } from '../types/domain';
// import {
//   PortfolioOverviewResponse,
//   ProjectSummaryItem
// } from '../types/progress';
// import {
//   isValidTimeZone,
//   normalizeToCivilDate
// } from '../utils/dateCalendar';
// import { NotFoundError, ValidationError } from '../utils/errors';
// import {
//   calculateProjectProgress,
//   roundPercentage
// } from '../utils/hierarchyAggregation';
// import { generateId } from '../utils/idGenerator';
// import { calculateProgressVariance } from '../utils/variance';

// export class ProjectService {
//   constructor(
//     private readonly projectRepo: IProjectRepository,
//     private readonly taskRepo: ITaskRepository,
//     private readonly calendarRepo: ICalendarRepository
//   ) {}

//   async listProjects(search?: string): Promise<ProjectDTO[]> {
//     return this.projectRepo.findAllActive(search);
//   }

//   async getPortfolioOverview(
//     search?: string,
//     asOfDate?: string
//   ): Promise<PortfolioOverviewResponse> {
//     const projects = await this.projectRepo.findAllActive(search);
//     if (projects.length === 0) {
//       return {
//         summary: {
//           totalProjects: 0,
//           activeProjects: 0,
//           overallPlannedProgress: null,
//           overallActualProgress: null,
//           overallVariance: null,
//           projectsBehindSchedule: 0,
//           projectsAheadOfSchedule: 0,
//           projectsOnTrack: 0,
//           projectsNotApplicable: 0
//         },
//         projects: []
//       };
//     }

//     const projectIds = projects.map((p) => p.projectId);
//     const [allTasks, allCalendars] = await Promise.all([
//       this.taskRepo.findActiveByProjectIds(projectIds),
//       this.calendarRepo.findByProjectIds(projectIds)
//     ]);

//     const tasksByProject = new Map<string, TaskDTO[]>();
//     for (const task of allTasks) {
//       const list = tasksByProject.get(task.projectId) ?? [];
//       list.push(task);
//       tasksByProject.set(task.projectId, list);
//     }

//     const calendarsByProject = new Map<string, ProjectCalendarDTO>();
//     for (const cal of allCalendars) {
//       calendarsByProject.set(cal.projectId, cal);
//     }

//     const items: ProjectSummaryItem[] = [];
//     let plannedSum = 0;
//     let plannedCount = 0;
//     let actualSum = 0;
//     let actualCount = 0;
//     let behind = 0;
//     let ahead = 0;
//     let onTrack = 0;
//     let notApplicable = 0;

//     for (const project of projects) {
//       const projectTasks = tasksByProject.get(project.projectId) ?? [];
//       const calendar = calendarsByProject.get(project.projectId) ?? null;
//       const evaluated = calculateProjectProgress(project, projectTasks, calendar, {
//         asOfDate,
//         includeHierarchy: false
//       });

//       if (evaluated.plannedProgress !== null) {
//         plannedSum += evaluated.plannedProgress;
//         plannedCount += 1;
//       }
//       if (evaluated.actualProgress !== null) {
//         actualSum += evaluated.actualProgress;
//         actualCount += 1;
//       }

//       if (evaluated.scheduleIndicator === 'BEHIND_SCHEDULE') {
//         behind += 1;
//       } else if (evaluated.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
//         ahead += 1;
//       } else if (evaluated.scheduleIndicator === 'ON_TRACK') {
//         onTrack += 1;
//       } else {
//         notApplicable += 1;
//       }

//       items.push({
//         project: {
//           projectId: project.projectId,
//           projectName: project.projectName,
//           description: project.description,
//           timezone: project.timezone,
//           startDate: project.startDate,
//           endDate: project.endDate,
//           createdAt: project.createdAt,
//           updatedAt: project.updatedAt
//         },
//         progress: {
//           calculationDate: evaluated.calculationDate,
//           plannedProgress: evaluated.plannedProgress,
//           actualProgress: evaluated.actualProgress,
//           progressVariance: evaluated.progressVariance,
//           scheduleIndicator: evaluated.scheduleIndicator,
//           totalTaskCount: evaluated.totalTaskCount,
//           leafTaskCount: evaluated.leafTaskCount,
//           completedLeafTaskCount: evaluated.completedLeafTaskCount,
//           behindScheduleLeafTaskCount: evaluated.behindScheduleLeafTaskCount
//         }
//       });
//     }

//     const overallPlanned = plannedCount > 0 ? plannedSum / plannedCount : null;
//     const overallActual = actualCount > 0 ? actualSum / actualCount : null;
//     const overallVariance = calculateProgressVariance(overallActual, overallPlanned);

//     return {
//       summary: {
//         totalProjects: projects.length,
//         activeProjects: projects.length,
//         overallPlannedProgress: roundPercentage(overallPlanned),
//         overallActualProgress: roundPercentage(overallActual),
//         overallVariance: roundPercentage(overallVariance.progressVariance),
//         projectsBehindSchedule: behind,
//         projectsAheadOfSchedule: ahead,
//         projectsOnTrack: onTrack,
//         projectsNotApplicable: notApplicable
//       },
//       projects: items
//     };
//   }

//   async getProjectById(projectId: string): Promise<ProjectDTO> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }
//     return project;
//   }

//   async createProject(input: CreateProjectInput): Promise<ProjectDTO> {
//     const projectName = input.projectName?.trim();
//     if (!projectName) {
//       throw new ValidationError('projectName is required and cannot be empty.');
//     }

//     const timezone = input.timezone?.trim() || 'UTC';
//     if (!isValidTimeZone(timezone)) {
//       throw new ValidationError(`Invalid project timezone "${timezone}".`);
//     }

//     const startDate = input.startDate
//       ? normalizeToCivilDate(input.startDate, timezone)
//       : null;
//     const endDate = input.endDate
//       ? normalizeToCivilDate(input.endDate, timezone)
//       : null;

//     if (startDate && endDate && endDate < startDate) {
//       throw new ValidationError('Project endDate cannot be earlier than startDate.');
//     }

//     const projectId = input.projectId?.trim() || generateId('proj');
//     const created = await this.projectRepo.create({
//       projectId,
//       projectName,
//       description: input.description?.trim() ?? '',
//       timezone,
//       startDate,
//       endDate
//     });

//     await this.calendarRepo.upsert(created.projectId, {
//       workingDaysOfWeek: [...DEFAULT_WORKING_DAYS_OF_WEEK],
//       holidays: [],
//       timezone
//     });

//     return created;
//   }

//   async updateProject(
//     projectId: string,
//     input: UpdateProjectInput
//   ): Promise<ProjectDTO> {
//     const existing = await this.getProjectById(projectId);

//     const nextTimezone =
//       input.timezone !== undefined ? input.timezone.trim() : existing.timezone;
//     if (!isValidTimeZone(nextTimezone)) {
//       throw new ValidationError(`Invalid project timezone "${nextTimezone}".`);
//     }

//     let nextStartDate = existing.startDate;
//     if (input.startDate !== undefined) {
//       nextStartDate = input.startDate
//         ? normalizeToCivilDate(input.startDate, nextTimezone)
//         : null;
//     }

//     let nextEndDate = existing.endDate;
//     if (input.endDate !== undefined) {
//       nextEndDate = input.endDate
//         ? normalizeToCivilDate(input.endDate, nextTimezone)
//         : null;
//     }

//     if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
//       throw new ValidationError('Project endDate cannot be earlier than startDate.');
//     }

//     const updateData: UpdateProjectInput = {};
//     if (input.projectName !== undefined) {
//       const trimmedName = input.projectName.trim();
//       if (!trimmedName) {
//         throw new ValidationError('projectName cannot be empty.');
//       }
//       updateData.projectName = trimmedName;
//     }
//     if (input.description !== undefined) {
//       updateData.description = input.description.trim();
//     }
//     if (input.timezone !== undefined) {
//       updateData.timezone = nextTimezone;
//     }
//     if (input.startDate !== undefined) {
//       updateData.startDate = nextStartDate;
//     }
//     if (input.endDate !== undefined) {
//       updateData.endDate = nextEndDate;
//     }

//     const updated = await this.projectRepo.update(projectId, updateData);
//     if (!updated) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }

//     if (input.timezone !== undefined && input.timezone !== existing.timezone) {
//       const existingCal = await this.calendarRepo.findByProjectId(projectId);
//       await this.calendarRepo.upsert(projectId, {
//         workingDaysOfWeek: existingCal?.workingDaysOfWeek ?? [...DEFAULT_WORKING_DAYS_OF_WEEK],
//         holidays: existingCal?.holidayDetails ?? existingCal?.holidays ?? [],
//         timezone: nextTimezone
//       });
//     }

//     return updated;
//   }

//   async deleteProject(projectId: string): Promise<void> {
//     const deleted = await this.projectRepo.softDelete(projectId);
//     if (!deleted) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }
//     await this.taskRepo.softDeleteByProjectId(projectId);
//   }
// }
//-----------------------------------


  import { DEFAULT_WORKING_DAYS_OF_WEEK } from '../config/progressConfig';
import {
  ICalendarRepository,
  IProjectRepository,
  ITaskRepository
} from '../repositories/interfaces';
import {
  CreateProjectInput,
  ProjectCalendarDTO,
  ProjectDTO,
  TaskDTO,
  UpdateProjectInput
} from '../types/domain';
import {
  PortfolioOverviewResponse,
  ProjectSummaryItem
} from '../types/progress';
import {
  isValidTimeZone
} from '../utils/dateCalendar';
import { NotFoundError, ValidationError } from '../utils/errors';
import {
  calculateProjectProgress,
  roundPercentage
} from '../utils/hierarchyAggregation';
import { generateId } from '../utils/idGenerator';
import { calculateProgressVariance } from '../utils/variance';

export class ProjectService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly taskRepo: ITaskRepository,
    private readonly calendarRepo: ICalendarRepository
  ) {}

  async listProjects(search?: string): Promise<ProjectDTO[]> {
    const projects = await this.projectRepo.findAllActive(search);
    if (projects.length === 0) return [];

    const ids = projects.map((project) => project.projectId);
    const [tasks, calendars] = await Promise.all([
      this.taskRepo.findActiveByProjectIds(ids),
      this.calendarRepo.findByProjectIds(ids)
    ]);
    const tasksByProject = new Map<string, TaskDTO[]>();
    for (const task of tasks) {
      const group = tasksByProject.get(task.projectId) ?? [];
      group.push(task);
      tasksByProject.set(task.projectId, group);
    }
    const calendarsByProject = new Map(calendars.map((cal) => [cal.projectId, cal]));
    return projects.map((project) => this.withCalculatedDates(
      project,
      tasksByProject.get(project.projectId) ?? [],
      calendarsByProject.get(project.projectId) ?? null
    ));
  }

  async getPortfolioOverview(
    search?: string,
    asOfDate?: string
  ): Promise<PortfolioOverviewResponse> {
    const projects = await this.projectRepo.findAllActive(search);
    if (projects.length === 0) {
      return {
        summary: {
          totalProjects: 0,
          activeProjects: 0,
          overallPlannedProgress: null,
          overallActualProgress: null,
          overallVariance: null,
          projectsBehindSchedule: 0,
          projectsAheadOfSchedule: 0,
          projectsOnTrack: 0,
          projectsNotApplicable: 0
        },
        projects: []
      };
    }

    const projectIds = projects.map((p) => p.projectId);
    const [allTasks, allCalendars] = await Promise.all([
      this.taskRepo.findActiveByProjectIds(projectIds),
      this.calendarRepo.findByProjectIds(projectIds)
    ]);

    const tasksByProject = new Map<string, TaskDTO[]>();
    for (const task of allTasks) {
      const list = tasksByProject.get(task.projectId) ?? [];
      list.push(task);
      tasksByProject.set(task.projectId, list);
    }

    const calendarsByProject = new Map<string, ProjectCalendarDTO>();
    for (const cal of allCalendars) {
      calendarsByProject.set(cal.projectId, cal);
    }

    const items: ProjectSummaryItem[] = [];
    let plannedSum = 0;
    let plannedCount = 0;
    let actualSum = 0;
    let actualCount = 0;
    let behind = 0;
    let ahead = 0;
    let onTrack = 0;
    let notApplicable = 0;

    for (const project of projects) {
      const projectTasks = tasksByProject.get(project.projectId) ?? [];
      const calendar = calendarsByProject.get(project.projectId) ?? null;
      const evaluated = calculateProjectProgress(project, projectTasks, calendar, {
        asOfDate,
        includeHierarchy: false
      });

      if (evaluated.plannedProgress !== null) {
        plannedSum += evaluated.plannedProgress;
        plannedCount += 1;
      }
      if (evaluated.actualProgress !== null) {
        actualSum += evaluated.actualProgress;
        actualCount += 1;
      }

      if (evaluated.scheduleIndicator === 'BEHIND_SCHEDULE') {
        behind += 1;
      } else if (evaluated.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
        ahead += 1;
      } else if (evaluated.scheduleIndicator === 'ON_TRACK') {
        onTrack += 1;
      } else {
        notApplicable += 1;
      }

      items.push({
        project: {
          projectId: project.projectId,
          projectName: project.projectName,
          description: project.description,
          timezone: project.timezone,
          startDate: evaluated.startDate,
          endDate: evaluated.endDate,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt
        },
        progress: {
          calculationDate: evaluated.calculationDate,
          plannedProgress: evaluated.plannedProgress,
          actualProgress: evaluated.actualProgress,
          progressVariance: evaluated.progressVariance,
          scheduleIndicator: evaluated.scheduleIndicator,
          totalTaskCount: evaluated.totalTaskCount,
          leafTaskCount: evaluated.leafTaskCount,
          completedLeafTaskCount: evaluated.completedLeafTaskCount,
          behindScheduleLeafTaskCount: evaluated.behindScheduleLeafTaskCount
        }
      });
    }

    const overallPlanned = plannedCount > 0 ? plannedSum / plannedCount : null;
    const overallActual = actualCount > 0 ? actualSum / actualCount : null;
    const overallVariance = calculateProgressVariance(overallActual, overallPlanned);

    return {
      summary: {
        totalProjects: projects.length,
        activeProjects: projects.length,
        overallPlannedProgress: roundPercentage(overallPlanned),
        overallActualProgress: roundPercentage(overallActual),
        overallVariance: roundPercentage(overallVariance.progressVariance),
        projectsBehindSchedule: behind,
        projectsAheadOfSchedule: ahead,
        projectsOnTrack: onTrack,
        projectsNotApplicable: notApplicable
      },
      projects: items
    };
  }

  async getProjectById(projectId: string): Promise<ProjectDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    const [tasks, calendar] = await Promise.all([
      this.taskRepo.findActiveByProjectId(projectId),
      this.calendarRepo.findByProjectId(projectId)
    ]);
    return this.withCalculatedDates(project, tasks, calendar);
  }

  private withCalculatedDates(
    project: ProjectDTO,
    tasks: TaskDTO[],
    calendar: ProjectCalendarDTO | null
  ): ProjectDTO {
    const evaluated = calculateProjectProgress(project, tasks, calendar, {
      includeHierarchy: false
    });
    return { ...project, startDate: evaluated.startDate, endDate: evaluated.endDate };
  }

  private rejectManualDates(input: CreateProjectInput | UpdateProjectInput): void {
    if (input.startDate != null || input.endDate != null) {
      throw new ValidationError('Project dates are calculated from child tasks and cannot be assigned manually.');
    }
  }

  async createProject(input: CreateProjectInput): Promise<ProjectDTO> {
    const projectName = input.projectName?.trim();
    if (!projectName) {
      throw new ValidationError('projectName is required and cannot be empty.');
    }

    const timezone = input.timezone?.trim() || 'UTC';
    if (!isValidTimeZone(timezone)) {
      throw new ValidationError(`Invalid project timezone "${timezone}".`);
    }

    this.rejectManualDates(input);

    const projectId = input.projectId?.trim() || generateId('proj');
    const created = await this.projectRepo.create({
      projectId,
      projectName,
      description: input.description?.trim() ?? '',
      timezone,
      startDate: null,
      endDate: null
    });

    await this.calendarRepo.upsert(created.projectId, {
      workingDaysOfWeek: [...DEFAULT_WORKING_DAYS_OF_WEEK],
      holidays: [],
      timezone
    });

    return created;
  }

  async updateProject(
    projectId: string,
    input: UpdateProjectInput
  ): Promise<ProjectDTO> {
    this.rejectManualDates(input);
    const existing = await this.projectRepo.findActiveById(projectId);
    if (!existing) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const nextTimezone =
      input.timezone !== undefined ? input.timezone.trim() : existing.timezone;
    if (!isValidTimeZone(nextTimezone)) {
      throw new ValidationError(`Invalid project timezone "${nextTimezone}".`);
    }

    const updateData: UpdateProjectInput = {};
    if (input.projectName !== undefined) {
      const trimmedName = input.projectName.trim();
      if (!trimmedName) {
        throw new ValidationError('projectName cannot be empty.');
      }
      updateData.projectName = trimmedName;
    }
    if (input.description !== undefined) {
      updateData.description = input.description.trim();
    }
    if (input.timezone !== undefined) {
      updateData.timezone = nextTimezone;
    }
    const updated = await this.projectRepo.update(projectId, updateData);
    if (!updated) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    if (input.timezone !== undefined && input.timezone !== existing.timezone) {
      const existingCal = await this.calendarRepo.findByProjectId(projectId);
      await this.calendarRepo.upsert(projectId, {
        workingDaysOfWeek: existingCal?.workingDaysOfWeek ?? [...DEFAULT_WORKING_DAYS_OF_WEEK],
        holidays: existingCal?.holidayDetails ?? existingCal?.holidays ?? [],
        timezone: nextTimezone
      });
    }

    return this.getProjectById(projectId);
  }

  async deleteProject(projectId: string): Promise<void> {
    const deleted = await this.projectRepo.softDelete(projectId);
    if (!deleted) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    await this.taskRepo.softDeleteByProjectId(projectId);
  }
}
