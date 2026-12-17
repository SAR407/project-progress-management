import {
  CalculationMethod,
  CreateProjectInput,
  CreateTaskInput,
  PercentageValidationMode,
  TaskStatus,
  TaskType,
  UpdateCalendarInput,
  UpdateLeafProgressInput,
  UpdateProjectInput,
  UpdateTaskInput
} from '../types/domain';
import { ValidationError } from '../utils/errors';

const VALID_CALCULATION_METHODS: ReadonlySet<string> = new Set([
  'DURATION_BASED',
  'MILESTONE_BASED'
]);

const VALID_VALIDATION_MODES: ReadonlySet<string> = new Set([
  'STRICT',
  'NORMALIZATION',
  'FLEXIBLE'
]);

function assertObjectBody(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

function assertOptionalString(
  obj: Record<string, unknown>,
  field: string
): string | undefined {
  const val = obj[field];
  if (val === undefined) {
    return undefined;
  }
  if (typeof val !== 'string') {
    throw new ValidationError(`Field "${field}" must be a string.`);
  }
  return val;
}

function assertOptionalNullableString(
  obj: Record<string, unknown>,
  field: string
): string | null | undefined {
  const val = obj[field];
  if (val === undefined || val === null) {
    return val as null | undefined;
  }
  if (typeof val !== 'string') {
    throw new ValidationError(`Field "${field}" must be a string or null.`);
  }
  return val === '' ? null : val;
}

function assertOptionalNullableNumber(
  obj: Record<string, unknown>,
  field: string
): number | null | undefined {
  const val = obj[field];
  if (val === undefined || val === null) {
    return val as null | undefined;
  }
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new ValidationError(`Field "${field}" must be a finite number or null.`);
  }
  return val;
}

function assertOptionalCalculationMethod(
  obj: Record<string, unknown>
): CalculationMethod | undefined {
  const val = obj.calculationMethod;
  if (val === undefined) {
    return undefined;
  }
  if (typeof val !== 'string' || !VALID_CALCULATION_METHODS.has(val)) {
    throw new ValidationError(
      `Invalid calculationMethod "${String(val)}". Must be DURATION_BASED or MILESTONE_BASED.`
    );
  }
  return val as CalculationMethod;
}

function assertOptionalValidationMode(
  obj: Record<string, unknown>
): PercentageValidationMode | undefined {
  const val = obj.percentageValidationMode;
  if (val === undefined) {
    return undefined;
  }
  if (typeof val !== 'string' || !VALID_VALIDATION_MODES.has(val)) {
    throw new ValidationError(
      `Invalid percentageValidationMode "${String(val)}". Must be STRICT, NORMALIZATION, or FLEXIBLE.`
    );
  }
  return val as PercentageValidationMode;
}

export function parseCreateProjectBody(body: unknown): CreateProjectInput {
  const obj = assertObjectBody(body);
  if (typeof obj.projectName !== 'string' || !obj.projectName.trim()) {
    throw new ValidationError('Field "projectName" is required and must be a non-empty string.');
  }
  return {
    projectId: assertOptionalString(obj, 'projectId'),
    projectName: obj.projectName,
    description: assertOptionalString(obj, 'description'),
    timezone: assertOptionalString(obj, 'timezone'),
    calculationMethod: assertOptionalCalculationMethod(obj),
    percentageValidationMode: assertOptionalValidationMode(obj),
    startDate: assertOptionalNullableString(obj, 'startDate'),
    endDate: assertOptionalNullableString(obj, 'endDate')
  };
}

export function parseUpdateProjectBody(body: unknown): UpdateProjectInput {
  const obj = assertObjectBody(body);
  const result: UpdateProjectInput = {};

  if (obj.projectName !== undefined) {
    if (typeof obj.projectName !== 'string' || !obj.projectName.trim()) {
      throw new ValidationError('Field "projectName" must be a non-empty string.');
    }
    result.projectName = obj.projectName;
  }
  if (obj.description !== undefined) {
    result.description = assertOptionalString(obj, 'description');
  }
  if (obj.timezone !== undefined) {
    result.timezone = assertOptionalString(obj, 'timezone');
  }
  if (obj.calculationMethod !== undefined) {
    result.calculationMethod = assertOptionalCalculationMethod(obj);
  }
  if (obj.percentageValidationMode !== undefined) {
    result.percentageValidationMode = assertOptionalValidationMode(obj);
  }
  if (obj.startDate !== undefined) {
    result.startDate = assertOptionalNullableString(obj, 'startDate');
  }
  if (obj.endDate !== undefined) {
    result.endDate = assertOptionalNullableString(obj, 'endDate');
  }

  if (Object.keys(result).length === 0) {
    throw new ValidationError('At least one project field must be provided for update.');
  }
  return result;
}

