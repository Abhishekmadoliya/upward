import mongoose, { Schema, Document } from 'mongoose';
import { UserRole } from '@fitpro/constants';

export interface IUser extends Document {
  clerkUserId: string;
  role: UserRole | null;
  name: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  consentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true, index: true },
    role: { type: String, enum: Object.values(UserRole), default: null },
    name: { type: String, required: true, default: 'User' },
    phone: { type: String, default: '' },
    email: { type: String },
    avatarUrl: { type: String },
    consentAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUser>('User', UserSchema);
