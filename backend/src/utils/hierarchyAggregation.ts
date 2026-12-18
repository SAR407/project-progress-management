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
// import { HierarchyError } from './errors';
// import { calculateMilestoneProjectProgress } from './milestoneCalculation';
// import { calculateProgressVariance } from './variance';
// import {
//   buildCalendarIndexForRanges,
//   calculateLeafPlannedProgress,
//   WorkingCalendarIndex
// } from './workingDays';

// export interface HierarchyTreeNode {
//   task: TaskDTO;
//   children: HierarchyTreeNode[];
// }

// export interface ProgressEvaluationOptions {
//   asOfDate?: string;
//   includeHierarchy?: boolean;
//   now?: Date;
//   onTrackTolerance?: number;
//   statusFallbackMap?: Readonly<Record<TaskStatus, number>>;
// }

// interface RawEvaluatedNode {
//   task: TaskDTO;
//   wbsCode: string;
//   startDate: string | null;
//   endDate: string | null;
//   plannedProgress: number | null;
//   actualProgress: number | null;
//   progressVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
//   actualProgressSource: TaskProgressNode['actualProgressSource'];
//   isEstimated: boolean;
//   isEmptyParent: boolean;
//   childCount: number;
//   calculablePlannedChildCount: number;
//   calculableActualChildCount: number;
//   workingDays: TaskProgressNode['workingDays'];
//   children: RawEvaluatedNode[];
// }

// interface LeafCounters {
//   totalTaskCount: number;
//   leafTaskCount: number;
//   completedLeafTaskCount: number;
//   behindScheduleLeafTaskCount: number;
//   aheadOfScheduleLeafTaskCount: number;
//   onTrackLeafTaskCount: number;
// }

// export function roundPercentage(value: number | null): number | null {
//   if (value === null || !Number.isFinite(value)) {
//     return null;
//   }
//   const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
//   return Object.is(rounded, -0) ? 0 : rounded;
// }

// /**
//  * Constructs a hierarchy tree from flat task records in O(N) using Map indexing.
//  * - Rejects cross-project tasks and parent-child project mismatches.
//  * - Excludes soft-deleted tasks and descendants of soft-deleted parents.
//  * - Detects duplicate IDs, cycles, and children attached to LEAF_TASK parents.
//  */
// export function buildProjectHierarchy(
//   projectId: string,
//   tasks: readonly TaskDTO[]
// ): {
//   roots: HierarchyTreeNode[];
//   nodeMap: Map<string, HierarchyTreeNode>;
// } {
//   const allById = new Map<string, TaskDTO>();
//   for (const task of tasks) {
//     if (task.projectId !== projectId) {
//       throw new HierarchyError(
//         `Task "${task.taskId}" belongs to project "${task.projectId}", expected "${projectId}".`,
//         'PARENT_CHILD_PROJECT_MISMATCH'
//       );
//     }
//     if (allById.has(task.taskId)) {
//       throw new HierarchyError(
//         `Duplicate taskId "${task.taskId}" detected in project "${projectId}".`,
//         'DUPLICATE_TASK_ID'
//       );
//     }
//     allById.set(task.taskId, task);
//   }

//   const effectiveDeletedCache = new Map<string, boolean>();
//   const visiting = new Set<string>();

//   const isEffectivelyDeleted = (taskId: string): boolean => {
//     if (effectiveDeletedCache.has(taskId)) {
//       return effectiveDeletedCache.get(taskId)!;
//     }
//     if (visiting.has(taskId)) {
//       throw new HierarchyError(
//         `Cycle detected in task hierarchy involving "${taskId}".`,
//         'CYCLE_DETECTED'
//       );
//     }

//     const task = allById.get(taskId);
//     if (!task) {
//       return true;
//     }
//     if (task.isDeleted) {
//       effectiveDeletedCache.set(taskId, true);
//       return true;
//     }
//     if (task.parentId === null) {
//       effectiveDeletedCache.set(taskId, false);
//       return false;
//     }

//     const parent = allById.get(task.parentId);
//     if (!parent) {
//       throw new HierarchyError(
//         `Task "${task.taskId}" references missing parent "${task.parentId}".`,
//         'MISSING_PARENT'
//       );
//     }
//     if (parent.projectId !== task.projectId) {
//       throw new HierarchyError(
//         `Parent-child project mismatch between "${parent.taskId}" and "${task.taskId}".`,
//         'PARENT_CHILD_PROJECT_MISMATCH'
//       );
//     }

