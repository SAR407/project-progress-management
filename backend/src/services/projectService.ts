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
// import { isValidTimeZone } from '../utils/dateCalendar';
// import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
// import {
//   calculateProjectProgress,
//   roundPercentage
// } from '../utils/hierarchyAggregation';
// import { generateId } from '../utils/idGenerator';
// import {
//   assertAllocationEditable,
//   assertReadyForFinalization,
//   assertValidMilestoneMutation
// } from '../utils/percentageValidation';
// import { withProjectLock } from '../utils/projectLock';
// import { calculateProgressVariance } from '../utils/variance';

// export class ProjectService {
//   constructor(
//     private readonly projectRepo: IProjectRepository,
//     private readonly taskRepo: ITaskRepository,
//     private readonly calendarRepo: ICalendarRepository
//   ) {}

//   async listProjects(search?: string): Promise<ProjectDTO[]> {
//     const projects = await this.projectRepo.findAllActive(search);
//     if (projects.length === 0) {
//       return [];
//     }

//     const ids = projects.map((project) => project.projectId);
//     const [tasks, calendars] = await Promise.all([
//       this.taskRepo.findActiveByProjectIds(ids),
//       this.calendarRepo.findByProjectIds(ids)
//     ]);
//     const tasksByProject = new Map<string, TaskDTO[]>();
//     for (const task of tasks) {
//       const group = tasksByProject.get(task.projectId) ?? [];
//       group.push(task);
//       tasksByProject.set(task.projectId, group);
//     }
//     const calendarsByProject = new Map(calendars.map((cal) => [cal.projectId, cal]));
//     return projects.map((project) =>
//       this.withCalculatedDates(
//         project,
//         tasksByProject.get(project.projectId) ?? [],
//         calendarsByProject.get(project.projectId) ?? null
//       )
//     );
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
//           durationProjectsCount: 0,
//           milestoneProjectsCount: 0,
//           provisionalMilestoneProjectsCount: 0,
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
//     let durationCount = 0;
//     let milestoneCount = 0;
//     let provisionalMilestoneCount = 0;

//     for (const project of projects) {
//       const projectTasks = tasksByProject.get(project.projectId) ?? [];
//       const calendar = calendarsByProject.get(project.projectId) ?? null;
//       const evaluated = calculateProjectProgress(project, projectTasks, calendar, {
//         asOfDate,
//         includeHierarchy: false
//       });

//       if (evaluated.calculationMethodType === 'MILESTONE_BASED') {
//         milestoneCount += 1;
//         if (evaluated.isProvisional) {
//           provisionalMilestoneCount += 1;
//         }
//       } else {
//         durationCount += 1;
//       }

//       // Only include finalized/valid non-provisional projects in overall portfolio KPI averages
//       // so incomplete or flexible-overallocated milestone drafts do not distort portfolio totals.
//       if (!evaluated.isProvisional) {
//         if (evaluated.plannedProgress !== null) {
//           plannedSum += evaluated.plannedProgress;
//           plannedCount += 1;
//         }
//         if (evaluated.actualProgress !== null) {
//           actualSum += evaluated.actualProgress;
//           actualCount += 1;
//         }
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
//           calculationMethod: evaluated.calculationMethodType,
//           percentageValidationMode: evaluated.percentageValidationMode,
//           isAllocationFinalized: evaluated.isAllocationFinalized,
//           allocationFinalizedAt: evaluated.allocationFinalizedAt,
//           startDate: evaluated.startDate,
//           endDate: evaluated.endDate,
//           createdAt: project.createdAt,
//           updatedAt: project.updatedAt
//         },
//         progress: {
//           calculationDate: evaluated.calculationDate,
//           plannedProgress: evaluated.plannedProgress,
//           actualProgress: evaluated.actualProgress,
//           progressVariance: evaluated.progressVariance,
//           scheduleIndicator: evaluated.scheduleIndicator,
//           isProvisional: evaluated.isProvisional,
//           allocatedPercentage: evaluated.allocationSummary?.allocatedPercentage ?? null,
//           unallocatedPercentage: evaluated.allocationSummary?.unallocatedPercentage ?? null,
//           excessAllocation: evaluated.allocationSummary?.excessAllocation ?? null,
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
//         durationProjectsCount: durationCount,
//         milestoneProjectsCount: milestoneCount,
//         provisionalMilestoneProjectsCount: provisionalMilestoneCount,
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
//     const [tasks, calendar] = await Promise.all([
//       this.taskRepo.findActiveByProjectId(projectId),
//       this.calendarRepo.findByProjectId(projectId)
//     ]);
//     return this.withCalculatedDates(project, tasks, calendar);
//   }

