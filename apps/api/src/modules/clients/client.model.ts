import mongoose, { Schema, Document, Types } from 'mongoose';
import { ClientStatus, FoodPreference } from '@fitpro/constants';

export interface IClientProfile extends Document {
  userId: Types.ObjectId;
  trainerId?: Types.ObjectId | null;
  age?: number;
  goal: string;
  targetWeightKg?: number;
  heightCm: number;
  currentWeightKg?: number;
  conditions: string[];
  allergies: string[];
  foodPreference: FoodPreference;
  lifestyle?: string;
  tags: string[];
  trainerNotes?: string;
  isManaged: boolean;
  status: ClientStatus;
}

const ClientProfileSchema = new Schema<IClientProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    age: { type: Number, min: 10, max: 110 },
    goal: { type: String, required: true },
    targetWeightKg: { type: Number },
    heightCm: { type: Number, required: true },
    currentWeightKg: { type: Number },
    conditions: { type: [String], default: [] },
    allergies: { type: [String], default: [] },
    foodPreference: { type: String, enum: Object.values(FoodPreference), default: FoodPreference.NON_VEG },
    lifestyle: { type: String },
    tags: { type: [String], default: [], index: true },
    trainerNotes: { type: String, default: '' },
    isManaged: { type: Boolean, default: false },
    status: { type: String, enum: Object.values(ClientStatus), default: ClientStatus.ACTIVE, index: true },
  },
  { timestamps: true }
);

export const ClientProfileModel = mongoose.model<IClientProfile>('ClientProfile', ClientProfileSchema);
