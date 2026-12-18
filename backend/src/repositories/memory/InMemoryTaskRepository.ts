import { CreateTaskInput, TaskDTO, UpdateTaskInput } from '../../types/domain';
import { ITaskRepository } from '../interfaces';

export class InMemoryTaskRepository implements ITaskRepository {
  private readonly store = new Map<string, TaskDTO>();

  async findActiveByProjectId(projectId: string): Promise<TaskDTO[]> {
    return Array.from(this.store.values())
      .filter((t) => t.projectId === projectId && !t.isDeleted)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.taskId.localeCompare(b.taskId))
      .map((t) => ({ ...t }));
  }

  async findActiveByProjectIds(projectIds: string[]): Promise<TaskDTO[]> {
    const set = new Set(projectIds);
    return Array.from(this.store.values())
      .filter((t) => set.has(t.projectId) && !t.isDeleted)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.taskId.localeCompare(b.taskId))
      .map((t) => ({ ...t }));
  }

  async findActiveById(projectId: string, taskId: string): Promise<TaskDTO | null> {
    const task = this.store.get(taskId);
    if (!task || task.projectId !== projectId || task.isDeleted) {
      return null;
    }
    return { ...task };
  }

  async create(projectId: string, input: CreateTaskInput & { taskId: string }): Promise<TaskDTO> {
    const now = new Date().toISOString();
    const record: TaskDTO = {
      taskId: input.taskId,
      projectId,
      parentId: input.parentId ?? null,
      taskName: input.taskName.trim(),
      taskType: input.taskType,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      status: input.status ?? 'NOT_STARTED',
      activePercentage: input.activePercentage ?? null,
      manualPercentage: input.manualPercentage ?? null,
      isDeleted: false,
      createdAt: now,
      updatedAt: now
    };
    this.store.set(record.taskId, record);
    return { ...record };
  }

  async createMany(
    projectId: string,
    inputs: Array<CreateTaskInput & { taskId: string }>
  ): Promise<TaskDTO[]> {
    const created: TaskDTO[] = [];
    for (const input of inputs) {
      created.push(await this.create(projectId, input));
    }
    return created;
  }

  async update(
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<TaskDTO | null> {
    const existing = this.store.get(taskId);
    if (!existing || existing.projectId !== projectId || existing.isDeleted) {
      return null;
    }

    const updated: TaskDTO = {
      ...existing,
      parentId: input.parentId !== undefined ? input.parentId : existing.parentId,
      taskName: input.taskName !== undefined ? input.taskName.trim() : existing.taskName,
      taskType: input.taskType !== undefined ? input.taskType : existing.taskType,
      startDate: input.startDate !== undefined ? input.startDate : existing.startDate,
      endDate: input.endDate !== undefined ? input.endDate : existing.endDate,
      status: input.status !== undefined ? input.status : existing.status,
      activePercentage:
        input.activePercentage !== undefined ? input.activePercentage : existing.activePercentage,
      manualPercentage:
        input.manualPercentage !== undefined ? input.manualPercentage : existing.manualPercentage,
      updatedAt: new Date().toISOString()
    };
    this.store.set(taskId, updated);
    return { ...updated };
  }

  async softDeleteMany(projectId: string, taskIds: string[]): Promise<number> {
    const ids = new Set(taskIds);
    const now = new Date().toISOString();
    let count = 0;
    for (const [key, task] of this.store.entries()) {
      if (task.projectId === projectId && ids.has(task.taskId) && !task.isDeleted) {
        this.store.set(key, { ...task, isDeleted: true, updatedAt: now });
        count += 1;
      }
    }
    return count;
  }

  async softDeleteByProjectId(projectId: string): Promise<number> {
    const now = new Date().toISOString();
    let count = 0;
    for (const [key, task] of this.store.entries()) {
      if (task.projectId === projectId && !task.isDeleted) {
        this.store.set(key, { ...task, isDeleted: true, updatedAt: now });
        count += 1;
      }
    }
    return count;
  }

  clear(): void {
    this.store.clear();
  }
}
