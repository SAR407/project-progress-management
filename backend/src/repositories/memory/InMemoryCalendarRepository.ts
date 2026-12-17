import { ProjectCalendarDTO, UpdateCalendarInput } from '../../types/domain';
import {
  normalizeHolidays,
  normalizeWorkingDays
} from '../../utils/calendarNormalizer';
import { ICalendarRepository } from '../interfaces';

export class InMemoryCalendarRepository implements ICalendarRepository {
  private readonly store = new Map<string, ProjectCalendarDTO>();

  async findByProjectId(projectId: string): Promise<ProjectCalendarDTO | null> {
    const existing = this.store.get(projectId);
    if (!existing) {
      return null;
    }
    return {
      ...existing,
      workingDaysOfWeek: [...existing.workingDaysOfWeek],
      holidays: [...existing.holidays],
      holidayDetails: existing.holidayDetails.map((d) => ({ ...d }))
    };
  }

  async findByProjectIds(projectIds: string[]): Promise<ProjectCalendarDTO[]> {
    const results: ProjectCalendarDTO[] = [];
    for (const pid of projectIds) {
      const item = await this.findByProjectId(pid);
      if (item) {
        results.push(item);
      }
    }
    return results;
  }

  async upsert(
    projectId: string,
    input: Required<UpdateCalendarInput>
  ): Promise<ProjectCalendarDTO> {
    const workingDaysOfWeek = normalizeWorkingDays(input.workingDaysOfWeek);
    const { holidays, holidayDetails } = normalizeHolidays(input.holidays);

    const record: ProjectCalendarDTO = {
      projectId,
      workingDaysOfWeek,
      holidays,
      holidayDetails,
      timezone: input.timezone,
      updatedAt: new Date().toISOString()
    };

    this.store.set(projectId, record);
    return {
      ...record,
      workingDaysOfWeek: [...record.workingDaysOfWeek],
      holidays: [...record.holidays],
      holidayDetails: record.holidayDetails.map((d) => ({ ...d }))
    };
  }

  clear(): void {
    this.store.clear();
  }
}
