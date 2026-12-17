import { DEFAULT_WORKING_DAYS_OF_WEEK } from '../config/progressConfig';
import {
  ICalendarRepository,
  IProjectRepository
} from '../repositories/interfaces';
import { ProjectCalendarDTO, UpdateCalendarInput } from '../types/domain';
import {
  normalizeHolidays,
  normalizeWorkingDays
} from '../utils/calendarNormalizer';
import { isValidTimeZone } from '../utils/dateCalendar';
import { NotFoundError, ValidationError } from '../utils/errors';

export class CalendarService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly calendarRepo: ICalendarRepository
  ) {}

  async getCalendar(projectId: string): Promise<ProjectCalendarDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const existing = await this.calendarRepo.findByProjectId(projectId);
    if (existing) {
      return existing;
    }

    return this.calendarRepo.upsert(projectId, {
      workingDaysOfWeek: [...DEFAULT_WORKING_DAYS_OF_WEEK],
      holidays: [],
      timezone: project.timezone
    });
  }

  async updateCalendar(
    projectId: string,
    input: UpdateCalendarInput
  ): Promise<ProjectCalendarDTO> {
    const project = await this.projectRepo.findActiveById(projectId);
    if (!project) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }

    const existing = await this.calendarRepo.findByProjectId(projectId);

    const workingDaysOfWeek =
      input.workingDaysOfWeek !== undefined
        ? normalizeWorkingDays(input.workingDaysOfWeek)
        : existing?.workingDaysOfWeek ?? [...DEFAULT_WORKING_DAYS_OF_WEEK];

    const holidays =
      input.holidays !== undefined
        ? normalizeHolidays(input.holidays).holidayDetails
        : existing?.holidayDetails ?? existing?.holidays ?? [];

    const timezone =
      input.timezone !== undefined
        ? input.timezone.trim()
        : existing?.timezone ?? project.timezone;

    if (!isValidTimeZone(timezone)) {
      throw new ValidationError(`Invalid IANA timezone "${timezone}".`);
    }

    const updated = await this.calendarRepo.upsert(projectId, {
      workingDaysOfWeek,
      holidays,
      timezone
    });

    if (timezone !== project.timezone) {
      await this.projectRepo.update(projectId, { timezone });
    }

    return updated;
  }
}
