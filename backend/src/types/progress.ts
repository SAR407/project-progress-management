// import {
//   AllocationStatus,
//   CalculationMethod,
//   PercentageSource,
//   PercentageValidationMode,
//   ScheduleIndicator,
//   TaskStatus,
//   TaskType
// } from './domain';

// export type ActualProgressSource = 'EXPLICIT_PERCENTAGE' | 'STATUS_FALLBACK' | 'UNAVAILABLE';

// export type PlannedCalculationStatus =
//   | 'CALCULATED'
//   | 'MISSING_DATES'
//   | 'INVALID_DATE_RANGE'
//   | 'ZERO_WORKING_DAYS';

// export interface LeafWorkingDaysInfo {
//   plannedWorkingDays: number;
//   elapsedWorkingDays: number;
//   remainingWorkingDays: number;
//   calculationStatus: PlannedCalculationStatus;
// }

// export interface MilestoneAllocationSummary {
//   totalAllocation: number;
//   allocatedPercentage: number;
//   unallocatedPercentage: number;
//   excessAllocation: number;
//   isValid: boolean;
//   isValidForFinalization: boolean;
//   isProvisional: boolean;
//   isFinalized: boolean;
//   finalizedAt: string | null;
//   warnings: string[];
//   errors: string[];
// }

// export interface TaskProgressNode {
//   taskId: string;
//   projectId: string;
//   parentId: string | null;
//   wbsCode: string;
//   taskName: string;
//   taskType: TaskType;
//   startDate: string | null;
//   endDate: string | null;
//   status: TaskStatus;
//   activePercentage: number | null;
//   manualPercentage: number | null;
//   effectivePercentage: number | null;
//   percentageSource: PercentageSource;
//   allocationStatus: AllocationStatus;
//   allocationWarning: string | null;
//   localPlannedProgress: number | null;
//   localActualProgress: number | null;
//   plannedContribution: number | null;
//   actualContribution: number | null;
//   contributionVariance: number | null;
//   localVariance: number | null;
//   plannedProgress: number | null;
//   actualProgress: number | null;
//   progressVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
//   actualProgressSource: ActualProgressSource | 'AGGREGATED_MEAN' | 'AGGREGATED_SUM';
//   isEstimated: boolean;
//   isProvisional: boolean;
//   isEmptyParent: boolean;
//   childCount: number;
//   calculablePlannedChildCount: number;
//   calculableActualChildCount: number;
//   workingDays: LeafWorkingDaysInfo | null;
//   children: TaskProgressNode[];
// }

// export interface ProjectProgressResponse {
//   projectId: string;
//   projectName: string;
//   description: string;
//   timezone: string;
//   calculationMethodType: CalculationMethod;
//   percentageValidationMode: PercentageValidationMode;
//   isAllocationFinalized: boolean;
//   allocationFinalizedAt: string | null;
//   allocationSummary: MilestoneAllocationSummary | null;
//   startDate: string | null;
//   endDate: string | null;
//   calculationDate: string;
//   isHistoricalAsOfDate: boolean;
//   actualProgressDataLimitation: string | null;
//   plannedProgress: number | null;
//   actualProgress: number | null;
//   progressVariance: number | null;
//   scheduleIndicator: ScheduleIndicator;
//   isProvisional: boolean;
//   totalTaskCount: number;
//   leafTaskCount: number;
//   completedLeafTaskCount: number;
//   behindScheduleLeafTaskCount: number;
//   aheadOfScheduleLeafTaskCount: number;
//   onTrackLeafTaskCount: number;
//   calculationMethod: {
//     type: CalculationMethod;
//     plannedFormula: string;
//     aggregationMethod: string;
//     aggregationLimitation: string;
//     varianceFormula: string;
//     onTrackTolerance: number;
//     statusFallbackMapping: Record<TaskStatus, number>;
//   };
//   actualProgressDataTimestamp: string;
//   calendarSummary: {
//     workingDaysOfWeek: number[];
//     holidaysCount: number;
//     timezone: string;
//   };
//   hierarchy?: TaskProgressNode[];
// }