//     visiting.add(taskId);
//     const parentDeleted = isEffectivelyDeleted(parent.taskId);
//     visiting.delete(taskId);

//     effectiveDeletedCache.set(taskId, parentDeleted);
//     return parentDeleted;
//   };

//   const nodeMap = new Map<string, HierarchyTreeNode>();
//   for (const task of tasks) {
//     if (!isEffectivelyDeleted(task.taskId)) {
//       nodeMap.set(task.taskId, { task, children: [] });
//     }
//   }

//   const roots: HierarchyTreeNode[] = [];
//   for (const node of nodeMap.values()) {
//     const parentId = node.task.parentId;
//     if (parentId === null) {
//       roots.push(node);
//       continue;
//     }

//     const parentNode = nodeMap.get(parentId);
//     if (!parentNode) {
//       throw new HierarchyError(
//         `Task "${node.task.taskId}" references unavailable parent "${parentId}".`,
//         'MISSING_PARENT'
//       );
//     }
//     if (parentNode.task.taskType === 'LEAF_TASK') {
//       throw new HierarchyError(
//         `Leaf task "${parentNode.task.taskId}" cannot have child task "${node.task.taskId}".`,
//         'LEAF_CANNOT_HAVE_CHILDREN'
//       );
//     }
//     parentNode.children.push(node);
//   }

//   return { roots, nodeMap };
// }

// function evaluateNodePostOrder(
//   node: HierarchyTreeNode,
//   wbsCode: string,
//   asOfDate: string,
//   timezone: string,
//   calendarIndex: WorkingCalendarIndex,
//   onTrackTolerance: number,
//   statusFallbackMap: Readonly<Record<TaskStatus, number>>,
//   counters: LeafCounters
// ): RawEvaluatedNode {
//   counters.totalTaskCount += 1;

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

//     const variance = calculateProgressVariance(
//       actual.actualProgress,
//       planned.plannedProgress,
//       onTrackTolerance
//     );

//     if (actual.actualProgress !== null && actual.actualProgress >= 100) {
//       counters.completedLeafTaskCount += 1;
//     }
//     if (variance.scheduleIndicator === 'BEHIND_SCHEDULE') {
//       counters.behindScheduleLeafTaskCount += 1;
//     } else if (variance.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
//       counters.aheadOfScheduleLeafTaskCount += 1;
//     } else if (variance.scheduleIndicator === 'ON_TRACK') {
//       counters.onTrackLeafTaskCount += 1;
//     }

//     return {
//       task: node.task,
//       wbsCode,
//       ...getLeafDateRange(node.task, timezone),
//       plannedProgress: planned.plannedProgress,
//       actualProgress: actual.actualProgress,
//       progressVariance: variance.progressVariance,
//       scheduleIndicator: variance.scheduleIndicator,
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
//     evaluateNodePostOrder(
//       child,
//       `${wbsCode}.${idx + 1}`,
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
//       plannedProgress: null,
//       actualProgress: null,
//       progressVariance: null,
//       scheduleIndicator: 'NOT_APPLICABLE',
//       actualProgressSource: 'AGGREGATED_MEAN',
//       isEstimated: false,
//       isEmptyParent: true,
//       childCount: 0,
//       calculablePlannedChildCount: 0,
//       calculableActualChildCount: 0,
//       workingDays: null,
//       children: []
//     };
//   }

//   const aggregated = aggregateImmediateChildren(evaluatedChildren, onTrackTolerance);

//   return {
//     task: node.task,
//     wbsCode,
//     ...rollupDateRanges(evaluatedChildren as readonly DateRange[]),
//     plannedProgress: aggregated.plannedProgress,
//     actualProgress: aggregated.actualProgress,
//     progressVariance: aggregated.progressVariance,
//     scheduleIndicator: aggregated.scheduleIndicator,
//     actualProgressSource: 'AGGREGATED_MEAN',
//     isEstimated: evaluatedChildren.some((c) => c.isEstimated),
//     isEmptyParent: false,
//     childCount: evaluatedChildren.length,
//     calculablePlannedChildCount: aggregated.calculablePlannedChildCount,
//     calculableActualChildCount: aggregated.calculableActualChildCount,
//     workingDays: null,
//     children: evaluatedChildren
//   };
// }

