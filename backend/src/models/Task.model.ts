import mongoose, { Document, Schema } from 'mongoose';
import { TaskStatus, TaskType } from '../types/domain';

export interface ITaskDocument extends Document {
  taskId: string;
  projectId: string;
  parentId: string | null;
  taskName: string;
  taskType: TaskType;
  startDate: Date | null;
  endDate: Date | null;
  status: TaskStatus;
  activePercentage: number | null;
  manualPercentage: number | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITaskDocument>(
  {
    taskId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    projectId: {
      type: String,
      required: true,
      trim: true
    },
    parentId: {
      type: String,
      default: null,
      trim: true
    },
    taskName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200
    },
    taskType: {
      type: String,
      required: true,
      enum: ['PHASE', 'TASK_GROUP', 'LEAF_TASK']
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      required: true,
      enum: ['NOT_STARTED', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CLOSED'],
      default: 'NOT_STARTED'
    },
    activePercentage: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },
    manualPercentage: {
      type: Number,
      default: null,
      min: 0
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

// Recommended compound indexes for project-scoped hierarchy & bulk fetches
taskSchema.index({ projectId: 1, taskId: 1 }, { unique: true });
taskSchema.index({ projectId: 1, parentId: 1 });
taskSchema.index({ projectId: 1, isDeleted: 1 });

export const TaskModel = mongoose.model<ITaskDocument>('Task', taskSchema);
