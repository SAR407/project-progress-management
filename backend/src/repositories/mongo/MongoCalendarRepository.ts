import { ProjectCalendarModel } from '../../models/ProjectCalendar.model';
import {
  HolidayDetail,
  ProjectCalendarDTO,
  UpdateCalendarInput
} from '../../types/domain';
import {
  normalizeHolidays,
  normalizeWorkingDays
} from '../../utils/calendarNormalizer';
import { ICalendarRepository } from '../interfaces';

const CALENDAR_PROJECTION =
  '-_id projectId workingDaysOfWeek holidays holidayDetails timezone updatedAt';

interface LeanCalendarRecord {
  projectId: string;
  workingDaysOfWeek: number[];
  holidays: string[];
  holidayDetails?: HolidayDetail[];
  timezone: string;
  updatedAt: Date;
}

function mapCalendar(doc: LeanCalendarRecord): ProjectCalendarDTO {
  const details =
    doc.holidayDetails && doc.holidayDetails.length > 0
      ? doc.holidayDetails.map((d) => ({ date: d.date, name: d.name || 'Public Holiday' }))
      : (doc.holidays || []).map((date) => ({ date, name: 'Public Holiday' }));

  return {
    projectId: doc.projectId,
    workingDaysOfWeek: [...doc.workingDaysOfWeek].sort((a, b) => a - b),
    holidays: [...doc.holidays].sort(),
    holidayDetails: details,
    timezone: doc.timezone,
    updatedAt: doc.updatedAt.toISOString()
  };
}

export class MongoCalendarRepository implements ICalendarRepository {
  async findByProjectId(projectId: string): Promise<ProjectCalendarDTO | null> {
    const doc = await ProjectCalendarModel.findOne({ projectId })
      .select(CALENDAR_PROJECTION)
      .lean<LeanCalendarRecord | null>();

    return doc ? mapCalendar(doc) : null;
  }

  async findByProjectIds(projectIds: string[]): Promise<ProjectCalendarDTO[]> {
    if (projectIds.length === 0) {
      return [];
    }
    const docs = await ProjectCalendarModel.find({
      projectId: { $in: projectIds }
    })
      .select(CALENDAR_PROJECTION)
      .lean<LeanCalendarRecord[]>();

    return docs.map(mapCalendar);
  }

  async upsert(
    projectId: string,
    input: Required<UpdateCalendarInput>
  ): Promise<ProjectCalendarDTO> {
    const workingDaysOfWeek = normalizeWorkingDays(input.workingDaysOfWeek);
    const { holidays, holidayDetails } = normalizeHolidays(input.holidays);

    const updated = await ProjectCalendarModel.findOneAndUpdate(
      { projectId },
      {
        $set: {
          projectId,
          workingDaysOfWeek,
          holidays,
          holidayDetails,
          timezone: input.timezone
        }
      },
      { new: true, upsert: true, runValidators: true }
    )
      .select(CALENDAR_PROJECTION)
      .lean<LeanCalendarRecord>();

    return mapCalendar(updated);
  }
}
