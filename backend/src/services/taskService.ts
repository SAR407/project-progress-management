// import {
//   IProjectRepository,
//   ITaskRepository
// } from '../repositories/interfaces';
// import {
//   CreateTaskInput,
//   TaskDTO,
//   TaskStatus,
//   TaskType,
//   UpdateLeafProgressInput,
//   UpdateTaskInput
// } from '../types/domain';
// import { validateActivePercentage } from '../utils/actualProgress';
// import { normalizeToCivilDate } from '../utils/dateCalendar';
// import {
//   HierarchyError,
//   NotFoundError,
//   ValidationError
// } from '../utils/errors';
// import { generateId } from '../utils/idGenerator';

// const VALID_TASK_TYPES: ReadonlySet<TaskType> = new Set([
//   'PHASE',
//   'TASK_GROUP',
//   'LEAF_TASK'
// ]);

// const VALID_TASK_STATUSES: ReadonlySet<TaskStatus> = new Set([
//   'NOT_STARTED',
//   'OPEN',
//   'IN_PROGRESS',
//   'COMPLETED',
//   'CLOSED'
// ]);

// export class TaskService {
//   constructor(
//     private readonly projectRepo: IProjectRepository,
//     private readonly taskRepo: ITaskRepository
//   ) {}

//   async listTasks(projectId: string): Promise<TaskDTO[]> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }
//     return this.taskRepo.findActiveByProjectId(projectId);
//   }

//   async createTask(projectId: string, input: CreateTaskInput): Promise<TaskDTO> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }

//     const taskName = input.taskName?.trim();
//     if (!taskName) {
//       throw new ValidationError('taskName is required and cannot be empty.');
//     }

//     if (!VALID_TASK_TYPES.has(input.taskType)) {
//       throw new ValidationError(
//         `Invalid taskType "${String(input.taskType)}". Must be PHASE, TASK_GROUP, or LEAF_TASK.`
//       );
//     }

//     const status = input.status ?? 'NOT_STARTED';
//     if (!VALID_TASK_STATUSES.has(status)) {
//       throw new ValidationError(`Invalid status "${String(status)}".`);
//     }

//     if (
//       input.taskType !== 'LEAF_TASK' &&
//       input.activePercentage !== undefined &&
//       input.activePercentage !== null
//     ) {
//       throw new ValidationError(
//         'Manual activePercentage is only permitted on LEAF_TASK items. Parent progress is aggregated from children.'
//       );
//     }

//     const activePercentage =
//       input.taskType === 'LEAF_TASK'
//         ? validateActivePercentage(input.activePercentage)
//         : null;

//     const parentId = input.parentId ?? null;
//     if (parentId !== null) {
//       const parent = await this.taskRepo.findActiveById(projectId, parentId);
//       if (!parent) {
//         throw new HierarchyError(
//           `Parent task "${parentId}" does not exist in project "${projectId}".`,
//           'INVALID_PARENT',
//           400
//         );
//       }
//       if (parent.taskType === 'LEAF_TASK') {
//         throw new HierarchyError(
//           `Cannot add child task under LEAF_TASK "${parent.taskName}".`,
//           'LEAF_CANNOT_HAVE_CHILDREN',
//           400
//         );
//       }
//       if (input.taskType === 'PHASE') {
//         throw new HierarchyError(
//           'PHASE tasks must be root-level tasks with parentId = null.',
//           'INVALID_PHASE_PARENT',
//           400
//         );
//       }
//     }

//     const startDate = input.startDate
//       ? normalizeToCivilDate(input.startDate, project.timezone)
//       : null;
//     const endDate = input.endDate
//       ? normalizeToCivilDate(input.endDate, project.timezone)
//       : null;

//     if (startDate && endDate && endDate < startDate) {
//       throw new ValidationError('Task endDate cannot be earlier than startDate.');
//     }

//     const taskId = input.taskId?.trim() || generateId('task');
//     return this.taskRepo.create(projectId, {
//       taskId,
//       parentId,
//       taskName,
//       taskType: input.taskType,
//       startDate,
//       endDate,
//       status,
//       activePercentage
//     });
//   }

//   async updateTask(
//     projectId: string,
//     taskId: string,
//     input: UpdateTaskInput
//   ): Promise<TaskDTO> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }

//     const allTasks = await this.taskRepo.findActiveByProjectId(projectId);
//     const taskMap = new Map(allTasks.map((t) => [t.taskId, t]));
//     const existing = taskMap.get(taskId);
//     if (!existing) {
//       throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
//     }

