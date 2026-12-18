// import {
//   DEFAULT_ON_TRACK_TOLERANCE,
//   DEFAULT_STATUS_PROGRESS_FALLBACK,
//   DEFAULT_WORKING_DAYS_OF_WEEK
// } from '../config/progressConfig';
// import {
//   ProjectCalendarDTO,
//   ProjectDTO,
//   ScheduleIndicator,
//   TaskDTO,
//   TaskStatus
// } from '../types/domain';
// import {
//   ProjectProgressResponse,
//   TaskProgressNode
// } from '../types/progress';
// import { calculateLeafActualProgress } from './actualProgress';
// import {
//   getProjectCurrentLocalDate,
//   normalizeToCivilDate
// } from './dateCalendar';
// import { DateRange, getLeafDateRange, rollupDateRanges } from './dateRollup';
// import type {
//   HierarchyTreeNode,
//   ProgressEvaluationOptions
// } from './hierarchyAggregation';
// import {
//   ALLOCATION_EPSILON,
//   DistributedNodeAllocation,
//   distributeProjectAllocations
// } from './percentageDistribution';
// import { calculateProgressVariance } from './variance';
// import {
//   buildCalendarIndexForRanges,
//   calculateLeafPlannedProgress,
//   WorkingCalendarIndex
// } from './workingDays';

// interface RawMilestoneNode {
//   task: TaskDTO;
//   wbsCode: string;
//   startDate: string | null;
//   endDate: string | null;
//   allocation: DistributedNodeAllocation;
//   localPlannedProgress: number | null;
//   localActualProgress: number | null;
//   plannedContribution: number | null;
//   actualContribution: number | null;
//   contributionVariance: number | null;
//   localVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
//   actualProgressSource: TaskProgressNode['actualProgressSource'];
//   isEstimated: boolean;
//   isEmptyParent: boolean;
//   childCount: number;
//   calculablePlannedChildCount: number;
//   calculableActualChildCount: number;
//   workingDays: TaskProgressNode['workingDays'];
//   children: RawMilestoneNode[];
// }

// interface MilestoneCounters {
//   totalTaskCount: number;
//   leafTaskCount: number;
//   completedLeafTaskCount: number;
//   behindScheduleLeafTaskCount: number;
//   aheadOfScheduleLeafTaskCount: number;
//   onTrackLeafTaskCount: number;
// }

// function roundPct(value: number | null): number | null {
//   if (value === null || !Number.isFinite(value)) {
//     return null;
//   }
//   const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
//   return Object.is(rounded, -0) ? 0 : rounded;
// }

// function evaluateMilestoneNodePostOrder(
//   node: HierarchyTreeNode,
//   wbsCode: string,
//   allocations: ReadonlyMap<string, DistributedNodeAllocation>,
//   asOfDate: string,
//   timezone: string,
//   calendarIndex: WorkingCalendarIndex,
//   onTrackTolerance: number,
//   statusFallbackMap: Readonly<Record<TaskStatus, number>>,
//   counters: MilestoneCounters
// ): RawMilestoneNode {
//   counters.totalTaskCount += 1;

//   const allocation = allocations.get(node.task.taskId) ?? {
//     taskId: node.task.taskId,
//     manualPercentage: node.task.manualPercentage ?? null,
//     rawEffectivePercentage: 0,
//     displayEffectivePercentage: 0,
//     percentageSource: 'AUTO' as const,
//     allocationStatus: 'VALID' as const,
//     allocationWarning: null,
//     isProvisional: false
//   };

//   if (node.task.taskType === 'LEAF_TASK') {
//     counters.leafTaskCount += 1;

//     const planned = calculateLeafPlannedProgress({
//       startDate: node.task.startDate,
//       endDate: node.task.endDate,
//       asOfDate,
//       timezone,
//       calendarIndex
//     });

//     const actual = calculateLeafActualProgress(
//       node.task.activePercentage,
//       node.task.status,
//       statusFallbackMap
//     );

//     const localPlanned = planned.plannedProgress;
//     const localActual = actual.actualProgress;
//     const rawEff = allocation.rawEffectivePercentage;

//     const plannedContribution =
//       localPlanned !== null ? (localPlanned / 100) * rawEff : null;
//     const actualContribution =
//       localActual !== null ? (localActual / 100) * rawEff : null;