//   private withCalculatedDates(
//     project: ProjectDTO,
//     tasks: TaskDTO[],
//     calendar: ProjectCalendarDTO | null
//   ): ProjectDTO {
//     const evaluated = calculateProjectProgress(project, tasks, calendar, {
//       includeHierarchy: false
//     });
//     return { ...project, startDate: evaluated.startDate, endDate: evaluated.endDate };
//   }

//   private rejectManualDates(input: CreateProjectInput | UpdateProjectInput): void {
//     if (input.startDate != null || input.endDate != null) {
//       throw new ValidationError(
//         'Project dates are calculated from child tasks and cannot be assigned manually.'
//       );
//     }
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

//     this.rejectManualDates(input);

//     const calculationMethod = input.calculationMethod ?? 'DURATION_BASED';
//     const percentageValidationMode = input.percentageValidationMode ?? 'STRICT';

//     const projectId = input.projectId?.trim() || generateId('proj');
//     const created = await this.projectRepo.create({
//       projectId,
//       projectName,
//       description: input.description?.trim() ?? '',
//       timezone,
//       calculationMethod,
//       percentageValidationMode,
//       startDate: null,
//       endDate: null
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
//     this.rejectManualDates(input);
//     return withProjectLock(projectId, async () => {
//       const existing = await this.projectRepo.findActiveById(projectId);
//       if (!existing) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }

//       if (
//         input.calculationMethod !== undefined &&
//         input.calculationMethod !== existing.calculationMethod
//       ) {
//         throw new ConflictError(
//           `calculationMethod is immutable after project creation and cannot be changed from ${existing.calculationMethod} to ${input.calculationMethod}.`
//         );
//       }

//       const nextTimezone =
//         input.timezone !== undefined ? input.timezone.trim() : existing.timezone;
//       if (!isValidTimeZone(nextTimezone)) {
//         throw new ValidationError(`Invalid project timezone "${nextTimezone}".`);
//       }

//       const updateData: UpdateProjectInput = {};
//       if (input.projectName !== undefined) {
//         const trimmedName = input.projectName.trim();
//         if (!trimmedName) {
//           throw new ValidationError('projectName cannot be empty.');
//         }
//         updateData.projectName = trimmedName;
//       }
//       if (input.description !== undefined) {
//         updateData.description = input.description.trim();
//       }
//       if (input.timezone !== undefined) {
//         updateData.timezone = nextTimezone;
//       }
//       if (input.percentageValidationMode !== undefined) {
//         if (existing.calculationMethod !== 'MILESTONE_BASED') {
//           throw new ValidationError(
//             'percentageValidationMode is only configurable for MILESTONE_BASED projects.'
//           );
//         }
//         if (input.percentageValidationMode !== existing.percentageValidationMode) {
//           assertAllocationEditable(existing);
//           const tasks = await this.taskRepo.findActiveByProjectId(projectId);
//           assertValidMilestoneMutation(projectId, tasks, input.percentageValidationMode);
//         }
//         updateData.percentageValidationMode = input.percentageValidationMode;
//       }

//       const updated = await this.projectRepo.update(projectId, updateData);
//       if (!updated) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }

//       if (input.timezone !== undefined && input.timezone !== existing.timezone) {
//         const existingCal = await this.calendarRepo.findByProjectId(projectId);
//         await this.calendarRepo.upsert(projectId, {
//           workingDaysOfWeek:
//             existingCal?.workingDaysOfWeek ?? [...DEFAULT_WORKING_DAYS_OF_WEEK],
//           holidays: existingCal?.holidayDetails ?? existingCal?.holidays ?? [],
//           timezone: nextTimezone
//         });
//       }

//       return this.getProjectById(projectId);
//     });
//   }