//     const nextTaskType = input.taskType ?? existing.taskType;
//     if (!VALID_TASK_TYPES.has(nextTaskType)) {
//       throw new ValidationError(`Invalid taskType "${String(nextTaskType)}".`);
//     }

//     if (nextTaskType !== existing.taskType) {
//       const hasChildren = allTasks.some((t) => t.parentId === taskId);
//       if (nextTaskType === 'LEAF_TASK' && hasChildren) {
//         throw new HierarchyError(
//           'Cannot convert a task with existing children into a LEAF_TASK.',
//           'LEAF_CANNOT_HAVE_CHILDREN',
//           400
//         );
//       }
//     }

//     if (
//       nextTaskType !== 'LEAF_TASK' &&
//       input.activePercentage !== undefined &&
//       input.activePercentage !== null
//     ) {
//       throw new ValidationError(
//         'Manual activePercentage updates are not allowed on parent tasks (PHASE or TASK_GROUP).'
//       );
//     }

//     const nextParentId = input.parentId !== undefined ? input.parentId : existing.parentId;
//     if (nextParentId !== null) {
//       if (nextParentId === taskId) {
//         throw new HierarchyError('A task cannot be its own parent.', 'CYCLE_DETECTED', 400);
//       }
//       if (nextTaskType === 'PHASE') {
//         throw new HierarchyError(
//           'PHASE tasks must remain root-level with parentId = null.',
//           'INVALID_PHASE_PARENT',
//           400
//         );
//       }
//       const nextParent = taskMap.get(nextParentId);
//       if (!nextParent) {
//         throw new HierarchyError(
//           `Parent task "${nextParentId}" does not exist in project "${projectId}".`,
//           'INVALID_PARENT',
//           400
//         );
//       }
//       if (nextParent.taskType === 'LEAF_TASK') {
//         throw new HierarchyError(
//           `Cannot move task under LEAF_TASK "${nextParent.taskName}".`,
//           'LEAF_CANNOT_HAVE_CHILDREN',
//           400
//         );
//       }

//       // Cycle prevention: walk up ancestors from nextParent
//       let cursor: TaskDTO | undefined = nextParent;
//       while (cursor && cursor.parentId !== null) {
//         if (cursor.parentId === taskId) {
//           throw new HierarchyError(
//             'Moving task under one of its own descendants would create a cycle.',
//             'CYCLE_DETECTED',
//             400
//           );
//         }
//         cursor = taskMap.get(cursor.parentId);
//       }
//     }

//     const updatePayload: UpdateTaskInput = {};
//     if (input.taskName !== undefined) {
//       const trimmed = input.taskName.trim();
//       if (!trimmed) {
//         throw new ValidationError('taskName cannot be empty.');
//       }
//       updatePayload.taskName = trimmed;
//     }
//     if (input.parentId !== undefined) {
//       updatePayload.parentId = nextParentId;
//     }
//     if (input.taskType !== undefined) {
//       updatePayload.taskType = nextTaskType;
//       if (nextTaskType !== 'LEAF_TASK') {
//         updatePayload.activePercentage = null;
//       }
//     }
//     if (input.status !== undefined) {
//       if (!VALID_TASK_STATUSES.has(input.status)) {
//         throw new ValidationError(`Invalid status "${String(input.status)}".`);
//       }
//       updatePayload.status = input.status;
//     }
//     if (input.activePercentage !== undefined && nextTaskType === 'LEAF_TASK') {
//       updatePayload.activePercentage = validateActivePercentage(input.activePercentage);
//     }

//     const nextStartDate =
//       input.startDate !== undefined
//         ? input.startDate
//           ? normalizeToCivilDate(input.startDate, project.timezone)
//           : null
//         : existing.startDate;
//     const nextEndDate =
//       input.endDate !== undefined
//         ? input.endDate
//           ? normalizeToCivilDate(input.endDate, project.timezone)
//           : null
//         : existing.endDate;

//     if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
//       throw new ValidationError('Task endDate cannot be earlier than startDate.');
//     }

//     if (input.startDate !== undefined) {
//       updatePayload.startDate = nextStartDate;
//     }
//     if (input.endDate !== undefined) {
//       updatePayload.endDate = nextEndDate;
//     }

//     const updated = await this.taskRepo.update(projectId, taskId, updatePayload);
//     if (!updated) {
//       throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
//     }
//     return updated;
//   }

//   async updateLeafProgress(
//     projectId: string,
//     taskId: string,
//     input: UpdateLeafProgressInput
//   ): Promise<TaskDTO> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }

//     const existing = await this.taskRepo.findActiveById(projectId, taskId);
//     if (!existing) {
//       throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
//     }