//     const localVarianceResult = calculateProgressVariance(
//       localActual,
//       localPlanned,
//       onTrackTolerance
//     );
//     const contributionVariance =
//       actualContribution !== null && plannedContribution !== null
//         ? actualContribution - plannedContribution
//         : null;

//     if (localActual !== null && localActual >= 100) {
//       counters.completedLeafTaskCount += 1;
//     }
//     if (localVarianceResult.scheduleIndicator === 'BEHIND_SCHEDULE') {
//       counters.behindScheduleLeafTaskCount += 1;
//     } else if (localVarianceResult.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
//       counters.aheadOfScheduleLeafTaskCount += 1;
//     } else if (localVarianceResult.scheduleIndicator === 'ON_TRACK') {
//       counters.onTrackLeafTaskCount += 1;
//     }

//     return {
//       task: node.task,
//       wbsCode,
//       ...getLeafDateRange(node.task, timezone),
//       allocation,
//       localPlannedProgress: localPlanned,
//       localActualProgress: localActual,
//       plannedContribution,
//       actualContribution,
//       contributionVariance,
//       localVariance: localVarianceResult.progressVariance,
//       scheduleIndicator: localVarianceResult.scheduleIndicator,
//       actualProgressSource: actual.source,
//       isEstimated: actual.isEstimated,
//       isEmptyParent: false,
//       childCount: 0,
//       calculablePlannedChildCount: 0,
//       calculableActualChildCount: 0,
//       workingDays: planned.workingDays,
//       children: []
//     };
//   }

//   const evaluatedChildren = node.children.map((child, idx) =>
//     evaluateMilestoneNodePostOrder(
//       child,
//       `${wbsCode}.${idx + 1}`,
//       allocations,
//       asOfDate,
//       timezone,
//       calendarIndex,
//       onTrackTolerance,
//       statusFallbackMap,
//       counters
//     )
//   );

//   if (evaluatedChildren.length === 0) {
//     return {
//       task: node.task,
//       wbsCode,
//       startDate: null,
//       endDate: null,
//       allocation,
//       localPlannedProgress: null,
//       localActualProgress: null,
//       plannedContribution: null,
//       actualContribution: null,
//       contributionVariance: null,
//       localVariance: null,
//       scheduleIndicator: 'NOT_APPLICABLE',
//       actualProgressSource: 'AGGREGATED_SUM',
//       isEstimated: false,
//       isEmptyParent: true,
//       childCount: 0,
//       calculablePlannedChildCount: 0,
//       calculableActualChildCount: 0,
//       workingDays: null,
//       children: []
//     };
//   }

//   const summed = sumImmediateChildContributions(evaluatedChildren);
//   const rawEff = allocation.rawEffectivePercentage;

//   const localPlannedProgress =
//     rawEff > ALLOCATION_EPSILON && summed.plannedContribution !== null
//       ? (summed.plannedContribution / rawEff) * 100
//       : null;
//   const localActualProgress =
//     rawEff > ALLOCATION_EPSILON && summed.actualContribution !== null
//       ? (summed.actualContribution / rawEff) * 100
//       : null;

//   const localVarianceResult = calculateProgressVariance(
//     localActualProgress,
//     localPlannedProgress,
//     onTrackTolerance
//   );
//   const contributionVariance =
//     summed.actualContribution !== null && summed.plannedContribution !== null
//       ? summed.actualContribution - summed.plannedContribution
//       : null;

//   return {
//     task: node.task,
//     wbsCode,
//     ...rollupDateRanges(evaluatedChildren as readonly DateRange[]),
//     allocation,
//     localPlannedProgress,
//     localActualProgress,
//     plannedContribution: summed.plannedContribution,
//     actualContribution: summed.actualContribution,
//     contributionVariance,
//     localVariance: localVarianceResult.progressVariance,
//     scheduleIndicator: localVarianceResult.scheduleIndicator,
//     actualProgressSource: 'AGGREGATED_SUM',
//     isEstimated: evaluatedChildren.some((c) => c.isEstimated),
//     isEmptyParent: false,
//     childCount: evaluatedChildren.length,
//     calculablePlannedChildCount: summed.calculablePlannedChildCount,
//     calculableActualChildCount: summed.calculableActualChildCount,
//     workingDays: null,
//     children: evaluatedChildren
//   };
// }

// function sumImmediateChildContributions(
//   children: readonly RawMilestoneNode[]
// ): {
//   plannedContribution: number | null;
//   actualContribution: number | null;
//   calculablePlannedChildCount: number;
//   calculableActualChildCount: number;
// } {
//   let plannedSum = 0;
//   let plannedCount = 0;
//   let actualSum = 0;
//   let actualCount = 0;

