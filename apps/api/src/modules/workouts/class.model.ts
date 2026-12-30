import mongoose, { Schema, Document } from 'mongoose';
import { WorkoutCategory } from '@fitpro/constants';

export interface IGuidedClass extends Document {
  title: string;
  category: WorkoutCategory;
  level: 'beginner' | 'intermediate' | 'advanced';
  durationMinutes: number;
  instructorName: string;
  description?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  isLive: boolean;
  liveUrl?: string;
  scheduledAt?: Date;
  equipment?: string;
  caloriesEstimate?: number;
}

const GuidedClassSchema = new Schema<IGuidedClass>(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: Object.values(WorkoutCategory),
      default: WorkoutCategory.STRENGTH,
      index: true,
    },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    durationMinutes: { type: Number, required: true, min: 1 },
    instructorName: { type: String, required: true, trim: true },
    description: { type: String },
    thumbnailUrl: { type: String },
    videoUrl: { type: String },
    isLive: { type: Boolean, default: false, index: true },
    liveUrl: { type: String },
    scheduledAt: { type: Date },
    equipment: { type: String, default: 'Bodyweight' },
    caloriesEstimate: { type: Number, default: 150 },
  },
  { timestamps: true }
);

export const GuidedClassModel = mongoose.model<IGuidedClass>('GuidedClass', GuidedClassSchema);