//   async finalizeAllocation(projectId: string): Promise<ProjectDTO> {
//     return withProjectLock(projectId, async () => {
//       const existing = await this.projectRepo.findActiveById(projectId);
//       if (!existing) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }
//       const tasks = await this.taskRepo.findActiveByProjectId(projectId);
//       assertReadyForFinalization(existing, tasks);

//       const updated = await this.projectRepo.update(projectId, {
//         isAllocationFinalized: true,
//         allocationFinalizedAt: new Date().toISOString()
//       });
//       if (!updated) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }
//       return this.withCalculatedDates(updated, tasks, null);
//     });
//   }

//   async reopenAllocation(projectId: string): Promise<ProjectDTO> {
//     return withProjectLock(projectId, async () => {
//       const existing = await this.projectRepo.findActiveById(projectId);
//       if (!existing) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }
//       if (existing.calculationMethod !== 'MILESTONE_BASED') {
//         throw new ValidationError(
//           'Allocation finalization is only applicable to MILESTONE_BASED projects.'
//         );
//       }
//       const updated = await this.projectRepo.update(projectId, {
//         isAllocationFinalized: false,
//         allocationFinalizedAt: null
//       });
//       if (!updated) {
//         throw new NotFoundError(`Project "${projectId}" was not found.`);
//       }
//       return this.getProjectById(projectId);
//     });
//   }

//   async deleteProject(projectId: string): Promise<void> {
//     const deleted = await this.projectRepo.softDelete(projectId);
//     if (!deleted) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }
//     await this.taskRepo.softDeleteByProjectId(projectId);
//   }
// }
//---------------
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
import { isValidTimeZone } from '../utils/dateCalendar';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import {
  calculateProjectProgress,
  roundPercentage
} from '../utils/hierarchyAggregation';
import { generateId } from '../utils/idGenerator';
import {
  assertAllocationEditable,
  assertReadyForFinalization,
  assertValidMilestoneMutation
} from '../utils/percentageValidation';
import { withProjectLock } from '../utils/projectLock';
import { calculateProgressVariance } from '../utils/variance';

