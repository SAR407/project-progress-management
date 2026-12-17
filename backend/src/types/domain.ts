export type TaskType = 'PHASE' | 'TASK_GROUP' | 'LEAF_TASK';

export type TaskStatus = 'NOT_STARTED' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CLOSED';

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
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateProjectInput {
  projectName?: string;
  description?: string;
  timezone?: string;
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
}

export interface UpdateTaskInput {
  parentId?: string | null;
  taskName?: string;
  taskType?: TaskType;
  startDate?: string | null;
  endDate?: string | null;
  status?: TaskStatus;
  activePercentage?: number | null;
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
