import mongoose, { Schema, Document, Types } from 'mongoose';
import { MuscleGroup, PlanOwnerType, WorkoutCategory, WorkoutLogSource, WorkoutLogStatus } from '@fitpro/constants';

// Exercise Model
export interface IExercise extends Document {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  imageUrl?: string;
  videoUrl?: string;
  media?: Record<string, unknown>;
  instructions?: string;
  createdBy?: Types.ObjectId | null;
}

const ExerciseSchema = new Schema<IExercise>(
  {
    name: { type: String, required: true, trim: true },
    muscleGroup: { type: String, enum: Object.values(MuscleGroup), required: true, index: true },
    equipment: { type: String, required: true, trim: true },
    imageUrl: { type: String, trim: true },
    videoUrl: { type: String },
    media: { type: Schema.Types.Mixed },
    instructions: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);
ExerciseSchema.index({ name: 1, createdBy: 1 });
export const ExerciseModel = mongoose.model<IExercise>('Exercise', ExerciseSchema);

// Workout Plan Model
export interface IWorkoutPlan extends Document {
  trainerId?: Types.ObjectId | null;
  clientId?: Types.ObjectId | null;
  ownerType: PlanOwnerType;
  category?: WorkoutCategory;
  name: string;
  description?: string;
  goal?: string;
  level?: 'beginner' | 'intermediate' | 'advanced';
  durationWeeks?: number;
  isTemplate: boolean;
  isActive: boolean;
  startDate?: Date;
  imageUrl?: string;
  videos?: Record<string, unknown>[];
  days: any[];
}

const WorkoutPlanSchema = new Schema<IWorkoutPlan>(
  {
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    ownerType: {
      type: String,
      enum: Object.values(PlanOwnerType),
      default: PlanOwnerType.TRAINER,
      index: true,
    },
    category: {
      type: String,
      enum: Object.values(WorkoutCategory),
      default: WorkoutCategory.STRENGTH,
    },
    name: { type: String, required: true },
    description: { type: String },
    goal: { type: String },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
    durationWeeks: { type: Number },
    isTemplate: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    startDate: { type: Date },
    imageUrl: { type: String, trim: true },
    videos: [Schema.Types.Mixed],
    days: [Schema.Types.Mixed],
  },
  { timestamps: true }
);
WorkoutPlanSchema.index({ clientId: 1, ownerType: 1, isActive: 1 });
export const WorkoutPlanModel = mongoose.model<IWorkoutPlan>('WorkoutPlan', WorkoutPlanSchema);

// Workout Log Model
export interface IWorkoutLog extends Document {
  clientId: Types.ObjectId;
  planId?: Types.ObjectId | null;
  title?: string;
  category?: WorkoutCategory;
  source: WorkoutLogSource;
  caloriesBurned?: number;
  date: string;
  status: WorkoutLogStatus;
  exercises: any[];
  durationMinutes?: number;
  notes?: string;
  skipReason?: string;
}

const WorkoutLogSchema = new Schema<IWorkoutLog>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan', default: null },
    title: { type: String },
    category: { type: String, enum: Object.values(WorkoutCategory), default: WorkoutCategory.STRENGTH },
    source: { type: String, enum: Object.values(WorkoutLogSource), default: WorkoutLogSource.PLAN },
    caloriesBurned: { type: Number },
    date: { type: String, required: true, index: true },
    status: { type: String, enum: Object.values(WorkoutLogStatus), default: WorkoutLogStatus.COMPLETED },
    exercises: [Schema.Types.Mixed],
    durationMinutes: { type: Number },
    notes: { type: String },
    skipReason: { type: String },
  },
  { timestamps: true }
);
WorkoutLogSchema.index({ clientId: 1, date: -1 });
export const WorkoutLogModel = mongoose.model<IWorkoutLog>('WorkoutLog', WorkoutLogSchema);
