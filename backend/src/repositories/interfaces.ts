import {
  CreateProjectInput,
  CreateTaskInput,
  ProjectCalendarDTO,
  ProjectDTO,
  TaskDTO,
  UpdateCalendarInput,
  UpdateProjectInput,
  UpdateTaskInput
} from '../types/domain';

export interface IProjectRepository {
  findAllActive(search?: string): Promise<ProjectDTO[]>;
  findActiveById(projectId: string): Promise<ProjectDTO | null>;
  countAllIncludingDeleted(): Promise<number>;
  create(input: CreateProjectInput & { projectId: string }): Promise<ProjectDTO>;
  update(projectId: string, input: UpdateProjectInput): Promise<ProjectDTO | null>;
  softDelete(projectId: string): Promise<boolean>;
}

export interface ITaskRepository {
  findActiveByProjectId(projectId: string): Promise<TaskDTO[]>;
  findActiveByProjectIds(projectIds: string[]): Promise<TaskDTO[]>;
  findActiveById(projectId: string, taskId: string): Promise<TaskDTO | null>;
  create(projectId: string, input: CreateTaskInput & { taskId: string }): Promise<TaskDTO>;
  createMany(projectId: string, inputs: Array<CreateTaskInput & { taskId: string }>): Promise<TaskDTO[]>;
  update(projectId: string, taskId: string, input: UpdateTaskInput): Promise<TaskDTO | null>;
  softDeleteMany(projectId: string, taskIds: string[]): Promise<number>;
  softDeleteByProjectId(projectId: string): Promise<number>;
}

export interface ICalendarRepository {
  findByProjectId(projectId: string): Promise<ProjectCalendarDTO | null>;
  findByProjectIds(projectIds: string[]): Promise<ProjectCalendarDTO[]>;
  upsert(projectId: string, input: Required<UpdateCalendarInput>): Promise<ProjectCalendarDTO>;
}