export function parseCreateTaskBody(body: unknown): CreateTaskInput {
  const obj = assertObjectBody(body);
  if (typeof obj.taskName !== 'string' || !obj.taskName.trim()) {
    throw new ValidationError('Field "taskName" is required and must be a non-empty string.');
  }
  if (typeof obj.taskType !== 'string') {
    throw new ValidationError('Field "taskType" is required (PHASE, TASK_GROUP, or LEAF_TASK).');
  }

  return {
    taskId: assertOptionalString(obj, 'taskId'),
    parentId: assertOptionalNullableString(obj, 'parentId'),
    taskName: obj.taskName,
    taskType: obj.taskType as TaskType,
    startDate: assertOptionalNullableString(obj, 'startDate'),
    endDate: assertOptionalNullableString(obj, 'endDate'),
    status: assertOptionalString(obj, 'status') as TaskStatus | undefined,
    activePercentage: assertOptionalNullableNumber(obj, 'activePercentage'),
    manualPercentage: assertOptionalNullableNumber(obj, 'manualPercentage')
  };
}

export function parseUpdateTaskBody(body: unknown): UpdateTaskInput {
  const obj = assertObjectBody(body);
  const result: UpdateTaskInput = {};

  if (obj.parentId !== undefined) {
    result.parentId = assertOptionalNullableString(obj, 'parentId');
  }
  if (obj.taskName !== undefined) {
    if (typeof obj.taskName !== 'string' || !obj.taskName.trim()) {
      throw new ValidationError('Field "taskName" must be a non-empty string.');
    }
    result.taskName = obj.taskName;
  }
  if (obj.taskType !== undefined) {
    result.taskType = assertOptionalString(obj, 'taskType') as TaskType;
  }
  if (obj.startDate !== undefined) {
    result.startDate = assertOptionalNullableString(obj, 'startDate');
  }
  if (obj.endDate !== undefined) {
    result.endDate = assertOptionalNullableString(obj, 'endDate');
  }
  if (obj.status !== undefined) {
    result.status = assertOptionalString(obj, 'status') as TaskStatus;
  }
  if (obj.activePercentage !== undefined) {
    result.activePercentage = assertOptionalNullableNumber(obj, 'activePercentage');
  }
  if (obj.manualPercentage !== undefined) {
    result.manualPercentage = assertOptionalNullableNumber(obj, 'manualPercentage');
  }

  if (Object.keys(result).length === 0) {
    throw new ValidationError('At least one task field must be provided for update.');
  }
  return result;
}

export function parseUpdateLeafProgressBody(body: unknown): UpdateLeafProgressInput {
  const obj = assertObjectBody(body);
  const result: UpdateLeafProgressInput = {};

  if (obj.activePercentage !== undefined) {
    result.activePercentage = assertOptionalNullableNumber(obj, 'activePercentage');
  }
  if (obj.status !== undefined) {
    if (typeof obj.status !== 'string') {
      throw new ValidationError('Field "status" must be a valid status string.');
    }
    result.status = obj.status as TaskStatus;
  }

  if (result.activePercentage === undefined && result.status === undefined) {
    throw new ValidationError('Provide "activePercentage" and/or "status" in request body.');
  }
  return result;
}

export function parseUpdateCalendarBody(body: unknown): UpdateCalendarInput {
  const obj = assertObjectBody(body);
  const result: UpdateCalendarInput = {};

  if (obj.workingDaysOfWeek !== undefined) {
    if (!Array.isArray(obj.workingDaysOfWeek)) {
      throw new ValidationError('Field "workingDaysOfWeek" must be an array of integers 0-6.');
    }
    result.workingDaysOfWeek = obj.workingDaysOfWeek as number[];
  }

  if (obj.holidays !== undefined) {
    if (!Array.isArray(obj.holidays)) {
      throw new ValidationError('Field "holidays" must be an array.');
    }
    result.holidays = obj.holidays;
  }

  if (obj.timezone !== undefined) {
    if (typeof obj.timezone !== 'string' || !obj.timezone.trim()) {
      throw new ValidationError('Field "timezone" must be a non-empty IANA timezone string.');
    }
    result.timezone = obj.timezone;
  }

  if (Object.keys(result).length === 0) {
    throw new ValidationError(
      'At least one of workingDaysOfWeek, holidays, or timezone must be provided.'
    );
  }
  return result;
}

export function parseBooleanQuery(
  value: unknown,
  fieldName: string,
  defaultValue: boolean
): boolean {
  if (value === undefined) {
    return defaultValue;
  }
  if (value === 'true' || value === true) {
    return true;
  }
  if (value === 'false' || value === false) {
    return false;
  }
  throw new ValidationError(`Query parameter "${fieldName}" must be "true" or "false".`);
}
