import { ScheduleIndicator, TaskStatus, TaskType } from './domain';

export type ActualProgressSource = 'EXPLICIT_PERCENTAGE' | 'STATUS_FALLBACK' | 'UNAVAILABLE';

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

export interface TaskProgressNode {
  taskId: string;
  projectId: string;
  parentId: string | null;
  taskName: string;
  taskType: TaskType;
  startDate: string | null;
  endDate: string | null;
  status: TaskStatus;
  activePercentage: number | null;
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  actualProgressSource: ActualProgressSource | 'AGGREGATED_MEAN';
  isEstimated: boolean;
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
  startDate: string | null;
  endDate: string | null;
  calculationDate: string;
  isHistoricalAsOfDate: boolean;
  actualProgressDataLimitation: string | null;
  plannedProgress: number | null;
  actualProgress: number | null;
  progressVariance: number | null;
  scheduleIndicator: ScheduleIndicator;
  totalTaskCount: number;
  leafTaskCount: number;
  completedLeafTaskCount: number;
  behindScheduleLeafTaskCount: number;
  aheadOfScheduleLeafTaskCount: number;
  onTrackLeafTaskCount: number;
  calculationMethod: {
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
