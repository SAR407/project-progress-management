import mongoose, { Document, Schema } from 'mongoose';
import { CalculationMethod, PercentageValidationMode } from '../types/domain';

export interface IProjectDocument extends Document {
  projectId: string;
  projectName: string;
  description: string;
  timezone: string;
  calculationMethod: CalculationMethod;
  percentageValidationMode: PercentageValidationMode;
  isAllocationFinalized: boolean;
  allocationFinalizedAt: Date | null;
  startDate: Date | null;
  endDate: Date | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProjectDocument>(
  {
    projectId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    projectName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000
    },
    timezone: {
      type: String,
      required: true,
      default: 'UTC',
      trim: true
    },
    calculationMethod: {
      type: String,
      required: true,
      enum: ['DURATION_BASED', 'MILESTONE_BASED'],
      default: 'DURATION_BASED'
    },
    percentageValidationMode: {
      type: String,
      required: true,
      enum: ['STRICT', 'NORMALIZATION', 'FLEXIBLE'],
      default: 'STRICT'
    },
    isAllocationFinalized: {
      type: Boolean,
      required: true,
      default: false
    },
    allocationFinalizedAt: {
      type: Date,
      default: null
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    isDeleted: {
      type: Boolean,
      required: true,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

projectSchema.index({ isDeleted: 1, updatedAt: -1 });

export const ProjectModel = mongoose.model<IProjectDocument>('Project', projectSchema);
