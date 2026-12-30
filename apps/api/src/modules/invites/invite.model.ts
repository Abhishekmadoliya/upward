import mongoose, { Schema, Document, Types } from 'mongoose';
import { InviteStatus } from '@fitpro/constants';

export interface IInvite extends Document {
  trainerId: Types.ObjectId;
  token: string;
  name?: string;
  phone?: string;
  email?: string;
  goal?: string;
  status: InviteStatus;
  expiresAt: Date;
}

const InviteSchema = new Schema<IInvite>(
  {
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true, unique: true },
    name: { type: String },
    phone: { type: String },
    email: { type: String, lowercase: true, trim: true },
    goal: { type: String },
    status: { type: String, enum: Object.values(InviteStatus), default: InviteStatus.PENDING },
    expiresAt: { type: Date, required: true, expires: 0 }, // TTL index
  },
  { timestamps: true }
);

export const InviteModel = mongoose.model<IInvite>('Invite', InviteSchema);
