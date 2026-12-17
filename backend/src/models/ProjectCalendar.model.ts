import mongoose, { Document, Schema } from 'mongoose';
import { HolidayDetail } from '../types/domain';

export interface IProjectCalendarDocument extends Document {
  projectId: string;
  workingDaysOfWeek: number[];
  holidays: string[];
  holidayDetails: HolidayDetail[];
  timezone: string;
  updatedAt: Date;
}

const holidayDetailSchema = new Schema<HolidayDetail>(
  {
    date: { type: String, required: true, trim: true },
    name: { type: String, required: false, default: 'Public Holiday', trim: true }
  },
  { _id: false }
);

const projectCalendarSchema = new Schema<IProjectCalendarDocument>(
  {
    projectId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    workingDaysOfWeek: {
      type: [Number],
      required: true,
      default: [1, 2, 3, 4, 5]
    },
    holidays: {
      type: [String],
      required: true,
      default: []
    },
    holidayDetails: {
      type: [holidayDetailSchema],
      required: true,
      default: []
    },
    timezone: {
      type: String,
      required: true,
      default: 'UTC',
      trim: true
    }
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    versionKey: false
  }
);

export const ProjectCalendarModel = mongoose.model<IProjectCalendarDocument>(
  'ProjectCalendar',
  projectCalendarSchema
);