// function aggregateImmediateChildren(
//   children: readonly RawEvaluatedNode[],
//   onTrackTolerance: number
// ): {
//   plannedProgress: number | null;
//   actualProgress: number | null;
//   progressVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
//   calculablePlannedChildCount: number;
//   calculableActualChildCount: number;
// } {
//   let plannedSum = 0;
//   let plannedCount = 0;
//   let actualSum = 0;
//   let actualCount = 0;

//   for (const child of children) {
//     if (child.plannedProgress !== null) {
//       plannedSum += child.plannedProgress;
//       plannedCount += 1;
//     }
//     if (child.actualProgress !== null) {
//       actualSum += child.actualProgress;
//       actualCount += 1;
//     }
//   }

//   const plannedProgress = plannedCount > 0 ? plannedSum / plannedCount : null;
//   const actualProgress = actualCount > 0 ? actualSum / actualCount : null;
//   const variance = calculateProgressVariance(
//     actualProgress,
//     plannedProgress,
//     onTrackTolerance
//   );

//   return {
//     plannedProgress,
//     actualProgress,
//     progressVariance: variance.progressVariance,
//     scheduleIndicator: variance.scheduleIndicator,
//     calculablePlannedChildCount: plannedCount,
//     calculableActualChildCount: actualCount
//   };
// }

// function finalizeNodeForResponse(node: RawEvaluatedNode): TaskProgressNode {
//   const roundedPlanned = roundPercentage(node.plannedProgress);
//   const roundedActual = roundPercentage(node.actualProgress);
//   const roundedVariance = roundPercentage(node.progressVariance);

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
//     manualPercentage: null,
//     effectivePercentage: null,
//     percentageSource: 'DURATION_BASED',
//     allocationStatus: 'NOT_APPLICABLE',
//     allocationWarning: null,
//     localPlannedProgress: roundedPlanned,
//     localActualProgress: roundedActual,
//     plannedContribution: null,
//     actualContribution: null,
//     contributionVariance: null,
//     localVariance: roundedVariance,
//     plannedProgress: roundedPlanned,
//     actualProgress: roundedActual,
//     progressVariance: roundedVariance,
//     scheduleIndicator: node.scheduleIndicator,
//     actualProgressSource: node.actualProgressSource,
//     isEstimated: node.isEstimated,
//     isProvisional: false,
//     isEmptyParent: node.isEmptyParent,
//     childCount: node.childCount,
//     calculablePlannedChildCount: node.calculablePlannedChildCount,
//     calculableActualChildCount: node.calculableActualChildCount,
//     workingDays: node.workingDays,
//     children: node.children.map(finalizeNodeForResponse)
//   };
// }

// export function findEvaluatedNodeById(
//   nodes: readonly TaskProgressNode[],
//   taskId: string
// ): TaskProgressNode | null {
//   for (const node of nodes) {
//     if (node.taskId === taskId) {
//       return node;
//     }
//     const foundInChild = findEvaluatedNodeById(node.children, taskId);
//     if (foundInChild) {
//       return foundInChild;
//     }
//   }
//   return null;
// }

// export function calculateProjectProgress(
//   project: ProjectDTO,
//   tasks: readonly TaskDTO[],
//   calendar: ProjectCalendarDTO | null,
//   options: ProgressEvaluationOptions = {}
// ): ProjectProgressResponse {
//   const { roots, nodeMap } = buildProjectHierarchy(project.projectId, tasks);
//   const method = project.calculationMethod ?? 'DURATION_BASED';

//   if (method === 'MILESTONE_BASED') {
//     return calculateMilestoneProjectProgress(
//       project,
//       tasks,
//       roots,
//       nodeMap,
//       calendar,
//       options
//     );
//   }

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

//   const counters: LeafCounters = {
//     totalTaskCount: 0,
//     leafTaskCount: 0,
//     completedLeafTaskCount: 0,
//     behindScheduleLeafTaskCount: 0,
//     aheadOfScheduleLeafTaskCount: 0,
//     onTrackLeafTaskCount: 0
//   };

//   const evaluatedRoots = roots.map((root, idx) =>
//     evaluateNodePostOrder(
//       root,
//       String(idx + 1),
//       calculationDate,
//       timezone,
//       calendarIndex,
//       onTrackTolerance,
//       statusFallbackMap,
//       counters
//     )
//   );