//   for (const child of children) {
//     if (child.plannedContribution !== null) {
//       plannedSum += child.plannedContribution;
//       plannedCount += 1;
//     }
//     if (child.actualContribution !== null) {
//       actualSum += child.actualContribution;
//       actualCount += 1;
//     }
//   }

//   return {
//     plannedContribution: plannedCount > 0 ? plannedSum : null,
//     actualContribution: actualCount > 0 ? actualSum : null,
//     calculablePlannedChildCount: plannedCount,
//     calculableActualChildCount: actualCount
//   };
// }

// function finalizeMilestoneNode(
//   node: RawMilestoneNode,
//   projectProvisional: boolean
// ): TaskProgressNode {
//   return {
//     taskId: node.task.taskId,
//     projectId: node.task.projectId,
//     parentId: node.task.parentId,
//     wbsCode: node.wbsCode,
//     taskName: node.task.taskName,
//     taskType: node.task.taskType,
//     startDate: node.task.taskType === 'LEAF_TASK' ? node.task.startDate : node.startDate,
//     endDate: node.task.taskType === 'LEAF_TASK' ? node.task.endDate : node.endDate,
//     status: node.task.status,
//     activePercentage: node.task.activePercentage,
//     manualPercentage: node.allocation.manualPercentage,
//     effectivePercentage: node.allocation.displayEffectivePercentage,
//     percentageSource: node.allocation.percentageSource,
//     allocationStatus: node.allocation.allocationStatus,
//     allocationWarning: node.allocation.allocationWarning,
//     localPlannedProgress: roundPct(node.localPlannedProgress),
//     localActualProgress: roundPct(node.localActualProgress),
//     plannedContribution: roundPct(node.plannedContribution),
//     actualContribution: roundPct(node.actualContribution),
//     contributionVariance: roundPct(node.contributionVariance),
//     localVariance: roundPct(node.localVariance),
//     plannedProgress: roundPct(node.localPlannedProgress),
//     actualProgress: roundPct(node.localActualProgress),
//     progressVariance: roundPct(node.localVariance),
//     scheduleIndicator: node.scheduleIndicator,
//     actualProgressSource: node.actualProgressSource,
//     isEstimated: node.isEstimated,
//     isProvisional: node.allocation.isProvisional || projectProvisional,
//     isEmptyParent: node.isEmptyParent,
//     childCount: node.childCount,
//     calculablePlannedChildCount: node.calculablePlannedChildCount,
//     calculableActualChildCount: node.calculableActualChildCount,
//     workingDays: node.workingDays,
//     children: node.children.map((child) => finalizeMilestoneNode(child, projectProvisional))
//   };
// }

// export function calculateMilestoneProjectProgress(
//   project: ProjectDTO,
//   tasks: readonly TaskDTO[],
//   roots: readonly HierarchyTreeNode[],
//   nodeMap: ReadonlyMap<string, HierarchyTreeNode>,
//   calendar: ProjectCalendarDTO | null,
//   options: ProgressEvaluationOptions = {}
// ): ProjectProgressResponse {
//   const timezone = calendar?.timezone || project.timezone || 'UTC';
//   const workingDaysOfWeek =
//     calendar?.workingDaysOfWeek && calendar.workingDaysOfWeek.length > 0
//       ? calendar.workingDaysOfWeek
//       : [...DEFAULT_WORKING_DAYS_OF_WEEK];
//   const holidays = calendar?.holidays ?? [];
//   const onTrackTolerance = options.onTrackTolerance ?? DEFAULT_ON_TRACK_TOLERANCE;
//   const statusFallbackMap = options.statusFallbackMap ?? DEFAULT_STATUS_PROGRESS_FALLBACK;
//   const now = options.now ?? new Date();

//   const currentProjectLocalDate = getProjectCurrentLocalDate(timezone, now);
//   const calculationDate = options.asOfDate
//     ? normalizeToCivilDate(options.asOfDate, timezone)
//     : currentProjectLocalDate;
//   const isHistoricalAsOfDate = calculationDate < currentProjectLocalDate;
//   const actualProgressDataLimitation = isHistoricalAsOfDate
//     ? 'Historical actual progress snapshots are not stored; actual progress reflects the latest recorded task values while planned progress is calculated as of the requested date.'
//     : null;

