import mongoose, { Schema, Document, Types } from 'mongoose';

// Progress Entry Model
export interface IProgressEntry extends Document {
  clientId: Types.ObjectId;
  date: string;
  weightKg: number;
  measurements?: Record<string, number>;
  photoKeys?: string[];
  photoUrls?: string[];
}

const ProgressEntrySchema = new Schema<IProgressEntry>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true },
    weightKg: { type: Number, required: true },
    measurements: { type: Object, default: {} },
    photoKeys: { type: [String], default: [] },
    photoUrls: { type: [String], default: [] },
  },
  { timestamps: true }
);
ProgressEntrySchema.index({ clientId: 1, date: -1 });
export const ProgressEntryModel = mongoose.model<IProgressEntry>('ProgressEntry', ProgressEntrySchema);

// Weekly CheckIn Model
export interface ICheckIn extends Document {
  clientId: Types.ObjectId;
  weekOf: string;
  energyLevel: number;
  sleepQuality: number;
  stressLevel: number;
  hungerLevel: number;
  planAdherenceSelfScore: number;
  notes?: string;
  trainerFeedback?: string;
}

const CheckInSchema = new Schema<ICheckIn>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weekOf: { type: String, required: true },
    energyLevel: { type: Number, min: 1, max: 5, required: true },
    sleepQuality: { type: Number, min: 1, max: 5, required: true },
    stressLevel: { type: Number, min: 1, max: 5, required: true },
    hungerLevel: { type: Number, min: 1, max: 5, required: true },
    planAdherenceSelfScore: { type: Number, min: 1, max: 5, required: true },
    notes: { type: String },
    trainerFeedback: { type: String },
  },
  { timestamps: true }
);
export const CheckInModel = mongoose.model<ICheckIn>('CheckIn', CheckInSchema);