export class ProjectService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly taskRepo: ITaskRepository,
    private readonly calendarRepo: ICalendarRepository
  ) {}

  async listProjects(search?: string): Promise<ProjectDTO[]> {
    const projects = await this.projectRepo.findAllActive(search);
    if (projects.length === 0) {
      return [];
    }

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
    return projects.map((project) =>
      this.withCalculatedDates(
        project,
        tasksByProject.get(project.projectId) ?? [],
        calendarsByProject.get(project.projectId) ?? null
      )
    );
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
          durationProjectsCount: 0,
          milestoneProjectsCount: 0,
          provisionalMilestoneProjectsCount: 0,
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
    let durationCount = 0;
    let milestoneCount = 0;
    let provisionalMilestoneCount = 0;

    for (const project of projects) {
      const projectTasks = tasksByProject.get(project.projectId) ?? [];
      const calendar = calendarsByProject.get(project.projectId) ?? null;
      const evaluated = calculateProjectProgress(project, projectTasks, calendar, {
        asOfDate,
        includeHierarchy: false
      });

      if (evaluated.calculationMethodType === 'MILESTONE_BASED') {
        milestoneCount += 1;
        if (evaluated.isProvisional) {
          provisionalMilestoneCount += 1;
        }
      } else {
        durationCount += 1;
      }

      // Only include finalized/valid non-provisional projects in overall portfolio KPI averages
      // so incomplete or flexible-overallocated milestone drafts do not distort portfolio totals.
      if (!evaluated.isProvisional) {
        if (evaluated.plannedProgress !== null) {
          plannedSum += evaluated.plannedProgress;
          plannedCount += 1;
        }
        if (evaluated.actualProgress !== null) {
          actualSum += evaluated.actualProgress;
          actualCount += 1;
        }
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
          calculationMethod: evaluated.calculationMethodType,
          percentageValidationMode: evaluated.percentageValidationMode,
          isAllocationFinalized: evaluated.isAllocationFinalized,
          allocationFinalizedAt: evaluated.allocationFinalizedAt,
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
          requiresAttention: evaluated.requiresAttention,
          attentionWarning: evaluated.attentionWarning,
          isProvisional: evaluated.isProvisional,
          allocatedPercentage: evaluated.allocationSummary?.allocatedPercentage ?? null,
          unallocatedPercentage: evaluated.allocationSummary?.unallocatedPercentage ?? null,
          excessAllocation: evaluated.allocationSummary?.excessAllocation ?? null,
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
        durationProjectsCount: durationCount,
        milestoneProjectsCount: milestoneCount,
        provisionalMilestoneProjectsCount: provisionalMilestoneCount,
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
      throw new ValidationError(
        'Project dates are calculated from child tasks and cannot be assigned manually.'
      );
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

    const calculationMethod = input.calculationMethod ?? 'DURATION_BASED';
    const percentageValidationMode = input.percentageValidationMode ?? 'STRICT';

    const projectId = input.projectId?.trim() || generateId('proj');
    const created = await this.projectRepo.create({
      projectId,
      projectName,
      description: input.description?.trim() ?? '',
      timezone,
      calculationMethod,
      percentageValidationMode,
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
    return withProjectLock(projectId, async () => {
      const existing = await this.projectRepo.findActiveById(projectId);
      if (!existing) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }

      if (
        input.calculationMethod !== undefined &&
        input.calculationMethod !== existing.calculationMethod
      ) {
        throw new ConflictError(
          `calculationMethod is immutable after project creation and cannot be changed from ${existing.calculationMethod} to ${input.calculationMethod}.`
        );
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
      if (input.percentageValidationMode !== undefined) {
        if (existing.calculationMethod !== 'MILESTONE_BASED') {
          throw new ValidationError(
            'percentageValidationMode is only configurable for MILESTONE_BASED projects.'
          );
        }
        if (input.percentageValidationMode !== existing.percentageValidationMode) {
          assertAllocationEditable(existing);
          const tasks = await this.taskRepo.findActiveByProjectId(projectId);
          assertValidMilestoneMutation(projectId, tasks, input.percentageValidationMode);
        }
        updateData.percentageValidationMode = input.percentageValidationMode;
      }

      const updated = await this.projectRepo.update(projectId, updateData);
      if (!updated) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }

      if (input.timezone !== undefined && input.timezone !== existing.timezone) {
        const existingCal = await this.calendarRepo.findByProjectId(projectId);
        await this.calendarRepo.upsert(projectId, {
          workingDaysOfWeek:
            existingCal?.workingDaysOfWeek ?? [...DEFAULT_WORKING_DAYS_OF_WEEK],
          holidays: existingCal?.holidayDetails ?? existingCal?.holidays ?? [],
          timezone: nextTimezone
        });
      }

      return this.getProjectById(projectId);
    });
  }

  async finalizeAllocation(projectId: string): Promise<ProjectDTO> {
    return withProjectLock(projectId, async () => {
      const existing = await this.projectRepo.findActiveById(projectId);
      if (!existing) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }
      const tasks = await this.taskRepo.findActiveByProjectId(projectId);
      assertReadyForFinalization(existing, tasks);

      const updated = await this.projectRepo.update(projectId, {
        isAllocationFinalized: true,
        allocationFinalizedAt: new Date().toISOString()
      });
      if (!updated) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }
      return this.withCalculatedDates(updated, tasks, null);
    });
  }

  async reopenAllocation(projectId: string): Promise<ProjectDTO> {
    return withProjectLock(projectId, async () => {
      const existing = await this.projectRepo.findActiveById(projectId);
      if (!existing) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }
      if (existing.calculationMethod !== 'MILESTONE_BASED') {
        throw new ValidationError(
          'Allocation finalization is only applicable to MILESTONE_BASED projects.'
        );
      }
      const updated = await this.projectRepo.update(projectId, {
        isAllocationFinalized: false,
        allocationFinalizedAt: null
      });
      if (!updated) {
        throw new NotFoundError(`Project "${projectId}" was not found.`);
      }
      return this.getProjectById(projectId);
    });
  }

  async deleteProject(projectId: string): Promise<void> {
    const deleted = await this.projectRepo.softDelete(projectId);
    if (!deleted) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    await this.taskRepo.softDeleteByProjectId(projectId);
  }
}