// export interface TaskSubtreeProgressResponse {
//   projectId: string;
//   projectName: string;
//   timezone: string;
//   calculationMethodType: CalculationMethod;
//   percentageValidationMode: PercentageValidationMode;
//   calculationDate: string;
//   isHistoricalAsOfDate: boolean;
//   actualProgressDataLimitation: string | null;
//   actualProgressDataTimestamp: string;
//   onTrackTolerance: number;
//   task: TaskProgressNode;
// }

// export interface ProjectSummaryItem {
//   project: {
//     projectId: string;
//     projectName: string;
//     description: string;
//     timezone: string;
//     calculationMethod: CalculationMethod;
//     percentageValidationMode: PercentageValidationMode;
//     isAllocationFinalized: boolean;
//     allocationFinalizedAt: string | null;
//     startDate: string | null;
//     endDate: string | null;
//     createdAt: string;
//     updatedAt: string;
//   };
//   progress: {
//     calculationDate: string;
//     plannedProgress: number | null;
//     actualProgress: number | null;
//     progressVariance: number | null;
//     scheduleIndicator: ScheduleIndicator;
//     isProvisional: boolean;
//     allocatedPercentage: number | null;
//     unallocatedPercentage: number | null;
//     excessAllocation: number | null;
//     totalTaskCount: number;
//     leafTaskCount: number;
//     completedLeafTaskCount: number;
//     behindScheduleLeafTaskCount: number;
//   };
// }

// export interface PortfolioOverviewResponse {
//   summary: {
//     totalProjects: number;
//     activeProjects: number;
//     durationProjectsCount: number;
//     milestoneProjectsCount: number;
//     provisionalMilestoneProjectsCount: number;
//     overallPlannedProgress: number | null;
//     overallActualProgress: number | null;
//     overallVariance: number | null;
//     projectsBehindSchedule: number;
//     projectsAheadOfSchedule: number;
//     projectsOnTrack: number;
//     projectsNotApplicable: number;
//   };
//   projects: ProjectSummaryItem[];
// }
//------------------


import {
  AllocationStatus,
  CalculationMethod,
  PercentageSource,
  PercentageValidationMode,
  ScheduleIndicator,
  TaskStatus,
  TaskType
} from './domain';

export type ActualProgressSource =
  | 'EXPLICIT_PERCENTAGE'
  | 'STATUS_FALLBACK'
  | 'UNAVAILABLE';

export type PlannedCalculationStatus =
  | 'CALCULATED'
  | 'MISSING_DATES'
  | 'INVALID_DATE_RANGE'
  | 'ZERO_WORKING_DAYS';

export interface LeafWorkingDaysInfo {
  plannedWorkingDays: number;
  elapsedWorkingDays: number;
  remainingWorkingDays: number;
  calculationStatus: PlannedCalculationStatus;
}

export interface MilestoneAllocationSummary {
  totalAllocation: number;
  allocatedPercentage: number;
  unallocatedPercentage: number;
  excessAllocation: number;
  isValid: boolean;
  isValidForFinalization: boolean;
  isProvisional: boolean;
  isFinalized: boolean;
  finalizedAt: string | null;
  warnings: string[];
  errors: string[];
}

export interface TaskProgressNode {
  taskId: string;
  projectId: string;
  parentId: string | null;
  wbsCode: string;
  taskName: string;
  taskType: TaskType;
  startDate: string | null;
  endDate: string | null;
  status: TaskStatus;
  activePercentage: number | null;
  manualPercentage: number | null;
  effectivePercentage: number | null;
  percentageSource: PercentageSource;
  allocationStatus: AllocationStatus;
  allocationWarning: string | null;
  localPlannedProgress: number | null;
  localActualProgress: number | null;
  plannedContribution: number | null;
  actualContribution: number | null;
  contributionVariance: number | null;
  localVariance: number | null;
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;

