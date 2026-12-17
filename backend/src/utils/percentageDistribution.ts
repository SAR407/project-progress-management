import {
  AllocationStatus,
  PercentageSource,
  PercentageValidationMode,
  TaskDTO
} from '../types/domain';
import { MilestoneAllocationSummary } from '../types/progress';
import { InvalidProgressError } from './errors';
import type { HierarchyTreeNode } from './hierarchyAggregation';

export const ALLOCATION_EPSILON = 1e-6;
export const TOTAL_PROJECT_ALLOCATION = 100;

export interface DistributedNodeAllocation {
  taskId: string;
  manualPercentage: number | null;
  rawEffectivePercentage: number;
  displayEffectivePercentage: number;
  percentageSource: Exclude<PercentageSource, 'DURATION_BASED'>;
  allocationStatus: Exclude<AllocationStatus, 'NOT_APPLICABLE'>;
  allocationWarning: string | null;
  isProvisional: boolean;
}

export interface ProjectAllocationDistributionResult {
  nodeAllocations: Map<string, DistributedNodeAllocation>;
  summary: MilestoneAllocationSummary;
}

export function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function validateManualPercentage(
  value: number | null | undefined,
  mode: PercentageValidationMode = 'STRICT'
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidProgressError(
      `Invalid manualPercentage "${String(value)}": must be a finite number or null.`
    );
  }
  if (value < 0) {
    throw new InvalidProgressError(
      `Invalid manualPercentage "${value}": cannot be negative.`
    );
  }
  if (mode !== 'FLEXIBLE' && value > 100) {
    throw new InvalidProgressError(
      `Invalid manualPercentage "${value}": must be between 0 and 100 in ${mode} mode.`
    );
  }
  return value;
}

/**
 * Deterministically rounds sibling raw allocations to 2 decimal places so that
 * adjustable (AUTO / NORMALIZED) siblings sum cleanly to the displayed parent
 * allocation without mutating original exact MANUAL percentages.
 */
export function distributeSiblingRoundingRemainder(
  rawValues: readonly number[],
  sources: ReadonlyArray<Exclude<PercentageSource, 'DURATION_BASED'>>,
  targetTotal: number,
  allowAdjustment: boolean
): number[] {
  const rounded = rawValues.map((v) => round2(v));
  if (!allowAdjustment || rawValues.length === 0) {
    return rounded;
  }

  const targetCents = Math.round(round2(targetTotal) * 100);
  const currentCents = rounded.reduce((sum, v) => sum + Math.round(v * 100), 0);
  const diffCents = targetCents - currentCents;

  if (diffCents === 0) {
    return rounded;
  }

  // Prefer adjusting AUTO children first; fall back to NORMALIZED children.
  // Never alter explicit MANUAL values.
  let adjustableIndices = sources
    .map((src, idx) => (src === 'AUTO' ? idx : -1))
    .filter((idx) => idx >= 0);

  if (adjustableIndices.length === 0) {
    adjustableIndices = sources
      .map((src, idx) => (src === 'NORMALIZED' ? idx : -1))
      .filter((idx) => idx >= 0);
  }

  if (adjustableIndices.length === 0) {
    return rounded;
  }

  const flooredCents = rawValues.map((v) => Math.floor(v * 100 + 1e-9));
  const nonAdjustableCents = rounded.reduce(
    (sum, v, idx) => (adjustableIndices.includes(idx) ? sum : sum + Math.round(v * 100)),
    0
  );

  const remainingCentsForAdjustable = targetCents - nonAdjustableCents;
  const adjustableFlooredSum = adjustableIndices.reduce(
    (sum, idx) => sum + flooredCents[idx],
    0
  );
  const centsToDistribute = remainingCentsForAdjustable - adjustableFlooredSum;

  if (centsToDistribute < 0 || centsToDistribute > adjustableIndices.length) {
    return rounded;
  }

  const resultCents = rounded.map((v) => Math.round(v * 100));
  for (const idx of adjustableIndices) {
    resultCents[idx] = flooredCents[idx];
  }

  // Sort by largest fractional remainder descending, breaking ties toward later
  // siblings in stable order so e.g. 25 / 3 => [8.33, 8.33, 8.34].
  const ranked = [...adjustableIndices].sort((a, b) => {
    const remA = rawValues[a] * 100 - flooredCents[a];
    const remB = rawValues[b] * 100 - flooredCents[b];
    if (Math.abs(remB - remA) > 1e-9) {
      return remB - remA;
    }
    return b - a;
  });

  for (let i = 0; i < centsToDistribute; i += 1) {
    resultCents[ranked[i]] += 1;
  }

  return resultCents.map((cents) => cents / 100);
}

