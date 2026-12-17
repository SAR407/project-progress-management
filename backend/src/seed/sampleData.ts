import {
  CreateProjectInput,
  CreateTaskInput,
  HolidayDetail
} from '../types/domain';

export const SAMPLE_PROJECT_ID = 'proj-website-dev';

export const SAMPLE_PROJECT: CreateProjectInput & { projectId: string } = {
  projectId: SAMPLE_PROJECT_ID,
  projectName: 'Website Development Project',
  description:
    'Sample end-to-end website delivery project demonstrating multi-level phase, task group, and leaf task duration-based progress tracking.',
  timezone: 'UTC',
  startDate: '2026-11-23',
  endDate: '2027-01-08'
};

export const SAMPLE_CALENDAR: {
  workingDaysOfWeek: number[];
  holidays: HolidayDetail[];
  timezone: string;
} = {
  workingDaysOfWeek: [1, 2, 3, 4, 5],
  holidays: [
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2027-01-01', name: "New Year's Day" }
  ],
  timezone: 'UTC'
};

export const SAMPLE_TASKS: Array<CreateTaskInput & { taskId: string }> = [
  // Phase 1: Planning Phase
  {
    taskId: 'task-phase-planning',
    parentId: null,
    taskName: 'Planning Phase',
    taskType: 'PHASE',
    startDate: '2026-11-23',
    endDate: '2026-12-04',
    status: 'COMPLETED',
    activePercentage: null
  },
  {
    taskId: 'task-group-req-analysis',
    parentId: 'task-phase-planning',
    taskName: 'Requirement Analysis',
    taskType: 'TASK_GROUP',
    startDate: '2026-11-23',
    endDate: '2026-12-01',
    status: 'COMPLETED',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-req-gathering',
    parentId: 'task-group-req-analysis',
    taskName: 'Requirement Gathering',
    taskType: 'LEAF_TASK',
    startDate: '2026-11-23',
    endDate: '2026-11-27',
    status: 'COMPLETED',
    activePercentage: 100
  },
  {
    taskId: 'task-leaf-req-doc',
    parentId: 'task-group-req-analysis',
    taskName: 'Requirement Documentation',
    taskType: 'LEAF_TASK',
    startDate: '2026-11-26',
    endDate: '2026-12-01',
    status: 'COMPLETED',
    activePercentage: 100
  },
  {
    taskId: 'task-group-project-design',
    parentId: 'task-phase-planning',
    taskName: 'Project Design',
    taskType: 'TASK_GROUP',
    startDate: '2026-11-30',
    endDate: '2026-12-04',
    status: 'COMPLETED',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-ui-design',
    parentId: 'task-group-project-design',
    taskName: 'UI Design',
    taskType: 'LEAF_TASK',
    startDate: '2026-11-30',
    endDate: '2026-12-04',
    status: 'COMPLETED',
    activePercentage: 100
  },
  {
    taskId: 'task-leaf-db-design',
    parentId: 'task-group-project-design',
    taskName: 'Database Design',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-01',
    endDate: '2026-12-04',
    status: 'COMPLETED',
    activePercentage: 100
  },

  // Phase 2: Development Phase
  {
    taskId: 'task-phase-development',
    parentId: null,
    taskName: 'Development Phase',
    taskType: 'PHASE',
    startDate: '2026-12-07',
    endDate: '2026-12-23',
    status: 'IN_PROGRESS',
    activePercentage: null
  },
  {
    taskId: 'task-group-frontend-dev',
    parentId: 'task-phase-development',
    taskName: 'Frontend Development',
    taskType: 'TASK_GROUP',
    startDate: '2026-12-07',
    endDate: '2026-12-22',
    status: 'IN_PROGRESS',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-dashboard-dev',
    parentId: 'task-group-frontend-dev',
    taskName: 'Dashboard Development',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-07',
    endDate: '2026-12-18',
    status: 'IN_PROGRESS',
    activePercentage: 85
  },
  {
    taskId: 'task-leaf-form-dev',
    parentId: 'task-group-frontend-dev',
    taskName: 'Form Development',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-09',
    endDate: '2026-12-22',
    status: 'IN_PROGRESS',
    activePercentage: 30
  },
  {
    taskId: 'task-group-backend-dev',
    parentId: 'task-phase-development',
    taskName: 'Backend Development',
    taskType: 'TASK_GROUP',
    startDate: '2026-12-07',
    endDate: '2026-12-23',
    status: 'IN_PROGRESS',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-api-dev',
    parentId: 'task-group-backend-dev',
    taskName: 'API Development',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-07',
    endDate: '2026-12-18',
    status: 'IN_PROGRESS',
    activePercentage: 80
  },
  {
    taskId: 'task-leaf-db-integration',
    parentId: 'task-group-backend-dev',
    taskName: 'Database Integration',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-10',
    endDate: '2026-12-23',
    status: 'IN_PROGRESS',
    activePercentage: null // Demonstrates status-based fallback (50%)
  },

  // Phase 3: Testing Phase
  {
    taskId: 'task-phase-testing',
    parentId: null,
    taskName: 'Testing Phase',
    taskType: 'PHASE',
    startDate: '2026-12-14',
    endDate: '2027-01-08',
    status: 'OPEN',
    activePercentage: null
  },
  {
    taskId: 'task-group-functional-testing',
    parentId: 'task-phase-testing',
    taskName: 'Functional Testing',
    taskType: 'TASK_GROUP',
    startDate: '2026-12-14',
    endDate: '2026-12-30',
    status: 'OPEN',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-unit-testing',
    parentId: 'task-group-functional-testing',
    taskName: 'Unit Testing',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-14',
    endDate: '2026-12-24',
    status: 'IN_PROGRESS',
    activePercentage: 15
  },
  {
    taskId: 'task-leaf-integration-testing',
    parentId: 'task-group-functional-testing',
    taskName: 'Integration Testing',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-21',
    endDate: '2026-12-30',
    status: 'NOT_STARTED',
    activePercentage: null
  },
  {
    taskId: 'task-group-deployment',
    parentId: 'task-phase-testing',
    taskName: 'Deployment',
    taskType: 'TASK_GROUP',
    startDate: '2026-12-28',
    endDate: '2027-01-08',
    status: 'NOT_STARTED',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-prod-setup',
    parentId: 'task-group-deployment',
    taskName: 'Production Setup',
    taskType: 'LEAF_TASK',
    startDate: '2026-12-28',
    endDate: '2026-12-31',
    status: 'NOT_STARTED',
    activePercentage: null
  },
  {
    taskId: 'task-leaf-final-deployment',
    parentId: 'task-group-deployment',
    taskName: 'Final Deployment',
    taskType: 'LEAF_TASK',
    startDate: '2027-01-04',
    endDate: '2027-01-08',
    status: 'NOT_STARTED',
    activePercentage: null
  }
];