//   const projectAggregation =
//     evaluatedRoots.length > 0
//       ? aggregateImmediateChildren(evaluatedRoots, onTrackTolerance)
//       : {
//           plannedProgress: null,
//           actualProgress: null,
//           progressVariance: null,
//           scheduleIndicator: 'NOT_APPLICABLE' as ScheduleIndicator,
//           calculablePlannedChildCount: 0,
//           calculableActualChildCount: 0
//         };

//   const projectDates = rollupDateRanges(evaluatedRoots as readonly DateRange[]);

//   const includeHierarchy = options.includeHierarchy !== false;
//   const finalizedHierarchy = includeHierarchy
//     ? evaluatedRoots.map(finalizeNodeForResponse)
//     : undefined;

//   return {
//     projectId: project.projectId,
//     projectName: project.projectName,
//     description: project.description,
//     timezone,
//     calculationMethodType: 'DURATION_BASED',
//     percentageValidationMode: project.percentageValidationMode ?? 'STRICT',
//     isAllocationFinalized: false,
//     allocationFinalizedAt: null,
//     allocationSummary: null,
//     startDate: projectDates.startDate,
//     endDate: projectDates.endDate,
//     calculationDate,
//     isHistoricalAsOfDate,
//     actualProgressDataLimitation,
//     plannedProgress: roundPercentage(projectAggregation.plannedProgress),
//     actualProgress: roundPercentage(projectAggregation.actualProgress),
//     progressVariance: roundPercentage(projectAggregation.progressVariance),
//     scheduleIndicator: projectAggregation.scheduleIndicator,
//     isProvisional: false,
//     totalTaskCount: counters.totalTaskCount,
//     leafTaskCount: counters.leafTaskCount,
//     completedLeafTaskCount: counters.completedLeafTaskCount,
//     behindScheduleLeafTaskCount: counters.behindScheduleLeafTaskCount,
//     aheadOfScheduleLeafTaskCount: counters.aheadOfScheduleLeafTaskCount,
//     onTrackLeafTaskCount: counters.onTrackLeafTaskCount,
//     calculationMethod: {
//       type: 'DURATION_BASED',
//       plannedFormula:
//         'Leaf Planned Progress (%) = (Elapsed Working Days / Total Planned Working Days) * 100, inclusive of start/end dates and excluding configured non-working days and holidays.',
//       aggregationMethod:
//         'Bottom-up post-order DFS arithmetic mean of immediate children (equal child weighting; never directly calculated from parent dates).',
//       aggregationLimitation:
//         'Equal-child averaging weights sibling groups equally regardless of task duration or leaf count; duration-weighted or leaf-weighted aggregation may differ when sibling spans vary significantly.',
//       varianceFormula: 'Progress Variance = Actual Progress (%) - Planned Progress (%)',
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
//-------------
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
import { HierarchyError } from './errors';
import { calculateMilestoneProjectProgress } from './milestoneCalculation';
import { calculateAttentionWarning, calculateProgressVariance } from './variance';
import {
  buildCalendarIndexForRanges,
  calculateLeafPlannedProgress,
  WorkingCalendarIndex
} from './workingDays';

export interface HierarchyTreeNode {
  task: TaskDTO;
  children: HierarchyTreeNode[];
}

export interface ProgressEvaluationOptions {
  asOfDate?: string;
  includeHierarchy?: boolean;
  now?: Date;
  onTrackTolerance?: number;
  statusFallbackMap?: Readonly<Record<TaskStatus, number>>;
}

interface RawEvaluatedNode {
  task: TaskDTO;
  wbsCode: string;
  startDate: string | null;
  endDate: string | null;
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  actualProgressSource: TaskProgressNode['actualProgressSource'];
  isEstimated: boolean;
  isEmptyParent: boolean;
  childCount: number;
  calculablePlannedChildCount: number;
  calculableActualChildCount: number;
  workingDays: TaskProgressNode['workingDays'];
  children: RawEvaluatedNode[];
}

interface LeafCounters {
  totalTaskCount: number;
  leafTaskCount: number;
  completedLeafTaskCount: number;
  behindScheduleLeafTaskCount: number;
  aheadOfScheduleLeafTaskCount: number;
  onTrackLeafTaskCount: number;
}