interface SiblingDistributionOutcome {
  rawEffective: number[];
  displayEffective: number[];
  sources: Array<Exclude<PercentageSource, 'DURATION_BASED'>>;
  groupStatus: Exclude<AllocationStatus, 'NOT_APPLICABLE'>;
  groupWarning: string | null;
  groupError: string | null;
  unallocated: number;
  excess: number;
  isProvisional: boolean;
}

function distributeSiblingGroup(
  children: readonly TaskDTO[],
  parentLabel: string,
  parentEffective: number,
  mode: PercentageValidationMode
): SiblingDistributionOutcome {
  const manualIndices: number[] = [];
  const autoIndices: number[] = [];

  for (let i = 0; i < children.length; i += 1) {
    const val = children[i].manualPercentage;
    if (val !== null && val !== undefined) {
      validateManualPercentage(val, mode);
      manualIndices.push(i);
    } else {
      autoIndices.push(i);
    }
  }

  const manualSum = manualIndices.reduce(
    (sum, idx) => sum + (children[idx].manualPercentage as number),
    0
  );

  const rawEffective = new Array<number>(children.length).fill(0);
  const sources = new Array<Exclude<PercentageSource, 'DURATION_BASED'>>(children.length).fill(
    'AUTO'
  );

  let groupStatus: Exclude<AllocationStatus, 'NOT_APPLICABLE'> = 'VALID';
  let groupWarning: string | null = null;
  let groupError: string | null = null;
  let unallocated = 0;
  let excess = 0;
  let isProvisional = false;
  let shouldMatchParentTotal = true;

  if (mode === 'STRICT') {
    if (manualSum > parentEffective + ALLOCATION_EPSILON) {
      for (const idx of manualIndices) {
        rawEffective[idx] = children[idx].manualPercentage as number;
        sources[idx] = 'MANUAL';
      }
      for (const idx of autoIndices) {
        rawEffective[idx] = 0;
        sources[idx] = 'AUTO';
      }
      excess = manualSum - parentEffective;
      groupStatus = 'OVER_ALLOCATED';
      groupError = `${parentLabel}: manual child allocations (${round2(manualSum)}%) exceed parent allocation (${round2(parentEffective)}%) by ${round2(excess)}%.`;
      isProvisional = true;
      shouldMatchParentTotal = false;
    } else if (autoIndices.length > 0) {
      const remaining = Math.max(0, parentEffective - manualSum);
      const autoShare = remaining / autoIndices.length;
      for (const idx of manualIndices) {
        rawEffective[idx] = children[idx].manualPercentage as number;
        sources[idx] = 'MANUAL';
      }
      for (const idx of autoIndices) {
        rawEffective[idx] = autoShare;
        sources[idx] = 'AUTO';
      }
      groupStatus = 'VALID';
    } else {
      for (const idx of manualIndices) {
        rawEffective[idx] = children[idx].manualPercentage as number;
        sources[idx] = 'MANUAL';
      }
      if (manualSum < parentEffective - ALLOCATION_EPSILON) {
        unallocated = parentEffective - manualSum;
        groupStatus = 'INCOMPLETE';
        groupWarning = `${parentLabel}: ${round2(unallocated)}% remains unallocated (${round2(manualSum)}% of ${round2(parentEffective)}% assigned).`;
        isProvisional = true;
        shouldMatchParentTotal = false;
      } else {
        groupStatus = 'VALID';
      }
    }
  } else if (mode === 'NORMALIZATION') {
    if (autoIndices.length === 0) {
      if (parentEffective <= ALLOCATION_EPSILON) {
        const anyNonZero = manualSum > ALLOCATION_EPSILON;
        for (const idx of manualIndices) {
          rawEffective[idx] = 0;
          sources[idx] = anyNonZero ? 'NORMALIZED' : 'MANUAL';
        }
        groupStatus = anyNonZero ? 'NORMALIZED' : 'VALID';
        if (anyNonZero) {
          groupWarning = `${parentLabel}: manual allocations normalized to 0% because parent effective allocation is 0%.`;
        }
      } else if (manualSum <= ALLOCATION_EPSILON) {
        for (const idx of manualIndices) {
          rawEffective[idx] = 0;
          sources[idx] = 'MANUAL';
        }
        unallocated = parentEffective;
        groupStatus = 'INVALID';
        groupError = `${parentLabel}: all manual allocations are 0% while parent allocation is ${round2(parentEffective)}%; cannot normalize without division by zero.`;
        isProvisional = true;
        shouldMatchParentTotal = false;
      } else if (Math.abs(manualSum - parentEffective) <= ALLOCATION_EPSILON) {
        for (const idx of manualIndices) {
          rawEffective[idx] = children[idx].manualPercentage as number;
          sources[idx] = 'MANUAL';
        }
        groupStatus = 'VALID';
      } else {
        for (const idx of manualIndices) {
          const orig = children[idx].manualPercentage as number;
          rawEffective[idx] = (orig / manualSum) * parentEffective;
          sources[idx] = 'NORMALIZED';
        }
        groupStatus = 'NORMALIZED';
        groupWarning = `${parentLabel}: manual allocations totaling ${round2(manualSum)}% were normalized to ${round2(parentEffective)}%.`;
      }
    } else if (manualSum <= parentEffective + ALLOCATION_EPSILON) {
      const remaining = Math.max(0, parentEffective - manualSum);
      const autoShare = remaining / autoIndices.length;
      for (const idx of manualIndices) {
        rawEffective[idx] = children[idx].manualPercentage as number;
        sources[idx] = 'MANUAL';
      }
      for (const idx of autoIndices) {
        rawEffective[idx] = autoShare;
        sources[idx] = 'AUTO';
      }
      groupStatus = 'VALID';
    } else {
      // Mixed manual + automatic where manual total exceeds parent allocation:
      // normalize manual children to fit parent allocation and assign 0 to auto children.
      for (const idx of manualIndices) {
        const orig = children[idx].manualPercentage as number;
        rawEffective[idx] =
          parentEffective <= ALLOCATION_EPSILON || manualSum <= ALLOCATION_EPSILON
            ? 0
            : (orig / manualSum) * parentEffective;
        sources[idx] = 'NORMALIZED';
      }
      for (const idx of autoIndices) {
        rawEffective[idx] = 0;
        sources[idx] = 'AUTO';
      }
      groupStatus = 'NORMALIZED';
      groupWarning = `${parentLabel}: manual allocations (${round2(manualSum)}%) exceeded ${round2(parentEffective)}% and were normalized; automatic siblings received 0%.`;
    }
  } else {
    // FLEXIBLE mode
    for (const idx of manualIndices) {
      rawEffective[idx] = children[idx].manualPercentage as number;
      sources[idx] = 'MANUAL';
    }

    const remaining = parentEffective - manualSum;
    if (autoIndices.length > 0) {
      const autoShare = remaining > ALLOCATION_EPSILON ? remaining / autoIndices.length : 0;
      for (const idx of autoIndices) {
        rawEffective[idx] = autoShare;
        sources[idx] = 'AUTO';
      }
    }

    if (manualSum > parentEffective + ALLOCATION_EPSILON) {
      excess = manualSum - parentEffective;
      groupStatus = 'OVER_ALLOCATED';
      groupWarning = `${parentLabel}: over-allocated by ${round2(excess)}% (${round2(manualSum)}% vs ${round2(parentEffective)}%). Results are provisional.`;
      isProvisional = true;
      shouldMatchParentTotal = false;
    } else if (autoIndices.length === 0 && manualSum < parentEffective - ALLOCATION_EPSILON) {
      unallocated = parentEffective - manualSum;
      groupStatus = 'INCOMPLETE';
      groupWarning = `${parentLabel}: under-allocated by ${round2(unallocated)}% (${round2(manualSum)}% of ${round2(parentEffective)}%). Results are provisional.`;
      isProvisional = true;
      shouldMatchParentTotal = false;
    } else {
      groupStatus = 'VALID';
    }
  }

  const displayEffective = distributeSiblingRoundingRemainder(
    rawEffective,
    sources,
    parentEffective,
    shouldMatchParentTotal
  );

  return {
    rawEffective,
    displayEffective,
    sources,
    groupStatus,
    groupWarning,
    groupError,
    unallocated,
    excess,
    isProvisional
  };
}