//     if (existing.taskType !== 'LEAF_TASK') {
//       throw new ValidationError(
//         `Cannot manually update progress on ${existing.taskType} "${existing.taskName}". Only LEAF_TASK items accept manual progress updates.`
//       );
//     }

//     if (input.activePercentage === undefined && input.status === undefined) {
//       throw new ValidationError('Provide activePercentage and/or status to update progress.');
//     }

//     const updatePayload: UpdateTaskInput = {};
//     if (input.activePercentage !== undefined) {
//       updatePayload.activePercentage = validateActivePercentage(input.activePercentage);
//     }
//     if (input.status !== undefined) {
//       if (!VALID_TASK_STATUSES.has(input.status)) {
//         throw new ValidationError(`Invalid status "${String(input.status)}".`);
//       }
//       updatePayload.status = input.status;
//     }

//     const updated = await this.taskRepo.update(projectId, taskId, updatePayload);
//     if (!updated) {
//       throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
//     }
//     return updated;
//   }

//   async deleteTask(projectId: string, taskId: string): Promise<{ deletedCount: number }> {
//     const project = await this.projectRepo.findActiveById(projectId);
//     if (!project) {
//       throw new NotFoundError(`Project "${projectId}" was not found.`);
//     }

//     const allTasks = await this.taskRepo.findActiveByProjectId(projectId);
//     const target = allTasks.find((t) => t.taskId === taskId);
//     if (!target) {
//       throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
//     }

//     const childrenByParent = new Map<string, string[]>();
//     for (const task of allTasks) {
//       if (task.parentId !== null) {
//         const children = childrenByParent.get(task.parentId) ?? [];
//         children.push(task.taskId);
//         childrenByParent.set(task.parentId, children);
//       }
//     }

//     // BFS to collect target and all active descendants for cascading soft delete
//     const toDelete: string[] = [];
//     const queue: string[] = [taskId];
//     const visited = new Set<string>();

//     while (queue.length > 0) {
//       const current = queue.shift()!;
//       if (visited.has(current)) {
//         continue;
//       }
//       visited.add(current);
//       toDelete.push(current);

//       const children = childrenByParent.get(current) ?? [];
//       for (const childId of children) {
//         queue.push(childId);
//       }
//     }

//     const deletedCount = await this.taskRepo.softDeleteMany(projectId, toDelete);
//     return { deletedCount };
//   }
// }
//-----------------------------

import {
  IProjectRepository,
  ITaskRepository
} from '../repositories/interfaces';
import {
  CreateTaskInput,
  TaskDTO,
  TaskStatus,
  TaskType,
  UpdateLeafProgressInput,
  UpdateTaskInput
} from '../types/domain';
import { validateActivePercentage } from '../utils/actualProgress';
import { normalizeToCivilDate } from '../utils/dateCalendar';
import {
  HierarchyError,
  NotFoundError,
  ValidationError
} from '../utils/errors';
import { calculateProjectProgress, findEvaluatedNodeById } from '../utils/hierarchyAggregation';
import { generateId } from '../utils/idGenerator';

const VALID_TASK_TYPES: ReadonlySet<TaskType> = new Set([
  'PHASE',
  'TASK_GROUP',
  'LEAF_TASK'
]);

const VALID_TASK_STATUSES: ReadonlySet<TaskStatus> = new Set([
  'NOT_STARTED',
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'CLOSED'
]);