export function roundPercentage(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Constructs a hierarchy tree from flat task records in O(N) using Map indexing.
 * - Rejects cross-project tasks and parent-child project mismatches.
 * - Excludes soft-deleted tasks and descendants of soft-deleted parents.
 * - Detects duplicate IDs, cycles, and children attached to LEAF_TASK parents.
 */
export function buildProjectHierarchy(
  projectId: string,
  tasks: readonly TaskDTO[]
): {
  roots: HierarchyTreeNode[];
  nodeMap: Map<string, HierarchyTreeNode>;
} {
  const allById = new Map<string, TaskDTO>();
  for (const task of tasks) {
    if (task.projectId !== projectId) {
      throw new HierarchyError(
        `Task "${task.taskId}" belongs to project "${task.projectId}", expected "${projectId}".`,
        'PARENT_CHILD_PROJECT_MISMATCH'
      );
    }
    if (allById.has(task.taskId)) {
      throw new HierarchyError(
        `Duplicate taskId "${task.taskId}" detected in project "${projectId}".`,
        'DUPLICATE_TASK_ID'
      );
    }
    allById.set(task.taskId, task);
  }

  const effectiveDeletedCache = new Map<string, boolean>();
  const visiting = new Set<string>();

  const isEffectivelyDeleted = (taskId: string): boolean => {
    if (effectiveDeletedCache.has(taskId)) {
      return effectiveDeletedCache.get(taskId)!;
    }
    if (visiting.has(taskId)) {
      throw new HierarchyError(
        `Cycle detected in task hierarchy involving "${taskId}".`,
        'CYCLE_DETECTED'
      );
    }

    const task = allById.get(taskId);
    if (!task) {
      return true;
    }
    if (task.isDeleted) {
      effectiveDeletedCache.set(taskId, true);
      return true;
    }
    if (task.parentId === null) {
      effectiveDeletedCache.set(taskId, false);
      return false;
    }

    const parent = allById.get(task.parentId);
    if (!parent) {
      throw new HierarchyError(
        `Task "${task.taskId}" references missing parent "${task.parentId}".`,
        'MISSING_PARENT'
      );
    }
    if (parent.projectId !== task.projectId) {
      throw new HierarchyError(
        `Parent-child project mismatch between "${parent.taskId}" and "${task.taskId}".`,
        'PARENT_CHILD_PROJECT_MISMATCH'
      );
    }

    visiting.add(taskId);
    const parentDeleted = isEffectivelyDeleted(parent.taskId);
    visiting.delete(taskId);

    effectiveDeletedCache.set(taskId, parentDeleted);
    return parentDeleted;
  };

  const nodeMap = new Map<string, HierarchyTreeNode>();
  for (const task of tasks) {
    if (!isEffectivelyDeleted(task.taskId)) {
      nodeMap.set(task.taskId, { task, children: [] });
    }
  }

  const roots: HierarchyTreeNode[] = [];
  for (const node of nodeMap.values()) {
    const parentId = node.task.parentId;
    if (parentId === null) {
      roots.push(node);
      continue;
    }

    const parentNode = nodeMap.get(parentId);
    if (!parentNode) {
      throw new HierarchyError(
        `Task "${node.task.taskId}" references unavailable parent "${parentId}".`,
        'MISSING_PARENT'
      );
    }
    if (parentNode.task.taskType === 'LEAF_TASK') {
      throw new HierarchyError(
        `Leaf task "${parentNode.task.taskId}" cannot have child task "${node.task.taskId}".`,
        'LEAF_CANNOT_HAVE_CHILDREN'
      );
    }
    parentNode.children.push(node);
  }

  return { roots, nodeMap };
}

function evaluateNodePostOrder(
  node: HierarchyTreeNode,
  wbsCode: string,
  asOfDate: string,
  timezone: string,
  calendarIndex: WorkingCalendarIndex,
  onTrackTolerance: number,
  statusFallbackMap: Readonly<Record<TaskStatus, number>>,
  counters: LeafCounters
): RawEvaluatedNode {
  counters.totalTaskCount += 1;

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

    const variance = calculateProgressVariance(
      actual.actualProgress,
      planned.plannedProgress,
      onTrackTolerance
    );

    if (actual.actualProgress !== null && actual.actualProgress >= 100) {
      counters.completedLeafTaskCount += 1;
    }
    if (variance.scheduleIndicator === 'BEHIND_SCHEDULE') {
      counters.behindScheduleLeafTaskCount += 1;
    } else if (variance.scheduleIndicator === 'AHEAD_OF_SCHEDULE') {
      counters.aheadOfScheduleLeafTaskCount += 1;
    } else if (variance.scheduleIndicator === 'ON_TRACK') {
      counters.onTrackLeafTaskCount += 1;
    }

    return {
      task: node.task,
      wbsCode,
      ...getLeafDateRange(node.task, timezone),
      plannedProgress: planned.plannedProgress,
      actualProgress: actual.actualProgress,
      progressVariance: variance.progressVariance,
      scheduleIndicator: variance.scheduleIndicator,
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
    evaluateNodePostOrder(
      child,
      `${wbsCode}.${idx + 1}`,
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
      plannedProgress: null,
      actualProgress: null,
      progressVariance: null,
      scheduleIndicator: 'NOT_APPLICABLE',
      actualProgressSource: 'AGGREGATED_MEAN',
      isEstimated: false,
      isEmptyParent: true,
      childCount: 0,
      calculablePlannedChildCount: 0,
      calculableActualChildCount: 0,
      workingDays: null,
      children: []
    };
  }

  const aggregated = aggregateImmediateChildren(evaluatedChildren, onTrackTolerance);

  return {
    task: node.task,
    wbsCode,
    ...rollupDateRanges(evaluatedChildren as readonly DateRange[]),
    plannedProgress: aggregated.plannedProgress,
    actualProgress: aggregated.actualProgress,
    progressVariance: aggregated.progressVariance,
    scheduleIndicator: aggregated.scheduleIndicator,
    actualProgressSource: 'AGGREGATED_MEAN',
    isEstimated: evaluatedChildren.some((c) => c.isEstimated),
    isEmptyParent: false,
    childCount: evaluatedChildren.length,
    calculablePlannedChildCount: aggregated.calculablePlannedChildCount,
    calculableActualChildCount: aggregated.calculableActualChildCount,
    workingDays: null,
    children: evaluatedChildren
  };
}

function aggregateImmediateChildren(
  children: readonly RawEvaluatedNode[],
  onTrackTolerance: number
): {
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  calculablePlannedChildCount: number;
  calculableActualChildCount: number;
} {
  let plannedSum = 0;
  let plannedCount = 0;
  let actualSum = 0;
  let actualCount = 0;

  for (const child of children) {
    if (child.plannedProgress !== null) {
      plannedSum += child.plannedProgress;
      plannedCount += 1;
    }
    if (child.actualProgress !== null) {
      actualSum += child.actualProgress;
      actualCount += 1;
    }
  }

  const plannedProgress = plannedCount > 0 ? plannedSum / plannedCount : null;
  const actualProgress = actualCount > 0 ? actualSum / actualCount : null;
  const variance = calculateProgressVariance(
    actualProgress,
    plannedProgress,
    onTrackTolerance
  );

  return {
    plannedProgress,
    actualProgress,
    progressVariance: variance.progressVariance,
    scheduleIndicator: variance.scheduleIndicator,
    calculablePlannedChildCount: plannedCount,
    calculableActualChildCount: actualCount
  };
}

function finalizeNodeForResponse(node: RawEvaluatedNode): TaskProgressNode {
  const roundedPlanned = roundPercentage(node.plannedProgress);
  const roundedActual = roundPercentage(node.actualProgress);
  const roundedVariance = roundPercentage(node.progressVariance);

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
    manualPercentage: null,
    effectivePercentage: null,
    percentageSource: 'DURATION_BASED',
    allocationStatus: 'NOT_APPLICABLE',
    allocationWarning: null,
    localPlannedProgress: roundedPlanned,
    localActualProgress: roundedActual,
    plannedContribution: null,
    actualContribution: null,
    contributionVariance: null,
    localVariance: roundedVariance,
    plannedProgress: roundedPlanned,
    actualProgress: roundedActual,
    progressVariance: roundedVariance,
    scheduleIndicator: node.scheduleIndicator,
    ...calculateAttentionWarning(node.progressVariance),
    actualProgressSource: node.actualProgressSource,
    isEstimated: node.isEstimated,
    isProvisional: false,
    isEmptyParent: node.isEmptyParent,
    childCount: node.childCount,
    calculablePlannedChildCount: node.calculablePlannedChildCount,
    calculableActualChildCount: node.calculableActualChildCount,
    workingDays: node.workingDays,
    children: node.children.map(finalizeNodeForResponse)
  };
}

