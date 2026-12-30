import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IActivityLog extends Document {
  clientId: Types.ObjectId;
  date: string;
  steps: number;
  distanceKm: number;
  caloriesBurned: number;
  activeMinutes: number;
  source: 'manual' | 'import';
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true },
    steps: { type: Number, default: 0, min: 0 },
    distanceKm: { type: Number, default: 0, min: 0 },
    caloriesBurned: { type: Number, default: 0, min: 0 },
    activeMinutes: { type: Number, default: 0, min: 0 },
    source: { type: String, enum: ['manual', 'import'], default: 'manual' },
  },
  { timestamps: true }
);

ActivityLogSchema.index({ clientId: 1, date: 1 }, { unique: true });

export const ActivityLogModel = mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);