  // Attention warning
  requiresAttention: boolean;
  attentionWarning: string | null;

  actualProgressSource:
    | ActualProgressSource
    | 'AGGREGATED_MEAN'
    | 'AGGREGATED_SUM';

  isEstimated: boolean;
  isProvisional: boolean;
  isEmptyParent: boolean;
  childCount: number;
  calculablePlannedChildCount: number;
  calculableActualChildCount: number;
  workingDays: LeafWorkingDaysInfo | null;
  children: TaskProgressNode[];
}

export interface ProjectProgressResponse {
  projectId: string;
  projectName: string;
  description: string;
  timezone: string;
  calculationMethodType: CalculationMethod;
  percentageValidationMode: PercentageValidationMode;
  isAllocationFinalized: boolean;
  allocationFinalizedAt: string | null;
  allocationSummary: MilestoneAllocationSummary | null;
  startDate: string | null;
  endDate: string | null;
  calculationDate: string;
  isHistoricalAsOfDate: boolean;
  actualProgressDataLimitation: string | null;
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;

  // Project-level attention warning
  requiresAttention: boolean;
  attentionWarning: string | null;

  isProvisional: boolean;
  totalTaskCount: number;
  leafTaskCount: number;
  completedLeafTaskCount: number;
  behindScheduleLeafTaskCount: number;
  aheadOfScheduleLeafTaskCount: number;
  onTrackLeafTaskCount: number;

  calculationMethod: {
    type: CalculationMethod;
    plannedFormula: string;
    aggregationMethod: string;
    aggregationLimitation: string;
    varianceFormula: string;
    onTrackTolerance: number;
    statusFallbackMapping: Record<TaskStatus, number>;
  };

  actualProgressDataTimestamp: string;

  calendarSummary: {
    workingDaysOfWeek: number[];
    holidaysCount: number;
    timezone: string;
  };

  hierarchy?: TaskProgressNode[];
}

export interface TaskSubtreeProgressResponse {
  projectId: string;
  projectName: string;
  timezone: string;
  calculationMethodType: CalculationMethod;
  percentageValidationMode: PercentageValidationMode;
  calculationDate: string;
  isHistoricalAsOfDate: boolean;
  actualProgressDataLimitation: string | null;
  actualProgressDataTimestamp: string;
  onTrackTolerance: number;
  task: TaskProgressNode;
}

export interface ProjectSummaryItem {
  project: {
    projectId: string;
    projectName: string;
    description: string;
    timezone: string;
    calculationMethod: CalculationMethod;
    percentageValidationMode: PercentageValidationMode;
    isAllocationFinalized: boolean;
    allocationFinalizedAt: string | null;
    startDate: string | null;
    endDate: string | null;
    createdAt: string;
    updatedAt: string;
  };

  progress: {
    calculationDate: string;
    plannedProgress: number | null;
    actualProgress: number | null;
    progressVariance: number | null;
    scheduleIndicator: ScheduleIndicator;

    // Main dashboard attention warning
    requiresAttention: boolean;
    attentionWarning: string | null;

    isProvisional: boolean;
    allocatedPercentage: number | null;
    unallocatedPercentage: number | null;
    excessAllocation: number | null;
    totalTaskCount: number;
    leafTaskCount: number;
    completedLeafTaskCount: number;
    behindScheduleLeafTaskCount: number;
  };
}

export interface PortfolioOverviewResponse {
  summary: {
    totalProjects: number;
    activeProjects: number;
    durationProjectsCount: number;
    milestoneProjectsCount: number;
    provisionalMilestoneProjectsCount: number;
    overallPlannedProgress: number | null;
    overallActualProgress: number | null;
    overallVariance: number | null;
    projectsBehindSchedule: number;
    projectsAheadOfSchedule: number;
    projectsOnTrack: number;
    projectsNotApplicable: number;
  };

  projects: ProjectSummaryItem[];
}
