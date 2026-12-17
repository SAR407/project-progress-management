import {
  CreateProjectInput,
  ProjectDTO,
  UpdateProjectInput
} from '../../types/domain';
import { IProjectRepository } from '../interfaces';

export class InMemoryProjectRepository implements IProjectRepository {
  private readonly store = new Map<string, ProjectDTO>();

  async findAllActive(search?: string): Promise<ProjectDTO[]> {
    const trimmed = search?.trim().toLowerCase();
    const list = Array.from(this.store.values()).filter((p) => {
      if (p.isDeleted) {
        return false;
      }
      if (!trimmed) {
        return true;
      }
      return (
        p.projectName.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed)
      );
    });

    return list
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((p) => ({ ...p }));
  }

  async findActiveById(projectId: string): Promise<ProjectDTO | null> {
    const item = this.store.get(projectId);
    if (!item || item.isDeleted) {
      return null;
    }
    return { ...item };
  }

  async countAllIncludingDeleted(): Promise<number> {
    return this.store.size;
  }

  async create(input: CreateProjectInput & { projectId: string }): Promise<ProjectDTO> {
    const now = new Date().toISOString();
    const record: ProjectDTO = {
      projectId: input.projectId,
      projectName: input.projectName.trim(),
      description: input.description?.trim() ?? '',
      timezone: input.timezone ?? 'UTC',
      calculationMethod: input.calculationMethod ?? 'DURATION_BASED',
      percentageValidationMode: input.percentageValidationMode ?? 'STRICT',
      isAllocationFinalized: false,
      allocationFinalizedAt: null,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      isDeleted: false,
      createdAt: now,
      updatedAt: now
    };
    this.store.set(record.projectId, record);
    return { ...record };
  }

  async update(projectId: string, input: UpdateProjectInput): Promise<ProjectDTO | null> {
    const existing = this.store.get(projectId);
    if (!existing || existing.isDeleted) {
      return null;
    }

    const updated: ProjectDTO = {
      ...existing,
      projectName:
        input.projectName !== undefined ? input.projectName.trim() : existing.projectName,
      description:
        input.description !== undefined ? input.description.trim() : existing.description,
      timezone: input.timezone !== undefined ? input.timezone : existing.timezone,
      percentageValidationMode:
        input.percentageValidationMode !== undefined
          ? input.percentageValidationMode
          : existing.percentageValidationMode,
      isAllocationFinalized:
        input.isAllocationFinalized !== undefined
          ? input.isAllocationFinalized
          : existing.isAllocationFinalized,
      allocationFinalizedAt:
        input.allocationFinalizedAt !== undefined
          ? input.allocationFinalizedAt
          : existing.allocationFinalizedAt,
      startDate: input.startDate !== undefined ? input.startDate : existing.startDate,
      endDate: input.endDate !== undefined ? input.endDate : existing.endDate,
      updatedAt: new Date().toISOString()
    };
    this.store.set(projectId, updated);
    return { ...updated };
  }

  async softDelete(projectId: string): Promise<boolean> {
    const existing = this.store.get(projectId);
    if (!existing || existing.isDeleted) {
      return false;
    }
    this.store.set(projectId, {
      ...existing,
      isDeleted: true,
      updatedAt: new Date().toISOString()
    });
    return true;
  }

  clear(): void {
    this.store.clear();
  }
}
