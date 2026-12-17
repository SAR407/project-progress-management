import { ProjectModel } from '../../models/Project.model';
import {
  CalculationMethod,
  CreateProjectInput,
  PercentageValidationMode,
  ProjectDTO,
  UpdateProjectInput
} from '../../types/domain';
import { civilDateToUtcDate, utcDateToCivilDate } from '../../utils/dateCalendar';
import { IProjectRepository } from '../interfaces';

const PROJECT_PROJECTION =
  '-_id projectId projectName description timezone calculationMethod percentageValidationMode isAllocationFinalized allocationFinalizedAt startDate endDate isDeleted createdAt updatedAt';

interface LeanProjectRecord {
  projectId: string;
  projectName: string;
  description: string;
  timezone: string;
  calculationMethod?: CalculationMethod;
  percentageValidationMode?: PercentageValidationMode;
  isAllocationFinalized?: boolean;
  allocationFinalizedAt?: Date | null;
  startDate: Date | null;
  endDate: Date | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function mapProject(doc: LeanProjectRecord): ProjectDTO {
  return {
    projectId: doc.projectId,
    projectName: doc.projectName,
    description: doc.description || '',
    timezone: doc.timezone,
    calculationMethod: doc.calculationMethod ?? 'DURATION_BASED',
    percentageValidationMode: doc.percentageValidationMode ?? 'STRICT',
    isAllocationFinalized: doc.isAllocationFinalized ?? false,
    allocationFinalizedAt: doc.allocationFinalizedAt
      ? doc.allocationFinalizedAt.toISOString()
      : null,
    startDate: utcDateToCivilDate(doc.startDate),
    endDate: utcDateToCivilDate(doc.endDate),
    isDeleted: doc.isDeleted,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString()
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class MongoProjectRepository implements IProjectRepository {
  async findAllActive(search?: string): Promise<ProjectDTO[]> {
    const query: Record<string, unknown> = { isDeleted: false };
    const trimmed = search?.trim();
    if (trimmed) {
      const regex = new RegExp(escapeRegExp(trimmed), 'i');
      query.$or = [{ projectName: regex }, { description: regex }];
    }

    const docs = await ProjectModel.find(query)
      .select(PROJECT_PROJECTION)
      .sort({ updatedAt: -1 })
      .lean<LeanProjectRecord[]>();

    return docs.map(mapProject);
  }

  async findActiveById(projectId: string): Promise<ProjectDTO | null> {
    const doc = await ProjectModel.findOne({ projectId, isDeleted: false })
      .select(PROJECT_PROJECTION)
      .lean<LeanProjectRecord | null>();

    return doc ? mapProject(doc) : null;
  }

  async countAllIncludingDeleted(): Promise<number> {
    return ProjectModel.countDocuments({});
  }

  async create(input: CreateProjectInput & { projectId: string }): Promise<ProjectDTO> {
    const created = await ProjectModel.create({
      projectId: input.projectId,
      projectName: input.projectName.trim(),
      description: input.description?.trim() ?? '',
      timezone: input.timezone ?? 'UTC',
      calculationMethod: input.calculationMethod ?? 'DURATION_BASED',
      percentageValidationMode: input.percentageValidationMode ?? 'STRICT',
      isAllocationFinalized: false,
      allocationFinalizedAt: null,
      startDate: input.startDate ? civilDateToUtcDate(input.startDate) : null,
      endDate: input.endDate ? civilDateToUtcDate(input.endDate) : null,
      isDeleted: false
    });

    return mapProject(created.toObject() as LeanProjectRecord);
  }

  async update(projectId: string, input: UpdateProjectInput): Promise<ProjectDTO | null> {
    const updatePayload: Record<string, unknown> = {};
    if (input.projectName !== undefined) {
      updatePayload.projectName = input.projectName.trim();
    }
    if (input.description !== undefined) {
      updatePayload.description = input.description.trim();
    }
    if (input.timezone !== undefined) {
      updatePayload.timezone = input.timezone;
    }
    if (input.percentageValidationMode !== undefined) {
      updatePayload.percentageValidationMode = input.percentageValidationMode;
    }
    if (input.isAllocationFinalized !== undefined) {
      updatePayload.isAllocationFinalized = input.isAllocationFinalized;
    }
    if (input.allocationFinalizedAt !== undefined) {
      updatePayload.allocationFinalizedAt = input.allocationFinalizedAt
        ? new Date(input.allocationFinalizedAt)
        : null;
    }
    if (input.startDate !== undefined) {
      updatePayload.startDate = input.startDate ? civilDateToUtcDate(input.startDate) : null;
    }
    if (input.endDate !== undefined) {
      updatePayload.endDate = input.endDate ? civilDateToUtcDate(input.endDate) : null;
    }

    const updated = await ProjectModel.findOneAndUpdate(
      { projectId, isDeleted: false },
      { $set: updatePayload },
      { new: true, runValidators: true }
    )
      .select(PROJECT_PROJECTION)
      .lean<LeanProjectRecord | null>();

    return updated ? mapProject(updated) : null;
  }

  async softDelete(projectId: string): Promise<boolean> {
    const result = await ProjectModel.updateOne(
      { projectId, isDeleted: false },
      { $set: { isDeleted: true } }
    );
    return result.matchedCount > 0;
  }
}