//   const distribution = distributeProjectAllocations(
//     roots,
//     project.percentageValidationMode ?? 'STRICT',
//     project.isAllocationFinalized ?? false,
//     project.allocationFinalizedAt ?? null
//   );

//   const dateStrings: Array<string | null> = [calculationDate];
//   let latestTimestamp = project.updatedAt;
//   for (const task of tasks) {
//     if (task.isDeleted) {
//       continue;
//     }
//     if (task.taskType === 'LEAF_TASK' && nodeMap.has(task.taskId)) {
//       const range = getLeafDateRange(task, timezone);
//       dateStrings.push(range.startDate, range.endDate);
//     }
//     if (task.updatedAt > latestTimestamp) {
//       latestTimestamp = task.updatedAt;
//     }
//   }

//   const calendarIndex = buildCalendarIndexForRanges(
//     workingDaysOfWeek,
//     holidays,
//     dateStrings,
//     timezone
//   );

//   const counters: MilestoneCounters = {
//     totalTaskCount: 0,
//     leafTaskCount: 0,
//     completedLeafTaskCount: 0,
//     behindScheduleLeafTaskCount: 0,
//     aheadOfScheduleLeafTaskCount: 0,
//     onTrackLeafTaskCount: 0
//   };

//   const evaluatedRoots = roots.map((root, idx) =>
//     evaluateMilestoneNodePostOrder(
//       root,
//       String(idx + 1),
//       distribution.nodeAllocations,
//       calculationDate,
//       timezone,
//       calendarIndex,
//       onTrackTolerance,
//       statusFallbackMap,
//       counters
//     )
//   );

//   const rootSum =
//     evaluatedRoots.length > 0
//       ? sumImmediateChildContributions(evaluatedRoots)
//       : {
//           plannedContribution: null,
//           actualContribution: null,
//           calculablePlannedChildCount: 0,
//           calculableActualChildCount: 0
//         };

//   const projectVariance = calculateProgressVariance(
//     rootSum.actualContribution,
//     rootSum.plannedContribution,
//     onTrackTolerance
//   );

//   const projectDates = rollupDateRanges(evaluatedRoots as readonly DateRange[]);
//   const includeHierarchy = options.includeHierarchy !== false;
//   const finalizedHierarchy = includeHierarchy
//     ? evaluatedRoots.map((root) =>
//         finalizeMilestoneNode(root, distribution.summary.isProvisional)
//       )
//     : undefined;

//   return {
//     projectId: project.projectId,
//     projectName: project.projectName,
//     description: project.description,
//     timezone,
//     calculationMethodType: 'MILESTONE_BASED',
//     percentageValidationMode: project.percentageValidationMode ?? 'STRICT',
//     isAllocationFinalized: project.isAllocationFinalized ?? false,
//     allocationFinalizedAt: project.allocationFinalizedAt ?? null,
//     allocationSummary: distribution.summary,
//     startDate: projectDates.startDate,
//     endDate: projectDates.endDate,
//     calculationDate,
//     isHistoricalAsOfDate,
//     actualProgressDataLimitation,
//     plannedProgress: roundPct(rootSum.plannedContribution),
//     actualProgress: roundPct(rootSum.actualContribution),
//     progressVariance: roundPct(projectVariance.progressVariance),
//     scheduleIndicator: projectVariance.scheduleIndicator,
//     isProvisional: distribution.summary.isProvisional,
//     totalTaskCount: counters.totalTaskCount,
//     leafTaskCount: counters.leafTaskCount,
//     completedLeafTaskCount: counters.completedLeafTaskCount,
//     behindScheduleLeafTaskCount: counters.behindScheduleLeafTaskCount,
//     aheadOfScheduleLeafTaskCount: counters.aheadOfScheduleLeafTaskCount,
//     onTrackLeafTaskCount: counters.onTrackLeafTaskCount,
//     calculationMethod: {
//       type: 'MILESTONE_BASED',
//       plannedFormula:
//         'Leaf Planned Contribution (%) = (Elapsed Working Days / Total Planned Working Days) * Effective Milestone Percentage.',
//       aggregationMethod:
//         'Bottom-up post-order DFS SUM of immediate children contributions across absolute project-level milestone allocations (total project = 100%).',
//       aggregationLimitation:
//         'Milestone contributions reflect business-value weights assigned to components; incomplete or flexible unbalanced allocations are flagged as provisional.',
//       varianceFormula:
//         'Contribution Variance = Actual Contribution - Planned Contribution; Local Variance = Local Actual (%) - Local Planned (%).',
//       onTrackTolerance,
//       statusFallbackMapping: { ...statusFallbackMap }
//     },
//     actualProgressDataTimestamp: latestTimestamp,
//     calendarSummary: {
//       workingDaysOfWeek: [...workingDaysOfWeek].sort((a, b) => a - b),
//       holidaysCount: holidays.length,
//       timezone
//     },
//     ...(finalizedHierarchy !== undefined ? { hierarchy: finalizedHierarchy } : {})
//   };
// }
//---------------
import {
  DEFAULT_ON_TRACK_TOLERANCE,
  DEFAULT_STATUS_PROGRESS_FALLBACK,
  DEFAULT_WORKING_DAYS_OF_WEEK
} from '../config/progressConfig';
import {
  ProjectCalendarDTO,
  ProjectDTO,
  ScheduleIndicator,
  TaskDTO,
  TaskStatus
} from '../types/domain';
import {
  ProjectProgressResponse,
  TaskProgressNode
} from '../types/progress';
import { calculateLeafActualProgress } from './actualProgress';
import {
  getProjectCurrentLocalDate,
  normalizeToCivilDate
} from './dateCalendar';
import { DateRange, getLeafDateRange, rollupDateRanges } from './dateRollup';
import type {
  HierarchyTreeNode,
  ProgressEvaluationOptions
} from './hierarchyAggregation';
import {
  ALLOCATION_EPSILON,
  DistributedNodeAllocation,
  distributeProjectAllocations
} from './percentageDistribution';
import { calculateAttentionWarning, calculateProgressVariance } from './variance';
import {
  buildCalendarIndexForRanges,
  calculateLeafPlannedProgress,
  WorkingCalendarIndex
} from './workingDays';

