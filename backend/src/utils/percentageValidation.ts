import {
  PercentageValidationMode,
  ProjectDTO,
  TaskDTO
} from '../types/domain';
import { ConflictError, ValidationError } from './errors';
import { buildProjectHierarchy } from './hierarchyAggregation';
import {
  distributeProjectAllocations,
  validateManualPercentage
} from './percentageDistribution';

export function assertAllocationEditable(project: ProjectDTO): void {
  if (project.calculationMethod === 'MILESTONE_BASED' && project.isAllocationFinalized) {
    throw new ConflictError(
      'Milestone allocation is finalized. Reopen the allocation baseline before adding, deleting, moving, or re-weighting tasks.'
    );
  }
}

export function assertValidMilestoneMutation(
  projectId: string,
  tasks: readonly TaskDTO[],
  mode: PercentageValidationMode
): void {
  for (const task of tasks) {
    validateManualPercentage(task.manualPercentage, mode);
  }

  const { roots } = buildProjectHierarchy(projectId, tasks);
  const distribution = distributeProjectAllocations(roots, mode, false, null);

  if (mode === 'STRICT' && distribution.summary.errors.length > 0) {
    throw new ValidationError(distribution.summary.errors[0], {
      errors: distribution.summary.errors
    });
  }
}

export function assertReadyForFinalization(
  project: ProjectDTO,
  tasks: readonly TaskDTO[]
): void {
  if (project.calculationMethod !== 'MILESTONE_BASED') {
    throw new ValidationError(
      'Allocation finalization is only applicable to MILESTONE_BASED projects.'
    );
  }

  const { roots } = buildProjectHierarchy(project.projectId, tasks);
  const distribution = distributeProjectAllocations(
    roots,
    project.percentageValidationMode,
    project.isAllocationFinalized,
    project.allocationFinalizedAt
  );

  if (!distribution.summary.isValidForFinalization) {
    const reasons = [
      ...distribution.summary.errors,
      ...distribution.summary.warnings
    ];
    throw new ValidationError(
      reasons[0] || 'Milestone allocation is incomplete or invalid and cannot be finalized.',
      {
        errors: distribution.summary.errors,
        warnings: distribution.summary.warnings
      }
    );
  }
}