export class TaskService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly taskRepo: ITaskRepository
  ) {}

  async listTasks(projectId: string): Promise<TaskDTO[]> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    const tasks = await this.taskRepo.findActiveByProjectId(projectId);
    const evaluated = calculateProjectProgress(project, tasks, null, { includeHierarchy: true });
    const hierarchy = evaluated.hierarchy ?? [];
    return tasks.map((task) => {
      if (task.taskType === 'LEAF_TASK') return task;
      const node = findEvaluatedNodeById(hierarchy, task.taskId);
      return { ...task, startDate: node?.startDate ?? null, endDate: node?.endDate ?? null };
    });
  }

  async createTask(projectId: string, input: CreateTaskInput): Promise<TaskDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const taskName = input.taskName?.trim();
    if (!taskName) {
      throw new ValidationError('taskName is required and cannot be empty.');
    }

    if (!VALID_TASK_TYPES.has(input.taskType)) {
      throw new ValidationError(
        `Invalid taskType "${String(input.taskType)}". Must be PHASE, TASK_GROUP, or LEAF_TASK.`
      );
    }

    const status = input.status ?? 'NOT_STARTED';
    if (!VALID_TASK_STATUSES.has(status)) {
      throw new ValidationError(`Invalid status "${String(status)}".`);
    }

    if (
      input.taskType !== 'LEAF_TASK' &&
      input.activePercentage !== undefined &&
      input.activePercentage !== null
    ) {
      throw new ValidationError(
        'Manual activePercentage is only permitted on LEAF_TASK items. Parent progress is aggregated from children.'
      );
    }

    const activePercentage =
      input.taskType === 'LEAF_TASK'
        ? validateActivePercentage(input.activePercentage)
        : null;

    const parentId = input.parentId ?? null;
    if (parentId !== null) {
      const parent = await this.taskRepo.findActiveById(projectId, parentId);
      if (!parent) {
        throw new HierarchyError(
          `Parent task "${parentId}" does not exist in project "${projectId}".`,
          'INVALID_PARENT',
          400
        );
      }
      if (parent.taskType === 'LEAF_TASK') {
        throw new HierarchyError(
          `Cannot add child task under LEAF_TASK "${parent.taskName}".`,
          'LEAF_CANNOT_HAVE_CHILDREN',
          400
        );
      }
      if (input.taskType === 'PHASE') {
        throw new HierarchyError(
          'PHASE tasks must be root-level tasks with parentId = null.',
          'INVALID_PHASE_PARENT',
          400
        );
      }
    }

    if (input.taskType !== 'LEAF_TASK' && (input.startDate != null || input.endDate != null)) {
      throw new ValidationError('Manual dates are only permitted on LEAF_TASK items. Parent dates are calculated from children.');
    }

    const startDate = input.startDate
      ? normalizeToCivilDate(input.startDate, project.timezone)
      : null;
    const endDate = input.endDate
      ? normalizeToCivilDate(input.endDate, project.timezone)
      : null;

    if (startDate && endDate && endDate < startDate) {
      throw new ValidationError('Task endDate cannot be earlier than startDate.');
    }

    const taskId = input.taskId?.trim() || generateId('task');
    return this.taskRepo.create(projectId, {
      taskId,
      parentId,
      taskName,
      taskType: input.taskType,
      startDate,
      endDate,
      status,
      activePercentage
    });
  }

  async updateTask(
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<TaskDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const allTasks = await this.taskRepo.findActiveByProjectId(projectId);
    const taskMap = new Map(allTasks.map((t) => [t.taskId, t]));
    const existing = taskMap.get(taskId);
    if (!existing) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }

    const nextTaskType = input.taskType ?? existing.taskType;
    if (!VALID_TASK_TYPES.has(nextTaskType)) {
      throw new ValidationError(`Invalid taskType "${String(nextTaskType)}".`);
    }

    if (nextTaskType !== existing.taskType) {
      const hasChildren = allTasks.some((t) => t.parentId === taskId);
      if (nextTaskType === 'LEAF_TASK' && hasChildren) {
        throw new HierarchyError(
          'Cannot convert a task with existing children into a LEAF_TASK.',
          'LEAF_CANNOT_HAVE_CHILDREN',
          400
        );
      }
    }

    if (
      nextTaskType !== 'LEAF_TASK' &&
      input.activePercentage !== undefined &&
      input.activePercentage !== null
    ) {
      throw new ValidationError(
        'Manual activePercentage updates are not allowed on parent tasks (PHASE or TASK_GROUP).'
      );
    }

    const nextParentId = input.parentId !== undefined ? input.parentId : existing.parentId;
    if (nextParentId !== null) {
      if (nextParentId === taskId) {
        throw new HierarchyError('A task cannot be its own parent.', 'CYCLE_DETECTED', 400);
      }
      if (nextTaskType === 'PHASE') {
        throw new HierarchyError(
          'PHASE tasks must remain root-level with parentId = null.',
          'INVALID_PHASE_PARENT',
          400
        );
      }
      const nextParent = taskMap.get(nextParentId);
      if (!nextParent) {
        throw new HierarchyError(
          `Parent task "${nextParentId}" does not exist in project "${projectId}".`,
          'INVALID_PARENT',
          400
        );
      }
      if (nextParent.taskType === 'LEAF_TASK') {
        throw new HierarchyError(
          `Cannot move task under LEAF_TASK "${nextParent.taskName}".`,
          'LEAF_CANNOT_HAVE_CHILDREN',
          400
        );
      }

      // Cycle prevention: walk up ancestors from nextParent
      let cursor: TaskDTO | undefined = nextParent;
      while (cursor && cursor.parentId !== null) {
        if (cursor.parentId === taskId) {
          throw new HierarchyError(
            'Moving task under one of its own descendants would create a cycle.',
            'CYCLE_DETECTED',
            400
          );
        }
        cursor = taskMap.get(cursor.parentId);
      }
    }

    const updatePayload: UpdateTaskInput = {};
    if (input.taskName !== undefined) {
      const trimmed = input.taskName.trim();
      if (!trimmed) {
        throw new ValidationError('taskName cannot be empty.');
      }
      updatePayload.taskName = trimmed;
    }
    if (input.parentId !== undefined) {
      updatePayload.parentId = nextParentId;
    }
    if (input.taskType !== undefined) {
      updatePayload.taskType = nextTaskType;
      if (nextTaskType !== 'LEAF_TASK') {
        updatePayload.activePercentage = null;
      }
    }
    if (input.status !== undefined) {
      if (!VALID_TASK_STATUSES.has(input.status)) {
        throw new ValidationError(`Invalid status "${String(input.status)}".`);
      }
      updatePayload.status = input.status;
    }
    if (input.activePercentage !== undefined && nextTaskType === 'LEAF_TASK') {
      updatePayload.activePercentage = validateActivePercentage(input.activePercentage);
    }

    if (nextTaskType !== 'LEAF_TASK') {
      if (input.startDate != null || input.endDate != null) {
        throw new ValidationError('Manual dates are only permitted on LEAF_TASK items. Parent dates are calculated from children.');
      }
      updatePayload.startDate = null;
      updatePayload.endDate = null;
    } else {
      const nextStartDate = input.startDate !== undefined
        ? (input.startDate ? normalizeToCivilDate(input.startDate, project.timezone) : null)
        : (existing.taskType === 'LEAF_TASK' ? existing.startDate : null);
      const nextEndDate = input.endDate !== undefined
        ? (input.endDate ? normalizeToCivilDate(input.endDate, project.timezone) : null)
        : (existing.taskType === 'LEAF_TASK' ? existing.endDate : null);

      if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
        throw new ValidationError('Task endDate cannot be earlier than startDate.');
      }
      if (input.startDate !== undefined || existing.taskType !== 'LEAF_TASK') {
        updatePayload.startDate = nextStartDate;
      }
      if (input.endDate !== undefined || existing.taskType !== 'LEAF_TASK') {
        updatePayload.endDate = nextEndDate;
      }
    }

    const updated = await this.taskRepo.update(projectId, taskId, updatePayload);
    if (!updated) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }
    if (updated.taskType !== 'LEAF_TASK') {
      const tasks = await this.listTasks(projectId);
      return tasks.find((task) => task.taskId === taskId) ?? updated;
    }
    return updated;
  }

  async updateLeafProgress(
    projectId: string,
    taskId: string,
    input: UpdateLeafProgressInput
  ): Promise<TaskDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const existing = await this.taskRepo.findActiveById(projectId, taskId);
    if (!existing) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }

    if (existing.taskType !== 'LEAF_TASK') {
      throw new ValidationError(
        `Cannot manually update progress on ${existing.taskType} "${existing.taskName}". Only LEAF_TASK items accept manual progress updates.`
      );
    }

    if (input.activePercentage === undefined && input.status === undefined) {
      throw new ValidationError('Provide activePercentage and/or status to update progress.');
    }

    const updatePayload: UpdateTaskInput = {};
    if (input.activePercentage !== undefined) {
      updatePayload.activePercentage = validateActivePercentage(input.activePercentage);
    }
    if (input.status !== undefined) {
      if (!VALID_TASK_STATUSES.has(input.status)) {
        throw new ValidationError(`Invalid status "${String(input.status)}".`);
      }
      updatePayload.status = input.status;
    }

    const updated = await this.taskRepo.update(projectId, taskId, updatePayload);
    if (!updated) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }
    return updated;
  }

  async deleteTask(projectId: string, taskId: string): Promise<{ deletedCount: number }> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const allTasks = await this.taskRepo.findActiveByProjectId(projectId);
    const target = allTasks.find((t) => t.taskId === taskId);
    if (!target) {
      throw new NotFoundError(`Task "${taskId}" was not found in project "${projectId}".`);
    }

    const childrenByParent = new Map<string, string[]>();
    for (const task of allTasks) {
      if (task.parentId !== null) {
        const children = childrenByParent.get(task.parentId) ?? [];
        children.push(task.taskId);
        childrenByParent.set(task.parentId, children);
      }
    }

    // BFS to collect target and all active descendants for cascading soft delete
    const toDelete: string[] = [];
    const queue: string[] = [taskId];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) {
        continue;
      }
      visited.add(current);
      toDelete.push(current);

      const children = childrenByParent.get(current) ?? [];
      for (const childId of children) {
        queue.push(childId);
      }
    }

    const deletedCount = await this.taskRepo.softDeleteMany(projectId, toDelete);
    return { deletedCount };
  }
}
