import { TaskModel } from '../../models/Task.model';
import {
  CreateTaskInput,
  TaskDTO,
  TaskStatus,
  TaskType,
  UpdateTaskInput
} from '../../types/domain';
import { civilDateToUtcDate, utcDateToCivilDate } from '../../utils/dateCalendar';
import { ITaskRepository } from '../interfaces';

const TASK_PROJECTION =
  '-_id taskId projectId parentId taskName taskType startDate endDate status activePercentage manualPercentage isDeleted createdAt updatedAt';

interface LeanTaskRecord {
  taskId: string;
  projectId: string;
  parentId: string | null;
  taskName: string;
  taskType: TaskType;
  startDate: Date | null;
  endDate: Date | null;
  status: TaskStatus;
  activePercentage: number | null;
  manualPercentage?: number | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function mapTask(doc: LeanTaskRecord): TaskDTO {
  return {
    taskId: doc.taskId,
    projectId: doc.projectId,
    parentId: doc.parentId ?? null,
    taskName: doc.taskName,
    taskType: doc.taskType,
    startDate: utcDateToCivilDate(doc.startDate),
    endDate: utcDateToCivilDate(doc.endDate),
    status: doc.status,
    activePercentage: doc.activePercentage ?? null,
    manualPercentage: doc.manualPercentage ?? null,
    isDeleted: doc.isDeleted,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString()
  };
}

export class MongoTaskRepository implements ITaskRepository {
  async findActiveByProjectId(projectId: string): Promise<TaskDTO[]> {
    const docs = await TaskModel.find({ projectId, isDeleted: false })
      .select(TASK_PROJECTION)
      .sort({ createdAt: 1, taskId: 1 })
      .lean<LeanTaskRecord[]>();

    return docs.map(mapTask);
  }

  async findActiveByProjectIds(projectIds: string[]): Promise<TaskDTO[]> {
    if (projectIds.length === 0) {
      return [];
    }
    const docs = await TaskModel.find({
      projectId: { $in: projectIds },
      isDeleted: false
    })
      .select(TASK_PROJECTION)
      .sort({ createdAt: 1, taskId: 1 })
      .lean<LeanTaskRecord[]>();

    return docs.map(mapTask);
  }

  async findActiveById(projectId: string, taskId: string): Promise<TaskDTO | null> {
    const doc = await TaskModel.findOne({ projectId, taskId, isDeleted: false })
      .select(TASK_PROJECTION)
      .lean<LeanTaskRecord | null>();

    return doc ? mapTask(doc) : null;
  }

  async create(projectId: string, input: CreateTaskInput & { taskId: string }): Promise<TaskDTO> {
    const created = await TaskModel.create({
      taskId: input.taskId,
      projectId,
      parentId: input.parentId ?? null,
      taskName: input.taskName.trim(),
      taskType: input.taskType,
      startDate: input.startDate ? civilDateToUtcDate(input.startDate) : null,
      endDate: input.endDate ? civilDateToUtcDate(input.endDate) : null,
      status: input.status ?? 'NOT_STARTED',
      activePercentage: input.activePercentage ?? null,
      manualPercentage: input.manualPercentage ?? null,
      isDeleted: false
    });

    return mapTask(created.toObject() as LeanTaskRecord);
  }

  async createMany(
    projectId: string,
    inputs: Array<CreateTaskInput & { taskId: string }>
  ): Promise<TaskDTO[]> {
    if (inputs.length === 0) {
      return [];
    }
    const payload = inputs.map((input) => ({
      taskId: input.taskId,
      projectId,
      parentId: input.parentId ?? null,
      taskName: input.taskName.trim(),
      taskType: input.taskType,
      startDate: input.startDate ? civilDateToUtcDate(input.startDate) : null,
      endDate: input.endDate ? civilDateToUtcDate(input.endDate) : null,
      status: input.status ?? 'NOT_STARTED',
      activePercentage: input.activePercentage ?? null,
      manualPercentage: input.manualPercentage ?? null,
      isDeleted: false
    }));

    const inserted = await TaskModel.insertMany(payload);
    return inserted.map((doc) => mapTask(doc.toObject() as LeanTaskRecord));
  }

  async update(
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<TaskDTO | null> {
    const updatePayload: Record<string, unknown> = {};
    if (input.parentId !== undefined) {
      updatePayload.parentId = input.parentId;
    }
    if (input.taskName !== undefined) {
      updatePayload.taskName = input.taskName.trim();
    }
    if (input.taskType !== undefined) {
      updatePayload.taskType = input.taskType;
    }
    if (input.startDate !== undefined) {
      updatePayload.startDate = input.startDate ? civilDateToUtcDate(input.startDate) : null;
    }
    if (input.endDate !== undefined) {
      updatePayload.endDate = input.endDate ? civilDateToUtcDate(input.endDate) : null;
    }
    if (input.status !== undefined) {
      updatePayload.status = input.status;
    }
    if (input.activePercentage !== undefined) {
      updatePayload.activePercentage = input.activePercentage;
    }
    if (input.manualPercentage !== undefined) {
      updatePayload.manualPercentage = input.manualPercentage;
    }

    const updated = await TaskModel.findOneAndUpdate(
      { projectId, taskId, isDeleted: false },
      { $set: updatePayload },
      { new: true, runValidators: true }
    )
      .select(TASK_PROJECTION)
      .lean<LeanTaskRecord | null>();

    return updated ? mapTask(updated) : null;
  }

  async softDeleteMany(projectId: string, taskIds: string[]): Promise<number> {
    if (taskIds.length === 0) {
      return 0;
    }
    const result = await TaskModel.updateMany(
      { projectId, taskId: { $in: taskIds }, isDeleted: false },
      { $set: { isDeleted: true } }
    );
    return result.modifiedCount;
  }

  async softDeleteByProjectId(projectId: string): Promise<number> {
    const result = await TaskModel.updateMany(
      { projectId, isDeleted: false },
      { $set: { isDeleted: true } }
    );
    return result.modifiedCount;
  }
}