export function distributeProjectAllocations(
  roots: readonly HierarchyTreeNode[],
  mode: PercentageValidationMode = 'STRICT',
  isFinalized = false,
  finalizedAt: string | null = null
): ProjectAllocationDistributionResult {
  const nodeAllocations = new Map<string, DistributedNodeAllocation>();
  const warnings: string[] = [];
  const errors: string[] = [];

  if (roots.length === 0) {
    warnings.push('Project has no root tasks yet; 100% remains unallocated.');
    return {
      nodeAllocations,
      summary: {
        totalAllocation: TOTAL_PROJECT_ALLOCATION,
        allocatedPercentage: 0,
        unallocatedPercentage: TOTAL_PROJECT_ALLOCATION,
        excessAllocation: 0,
        isValid: false,
        isValidForFinalization: false,
        isProvisional: true,
        isFinalized,
        finalizedAt,
        warnings,
        errors
      }
    };
  }

  const processChildren = (
    nodes: readonly HierarchyTreeNode[],
    parentLabel: string,
    parentEffective: number
  ): SiblingDistributionOutcome | null => {
    if (nodes.length === 0) {
      return null;
    }

    const childTasks = nodes.map((n) => n.task);
    const outcome = distributeSiblingGroup(
      childTasks,
      parentLabel,
      parentEffective,
      mode
    );

    if (outcome.groupWarning) {
      warnings.push(outcome.groupWarning);
    }
    if (outcome.groupError) {
      errors.push(outcome.groupError);
    }

    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const rawEff = outcome.rawEffective[i];
      const dispEff = outcome.displayEffective[i];

      let nodeStatus = outcome.groupStatus;
      let nodeWarning = outcome.groupWarning ?? outcome.groupError;
      let nodeProvisional = outcome.isProvisional;

      if (node.task.taskType !== 'LEAF_TASK' && node.children.length === 0 && rawEff > ALLOCATION_EPSILON) {
        warnings.push(`"${node.task.taskName}" has ${round2(rawEff)}% allocation with no child tasks.`);
        if (mode === 'STRICT' || mode === 'FLEXIBLE') {
          nodeProvisional = true;
          if (nodeStatus === 'VALID') {
            nodeStatus = 'INCOMPLETE';
            nodeWarning = `Empty parent "${node.task.taskName}" has ${round2(rawEff)}% unallocated among children.`;
          }
        }
      }

      nodeAllocations.set(node.task.taskId, {
        taskId: node.task.taskId,
        manualPercentage: node.task.manualPercentage ?? null,
        rawEffectivePercentage: rawEff,
        displayEffectivePercentage: dispEff,
        percentageSource: outcome.sources[i],
        allocationStatus: nodeStatus,
        allocationWarning: nodeWarning,
        isProvisional: nodeProvisional
      });

      if (node.children.length > 0) {
        processChildren(node.children, `"${node.task.taskName}"`, rawEff);
      }
    }

    return outcome;
  };

  const rootOutcome = processChildren(roots, 'Project Root', TOTAL_PROJECT_ALLOCATION);
  const rootRawSum = rootOutcome
    ? rootOutcome.rawEffective.reduce((sum, val) => sum + val, 0)
    : 0;

  const allocatedPercentage = round2(rootRawSum);
  const unallocatedPercentage =
    rootRawSum < TOTAL_PROJECT_ALLOCATION - ALLOCATION_EPSILON
      ? round2(TOTAL_PROJECT_ALLOCATION - rootRawSum)
      : 0;
  const excessAllocation =
    rootRawSum > TOTAL_PROJECT_ALLOCATION + ALLOCATION_EPSILON
      ? round2(rootRawSum - TOTAL_PROJECT_ALLOCATION)
      : 0;

  const anyProvisionalNode = Array.from(nodeAllocations.values()).some((a) => a.isProvisional);
  const hasErrors = errors.length > 0;
  const hasIncompleteOrOver =
    anyProvisionalNode || unallocatedPercentage > 0 || excessAllocation > 0;
  const isValid = !hasErrors && !hasIncompleteOrOver;

  // Normalization mode can finalize once zero errors exist (normalized children equal parent),
  // whereas Strict and Flexible require exact un-provisional allocations with no empty allocated parents.
  const isValidForFinalization = isValid;

  return {
    nodeAllocations,
    summary: {
      totalAllocation: TOTAL_PROJECT_ALLOCATION,
      allocatedPercentage,
      unallocatedPercentage,
      excessAllocation,
      isValid,
      isValidForFinalization,
      isProvisional: !isValid,
      isFinalized,
      finalizedAt,
      warnings,
      errors
    }
  };
}
