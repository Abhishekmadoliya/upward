import mongoose, { Schema, Document, Types } from 'mongoose';
import { LeadStatus } from '@fitpro/constants';

export interface ILead extends Document {
  trainerId: Types.ObjectId;
  name: string;
  phone: string;
  goal: string;
  note?: string;
  status: LeadStatus;
  createdAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    goal: { type: String, required: true },
    note: { type: String },
    status: { type: String, enum: Object.values(LeadStatus), default: LeadStatus.NEW, index: true },
  },
  { timestamps: true }
);
LeadSchema.index({ trainerId: 1, createdAt: -1 });

export const LeadModel = mongoose.model<ILead>('Lead', LeadSchema);