export function findEvaluatedNodeById(
  nodes: readonly TaskProgressNode[],
  taskId: string
): TaskProgressNode | null {
  for (const node of nodes) {
    if (node.taskId === taskId) {
      return node;
    }
    const foundInChild = findEvaluatedNodeById(node.children, taskId);
    if (foundInChild) {
      return foundInChild;
    }
  }
  return null;
}

export function calculateProjectProgress(
  project: ProjectDTO,
  tasks: readonly TaskDTO[],
  calendar: ProjectCalendarDTO | null,
  options: ProgressEvaluationOptions = {}
): ProjectProgressResponse {
  const { roots, nodeMap } = buildProjectHierarchy(project.projectId, tasks);
  const method = project.calculationMethod ?? 'DURATION_BASED';

  if (method === 'MILESTONE_BASED') {
    return calculateMilestoneProjectProgress(
      project,
      tasks,
      roots,
      nodeMap,
      calendar,
      options
    );
  }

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

  const counters: LeafCounters = {
    totalTaskCount: 0,
    leafTaskCount: 0,
    completedLeafTaskCount: 0,
    behindScheduleLeafTaskCount: 0,
    aheadOfScheduleLeafTaskCount: 0,
    onTrackLeafTaskCount: 0
  };

  const evaluatedRoots = roots.map((root, idx) =>
    evaluateNodePostOrder(
      root,
      String(idx + 1),
      calculationDate,
      timezone,
      calendarIndex,
      onTrackTolerance,
      statusFallbackMap,
      counters
    )
  );

  const projectAggregation =
    evaluatedRoots.length > 0
      ? aggregateImmediateChildren(evaluatedRoots, onTrackTolerance)
      : {
          plannedProgress: null,
          actualProgress: null,
          progressVariance: null,
          scheduleIndicator: 'NOT_APPLICABLE' as ScheduleIndicator,
          calculablePlannedChildCount: 0,
          calculableActualChildCount: 0
        };

  const projectDates = rollupDateRanges(evaluatedRoots as readonly DateRange[]);

  const includeHierarchy = options.includeHierarchy !== false;
  const finalizedHierarchy = includeHierarchy
    ? evaluatedRoots.map(finalizeNodeForResponse)
    : undefined;

  return {
    projectId: project.projectId,
    projectName: project.projectName,
    description: project.description,
    timezone,
    calculationMethodType: 'DURATION_BASED',
    percentageValidationMode: project.percentageValidationMode ?? 'STRICT',
    isAllocationFinalized: false,
    allocationFinalizedAt: null,
    allocationSummary: null,
    startDate: projectDates.startDate,
    endDate: projectDates.endDate,
    calculationDate,
    isHistoricalAsOfDate,
    actualProgressDataLimitation,
    plannedProgress: roundPercentage(projectAggregation.plannedProgress),
    actualProgress: roundPercentage(projectAggregation.actualProgress),
    progressVariance: roundPercentage(projectAggregation.progressVariance),
    scheduleIndicator: projectAggregation.scheduleIndicator,
    ...calculateAttentionWarning(projectAggregation.progressVariance),
    isProvisional: false,
    totalTaskCount: counters.totalTaskCount,
    leafTaskCount: counters.leafTaskCount,
    completedLeafTaskCount: counters.completedLeafTaskCount,
    behindScheduleLeafTaskCount: counters.behindScheduleLeafTaskCount,
    aheadOfScheduleLeafTaskCount: counters.aheadOfScheduleLeafTaskCount,
    onTrackLeafTaskCount: counters.onTrackLeafTaskCount,
    calculationMethod: {
      type: 'DURATION_BASED',
      plannedFormula:
        'Leaf Planned Progress (%) = (Elapsed Working Days / Total Planned Working Days) * 100, inclusive of start/end dates and excluding configured non-working days and holidays.',
      aggregationMethod:
        'Bottom-up post-order DFS arithmetic mean of immediate children (equal child weighting; never directly calculated from parent dates).',
      aggregationLimitation:
        'Equal-child averaging weights sibling groups equally regardless of task duration or leaf count; duration-weighted or leaf-weighted aggregation may differ when sibling spans vary significantly.',
      varianceFormula: 'Progress Variance = Actual Progress (%) - Planned Progress (%)',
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