interface RawMilestoneNode {
  task: TaskDTO;
  wbsCode: string;
  startDate: string | null;
  endDate: string | null;
  allocation: DistributedNodeAllocation;
  localPlannedProgress: number | null;
  localActualProgress: number | null;
  plannedContribution: number | null;
  actualContribution: number | null;
  contributionVariance: number | null;
  localVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  actualProgressSource: TaskProgressNode['actualProgressSource'];
  isEstimated: boolean;
  isEmptyParent: boolean;
  childCount: number;
  calculablePlannedChildCount: number;
  calculableActualChildCount: number;
  workingDays: TaskProgressNode['workingDays'];
  children: RawMilestoneNode[];
}

interface MilestoneCounters {
  totalTaskCount: number;
  leafTaskCount: number;
  completedLeafTaskCount: number;
  behindScheduleLeafTaskCount: number;
  aheadOfScheduleLeafTaskCount: number;
  onTrackLeafTaskCount: number;
}

function roundPct(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function evaluateMilestoneNodePostOrder(
  node: HierarchyTreeNode,
  wbsCode: string,
  allocations: ReadonlyMap<string, DistributedNodeAllocation>,
  asOfDate: string,
  timezone: string,
  calendarIndex: WorkingCalendarIndex,
  onTrackTolerance: number,
  statusFallbackMap: Readonly<Record<TaskStatus, number>>,
  counters: MilestoneCounters
): RawMilestoneNode {
  counters.totalTaskCount += 1;

  const allocation = allocations.get(node.task.taskId) ?? {
    taskId: node.task.taskId,
    manualPercentage: node.task.manualPercentage ?? null,
    rawEffectivePercentage: 0,
    displayEffectivePercentage: 0,
    percentageSource: 'AUTO' as const,
    allocationStatus: 'VALID' as const,
    allocationWarning: null,
    isProvisional: false
  };

  if (node.task.taskType === 'LEAF_TASK') {
    counters.leafTaskCount += 1;

    const planned = calculateLeafPlannedProgress({
      startDate: node.task.startDate,
      endDate: node.task.endDate,
      asOfDate,
      timezone,
      calendarIndex
    });

    const actual = calculateLeafActualProgress(
      node.task.activePercentage,
      node.task.status,
      statusFallbackMap
    );

    const localPlanned = planned.plannedProgress;
    const localActual = actual.actualProgress;
    const rawEff = allocation.rawEffectivePercentage;

    const plannedContribution =
      localPlanned !== null ? (localPlanned / 100) * rawEff : null;
    const actualContribution =
      localActual !== null ? (localActual / 100) * rawEff : null;

    const localVarianceResult = calculateProgressVariance(
      localActual,
      localPlanned,
      onTrackTolerance
    );
    const contributionVariance =
      actualContribution !== null && plannedContribution !== null
        ? actualContribution - plannedContribution
        : null;

    if (localActual !== null && localActual >= 100) {
      counters.completedLeafTaskCount += 1;
    }
    if (localVarianceResult.scheduleIndicator === 'BEHIND_SCHEDULE') {
      counters.behindScheduleLeafTaskCount += 1;
    } else if (localVarianceResult.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
      counters.aheadOfScheduleLeafTaskCount += 1;
    } else if (localVarianceResult.scheduleIndicator === 'ON_TRACK') {
      counters.onTrackLeafTaskCount += 1;
    }

    return {
      task: node.task,
      wbsCode,
      ...getLeafDateRange(node.task, timezone),
      allocation,
      localPlannedProgress: localPlanned,
      localActualProgress: localActual,
      plannedContribution,
      actualContribution,
      contributionVariance,
      localVariance: localVarianceResult.progressVariance,
      scheduleIndicator: localVarianceResult.scheduleIndicator,
      actualProgressSource: actual.source,
      isEstimated: actual.isEstimated,
      isEmptyParent: false,
      childCount: 0,
      calculablePlannedChildCount: 0,
      calculableActualChildCount: 0,
      workingDays: planned.workingDays,
      children: []
    };
  }

  const evaluatedChildren = node.children.map((child, idx) =>
    evaluateMilestoneNodePostOrder(
      child,
      `${wbsCode}.${idx + 1}`,
      allocations,
      asOfDate,
      timezone,
      calendarIndex,
      onTrackTolerance,
      statusFallbackMap,
      counters
    )
  );

  if (evaluatedChildren.length === 0) {
    return {
      task: node.task,
      wbsCode,
      startDate: null,
      endDate: null,
      allocation,
      localPlannedProgress: null,
      localActualProgress: null,
      plannedContribution: null,
      actualContribution: null,
      contributionVariance: null,
      localVariance: null,
      scheduleIndicator: 'NOT_APPLICABLE',
      actualProgressSource: 'AGGREGATED_SUM',
      isEstimated: false,
      isEmptyParent: true,
      childCount: 0,
      calculablePlannedChildCount: 0,
      calculableActualChildCount: 0,
      workingDays: null,
      children: []
    };
  }

  const summed = sumImmediateChildContributions(evaluatedChildren);
  const rawEff = allocation.rawEffectivePercentage;

  const localPlannedProgress =
    rawEff > ALLOCATION_EPSILON && summed.plannedContribution !== null
      ? (summed.plannedContribution / rawEff) * 100
      : null;
  const localActualProgress =
    rawEff > ALLOCATION_EPSILON && summed.actualContribution !== null
      ? (summed.actualContribution / rawEff) * 100
      : null;

  const localVarianceResult = calculateProgressVariance(
    localActualProgress,
    localPlannedProgress,
    onTrackTolerance
  );
  const contributionVariance =
    summed.actualContribution !== null && summed.plannedContribution !== null
      ? summed.actualContribution - summed.plannedContribution
      : null;

  return {
    task: node.task,
    wbsCode,
    ...rollupDateRanges(evaluatedChildren as readonly DateRange[]),
    allocation,
    localPlannedProgress,
    localActualProgress,
    plannedContribution: summed.plannedContribution,
    actualContribution: summed.actualContribution,
    contributionVariance,
    localVariance: localVarianceResult.progressVariance,
    scheduleIndicator: localVarianceResult.scheduleIndicator,
    actualProgressSource: 'AGGREGATED_SUM',
    isEstimated: evaluatedChildren.some((c) => c.isEstimated),
    isEmptyParent: false,
    childCount: evaluatedChildren.length,
    calculablePlannedChildCount: summed.calculablePlannedChildCount,
    calculableActualChildCount: summed.calculableActualChildCount,
    workingDays: null,
    children: evaluatedChildren
  };
}

function sumImmediateChildContributions(
  children: readonly RawMilestoneNode[]
): {
  plannedContribution: number | null;
  actualContribution: number | null;
  calculablePlannedChildCount: number;
  calculableActualChildCount: number;
} {
  let plannedSum = 0;
  let plannedCount = 0;
  let actualSum = 0;
  let actualCount = 0;

  for (const child of children) {
    if (child.plannedContribution !== null) {
      plannedSum += child.plannedContribution;
      plannedCount += 1;
    }
    if (child.actualContribution !== null) {
      actualSum += child.actualContribution;
      actualCount += 1;
    }
  }

  return {
    plannedContribution: plannedCount > 0 ? plannedSum : null,
    actualContribution: actualCount > 0 ? actualSum : null,
    calculablePlannedChildCount: plannedCount,
    calculableActualChildCount: actualCount
  };
}

function finalizeMilestoneNode(
  node: RawMilestoneNode,
  projectProvisional: boolean
): TaskProgressNode {
  return {
    taskId: node.task.taskId,
    projectId: node.task.projectId,
    parentId: node.task.parentId,
    wbsCode: node.wbsCode,
    taskName: node.task.taskName,
    taskType: node.task.taskType,
    startDate: node.task.taskType === 'LEAF_TASK' ? node.task.startDate : node.startDate,
    endDate: node.task.taskType === 'LEAF_TASK' ? node.task.endDate : node.endDate,
    status: node.task.status,
    activePercentage: node.task.activePercentage,
    manualPercentage: node.allocation.manualPercentage,
    effectivePercentage: node.allocation.displayEffectivePercentage,
    percentageSource: node.allocation.percentageSource,
    allocationStatus: node.allocation.allocationStatus,
    allocationWarning: node.allocation.allocationWarning,
    localPlannedProgress: roundPct(node.localPlannedProgress),
    localActualProgress: roundPct(node.localActualProgress),
    plannedContribution: roundPct(node.plannedContribution),
    actualContribution: roundPct(node.actualContribution),
    contributionVariance: roundPct(node.contributionVariance),
    localVariance: roundPct(node.localVariance),
    plannedProgress: roundPct(node.localPlannedProgress),
    actualProgress: roundPct(node.localActualProgress),
    progressVariance: roundPct(node.localVariance),
    scheduleIndicator: node.scheduleIndicator,
    ...calculateAttentionWarning(node.localVariance),
    actualProgressSource: node.actualProgressSource,
    isEstimated: node.isEstimated,
    isProvisional: node.allocation.isProvisional || projectProvisional,
    isEmptyParent: node.isEmptyParent,
    childCount: node.childCount,
    calculablePlannedChildCount: node.calculablePlannedChildCount,
    calculableActualChildCount: node.calculableActualChildCount,
    workingDays: node.workingDays,
    children: node.children.map((child) => finalizeMilestoneNode(child, projectProvisional))
  };
}

export function calculateMilestoneProjectProgress(
  project: ProjectDTO,
  tasks: readonly TaskDTO[],
  roots: readonly HierarchyTreeNode[],
  nodeMap: ReadonlyMap<string, HierarchyTreeNode>,
  calendar: ProjectCalendarDTO | null,
  options: ProgressEvaluationOptions = {}
): ProjectProgressResponse {
  const timezone = calendar?.timezone || project.timezone || 'UTC';
  const workingDaysOfWeek =
    calendar?.workingDaysOfWeek && calendar.workingDaysOfWeek.length > 0
      ? calendar.workingDaysOfWeek
      : [...DEFAULT_WORKING_DAYS_OF_WEEK];
  const holidays = calendar?.holidays ?? [];
  const onTrackTolerance = options.onTrackTolerance ?? DEFAULT_ON_TRACK_TOLERANCE;
  const statusFallbackMap = options.statusFallbackMap ?? DEFAULT_STATUS_PROGRESS_FALLBACK;
  const now = options.now ?? new Date();

  const currentProjectLocalDate = getProjectCurrentLocalDate(timezone, now);
  const calculationDate = options.asOfDate
    ? normalizeToCivilDate(options.asOfDate, timezone)
    : currentProjectLocalDate;
  const isHistoricalAsOfDate = calculationDate < currentProjectLocalDate;
  const actualProgressDataLimitation = isHistoricalAsOfDate
    ? 'Historical actual progress snapshots are not stored; actual progress reflects the latest recorded task values while planned progress is calculated as of the requested date.'
    : null;

  const distribution = distributeProjectAllocations(
    roots,
    project.percentageValidationMode ?? 'STRICT',
    project.isAllocationFinalized ?? false,
    project.allocationFinalizedAt ?? null
  );

  const dateStrings: Array<string | null> = [calculationDate];
  let latestTimestamp = project.updatedAt;
  for (const task of tasks) {
    if (task.isDeleted) {
      continue;
    }
    if (task.taskType === 'LEAF_TASK' && nodeMap.has(task.taskId)) {
      const range = getLeafDateRange(task, timezone);
      dateStrings.push(range.startDate, range.endDate);
    }
    if (task.updatedAt > latestTimestamp) {
      latestTimestamp = task.updatedAt;
    }
  }

  const calendarIndex = buildCalendarIndexForRanges(
    workingDaysOfWeek,
    holidays,
    dateStrings,
    timezone
  );

  const counters: MilestoneCounters = {
    totalTaskCount: 0,
    leafTaskCount: 0,
    completedLeafTaskCount: 0,
    behindScheduleLeafTaskCount: 0,
    aheadOfScheduleLeafTaskCount: 0,
    onTrackLeafTaskCount: 0
  };

  const evaluatedRoots = roots.map((root, idx) =>
    evaluateMilestoneNodePostOrder(
      root,
      String(idx + 1),
      distribution.nodeAllocations,
      calculationDate,
      timezone,
      calendarIndex,
      onTrackTolerance,
      statusFallbackMap,
      counters
    )
  );

  const rootSum =
    evaluatedRoots.length > 0
      ? sumImmediateChildContributions(evaluatedRoots)
      : {
          plannedContribution: null,
          actualContribution: null,
          calculablePlannedChildCount: 0,
          calculableActualChildCount: 0
        };

  const projectVariance = calculateProgressVariance(
    rootSum.actualContribution,
    rootSum.plannedContribution,
    onTrackTolerance
  );

  const projectDates = rollupDateRanges(evaluatedRoots as readonly DateRange[]);
  const includeHierarchy = options.includeHierarchy !== false;
  const finalizedHierarchy = includeHierarchy
    ? evaluatedRoots.map((root) =>
        finalizeMilestoneNode(root, distribution.summary.isProvisional)
      )
    : undefined;

  return {
    projectId: project.projectId,
    projectName: project.projectName,
    description: project.description,
    timezone,
    calculationMethodType: 'MILESTONE_BASED',
    percentageValidationMode: project.percentageValidationMode ?? 'STRICT',
    isAllocationFinalized: project.isAllocationFinalized ?? false,
    allocationFinalizedAt: project.allocationFinalizedAt ?? null,
    allocationSummary: distribution.summary,
    startDate: projectDates.startDate,
    endDate: projectDates.endDate,
    calculationDate,
    isHistoricalAsOfDate,
    actualProgressDataLimitation,
    plannedProgress: roundPct(rootSum.plannedContribution),
    actualProgress: roundPct(rootSum.actualContribution),
    progressVariance: roundPct(projectVariance.progressVariance),
    scheduleIndicator: projectVariance.scheduleIndicator,
    requiresAttention: projectVariance.requiresAttention,
    attentionWarning: projectVariance.attentionWarning,
    isProvisional: distribution.summary.isProvisional,
    totalTaskCount: counters.totalTaskCount,
    leafTaskCount: counters.leafTaskCount,
    completedLeafTaskCount: counters.completedLeafTaskCount,
    behindScheduleLeafTaskCount: counters.behindScheduleLeafTaskCount,
    aheadOfScheduleLeafTaskCount: counters.aheadOfScheduleLeafTaskCount,
    onTrackLeafTaskCount: counters.onTrackLeafTaskCount,
    calculationMethod: {
      type: 'MILESTONE_BASED',
      plannedFormula:
        'Leaf Planned Contribution (%) = (Elapsed Working Days / Total Planned Working Days) * Effective Milestone Percentage.',
      aggregationMethod:
        'Bottom-up post-order DFS SUM of immediate children contributions across absolute project-level milestone allocations (total project = 100%).',
      aggregationLimitation:
        'Milestone contributions reflect business-value weights assigned to components; incomplete or flexible unbalanced allocations are flagged as provisional.',
      varianceFormula:
        'Contribution Variance = Actual Contribution - Planned Contribution; Local Variance = Local Actual (%) - Local Planned (%).',
      onTrackTolerance,
      statusFallbackMapping: { ...statusFallbackMap }
    },
    actualProgressDataTimestamp: latestTimestamp,
    calendarSummary: {
      workingDaysOfWeek: [...workingDaysOfWeek].sort((a, b) => a - b),
      holidaysCount: holidays.length,
      timezone
    },
    ...(finalizedHierarchy !== undefined ? { hierarchy: finalizedHierarchy } : {})
  };
}
