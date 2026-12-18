export type TaskType = 'PHASE' | 'TASK_GROUP' | 'LEAF_TASK';

export type TaskStatus = 'NOT_STARTED' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CLOSED';

export type CalculationMethod = 'DURATION_BASED' | 'MILESTONE_BASED';

export type PercentageValidationMode = 'STRICT' | 'NORMALIZATION' | 'FLEXIBLE';

export type PercentageSource = 'MANUAL' | 'AUTO' | 'NORMALIZED' | 'DURATION_BASED';

export type AllocationStatus =
  | 'VALID'
  | 'INCOMPLETE'
  | 'OVER_ALLOCATED'
  | 'NORMALIZED'
  | 'INVALID'
  | 'NOT_APPLICABLE';

export type ScheduleIndicator =
  | 'AHEAD_OF_SCHEDULE'
  | 'ON_TRACK'
  | 'BEHIND_SCHEDULE'
  | 'NOT_APPLICABLE';

export interface ProjectDTO {
  projectId: string;
  projectName: string;
  description: string;
  timezone: string;
  calculationMethod?: CalculationMethod;
  percentageValidationMode?: PercentageValidationMode;
  isAllocationFinalized?: boolean;
  allocationFinalizedAt?: string | null;
  startDate: string | null;
  endDate: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDTO {
  taskId: string;
  projectId: string;
  parentId: string | null;
  taskName: string;
  taskType: TaskType;
  startDate: string | null;
  endDate: string | null;
  status: TaskStatus;
  activePercentage: number | null;
  manualPercentage?: number | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HolidayDetail {
  date: string; // YYYY-MM-DD
  name: string;
}

export interface ProjectCalendarDTO {
  projectId: string;
  workingDaysOfWeek: number[]; // 0 (Sun) to 6 (Sat)
  holidays: string[]; // YYYY-MM-DD sorted unique strings
  holidayDetails: HolidayDetail[];
  timezone: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  projectId?: string;
  projectName: string;
  description?: string;
  timezone?: string;
  calculationMethod?: CalculationMethod;
  percentageValidationMode?: PercentageValidationMode;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateProjectInput {
  projectName?: string;
  description?: string;
  timezone?: string;
  calculationMethod?: CalculationMethod;
  percentageValidationMode?: PercentageValidationMode;
  isAllocationFinalized?: boolean;
  allocationFinalizedAt?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface CreateTaskInput {
  taskId?: string;
  parentId?: string | null;
  taskName: string;
  taskType: TaskType;
  startDate?: string | null;
  endDate?: string | null;
  status?: TaskStatus;
  activePercentage?: number | null;
  manualPercentage?: number | null;
}

export interface UpdateTaskInput {
  parentId?: string | null;
  taskName?: string;
  taskType?: TaskType;
  startDate?: string | null;
  endDate?: string | null;
  status?: TaskStatus;
  activePercentage?: number | null;
  manualPercentage?: number | null;
}

export interface UpdateLeafProgressInput {
  activePercentage?: number | null;
  status?: TaskStatus;
}

export interface UpdateCalendarInput {
  workingDaysOfWeek?: number[];
  holidays?: Array<string | HolidayDetail>;
  timezone?: string;
}
