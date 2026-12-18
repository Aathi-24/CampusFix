import mongoose, { Document, Schema } from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '../utils/constants';

export interface IAttachment {
  url: string;
  publicId?: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface IStatusHistoryEntry {
  previousStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  updatedBy: mongoose.Types.ObjectId;
  note?: string;
  timestamp: Date;
}

export interface IComplaint extends Document {
  _id: mongoose.Types.ObjectId;
  complaintId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  location: string;
  room?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  submittedBy: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId | null;
  resolvedAt?: Date | null;
  attachments: IAttachment[];
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false }
);

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    previousStatus: {
      type: String,
      enum: [...Object.values(COMPLAINT_STATUSES), null],
      default: null,
    },
    newStatus: {
      type: String,
      enum: Object.values(COMPLAINT_STATUSES),
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: { type: String, trim: true, maxlength: 500 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new Schema<IComplaint>(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    room: {
      type: String,
      trim: true,
      maxlength: [60, 'Room cannot exceed 60 characters'],
    },
    priority: {
      type: String,
      enum: Object.values(COMPLAINT_PRIORITIES),
      default: COMPLAINT_PRIORITIES.MEDIUM,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(COMPLAINT_STATUSES),
      default: COMPLAINT_STATUSES.OPEN,
      required: true,
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ submittedBy: 1, createdAt: -1 });
complaintSchema.index({ assignedTo: 1, status: 1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ priority: 1 });
complaintSchema.index({ createdAt: -1 });

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema);
