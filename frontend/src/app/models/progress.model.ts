export type TaskType = 'PHASE' | 'TASK_GROUP' | 'LEAF_TASK';

export type TaskStatus =
  | 'NOT_STARTED'
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CLOSED';

export type ScheduleIndicator =
  | 'AHEAD_OF_SCHEDULE'
  | 'ON_TRACK'
  | 'BEHIND_SCHEDULE'
  | 'NOT_APPLICABLE';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  summary?: PortfolioSummary;
  meta?: { count: number };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface Project {
  projectId: string;
  projectName: string;
  description: string;
  timezone: string;
  startDate: string | null;
  endDate: string | null;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummaryItem {
  project: Project;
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

export interface PortfolioSummary {
  totalProjects: number;
  activeProjects: number;
  overallPlannedProgress: number | null;
  overallActualProgress: number | null;
  overallVariance: number | null;
  projectsBehindSchedule: number;
  projectsAheadOfSchedule: number;
  projectsOnTrack: number;
  projectsNotApplicable: number;
}

export interface PortfolioOverview {
  summary: PortfolioSummary;
  projects: ProjectSummaryItem[];
}

export interface Task {
  taskId: string;
  projectId: string;
  parentId: string | null;
  taskName: string;
  taskType: TaskType;
  startDate: string | null;
  endDate: string | null;
  status: TaskStatus;
  activePercentage: number | null;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeafWorkingDaysInfo {
  plannedWorkingDays: number;
  elapsedWorkingDays: number;
  remainingWorkingDays: number;
  calculationStatus:
    | 'CALCULATED'
    | 'MISSING_DATES'
    | 'INVALID_DATE_RANGE'
    | 'ZERO_WORKING_DAYS';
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
  actualProgressSource:
    | 'EXPLICIT_PERCENTAGE'
    | 'STATUS_FALLBACK'
    | 'UNAVAILABLE'
    | 'AGGREGATED_MEAN';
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

export interface HolidayDetail {
  date: string;
  name: string;
}

export interface ProjectCalendar {
  projectId: string;
  workingDaysOfWeek: number[];
  holidays: string[];
  holidayDetails: HolidayDetail[];
  timezone: string;
  updatedAt: string;
}

export interface CreateProjectPayload {
  projectName: string;
  description?: string;
  timezone?: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateProjectPayload {
  projectName?: string;
  description?: string;
  timezone?: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface CreateTaskPayload {
  parentId?: string | null;
  taskName: string;
  taskType: TaskType;
  startDate?: string | null;
  endDate?: string | null;
  status?: TaskStatus;
  activePercentage?: number | null;
}

export interface UpdateTaskPayload {
  parentId?: string | null;
  taskName?: string;
  taskType?: TaskType;
  startDate?: string | null;
  endDate?: string | null;
  status?: TaskStatus;
  activePercentage?: number | null;
}

export interface UpdateLeafProgressPayload {
  activePercentage?: number | null;
  status?: TaskStatus;
}

export interface UpdateCalendarPayload {
  workingDaysOfWeek: number[];
  holidays: Array<string | HolidayDetail>;
  timezone: string;
}

export interface LeafProgressUpdateResponse {
  task: Task;
  taskProgress: TaskProgressNode | null;
  projectProgress: {
    plannedProgress: number | null;
    actualProgress: number | null;
    progressVariance: number | null;
    scheduleIndicator: ScheduleIndicator;
  };
}

export const COMMON_TIMEZONES: readonly string[] = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Europe/Madrid',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney'
];

export const TASK_STATUS_OPTIONS: readonly { value: TaskStatus; label: string; fallback: number }[] = [
  { value: 'NOT_STARTED', label: 'Not Started', fallback: 0 },
  { value: 'OPEN', label: 'Open', fallback: 0 },
  { value: 'IN_PROGRESS', label: 'In Progress', fallback: 50 },
  { value: 'COMPLETED', label: 'Completed', fallback: 100 },
  { value: 'CLOSED', label: 'Closed', fallback: 100 }
];

export const WEEKDAYS: readonly { value: number; shortLabel: string; label: string }[] = [
  { value: 1, shortLabel: 'Mon', label: 'Monday' },
  { value: 2, shortLabel: 'Tue', label: 'Tuesday' },
  { value: 3, shortLabel: 'Wed', label: 'Wednesday' },
  { value: 4, shortLabel: 'Thu', label: 'Thursday' },
  { value: 5, shortLabel: 'Fri', label: 'Friday' },
  { value: 6, shortLabel: 'Sat', label: 'Saturday' },
  { value: 0, shortLabel: 'Sun', label: 'Sunday' }
];
