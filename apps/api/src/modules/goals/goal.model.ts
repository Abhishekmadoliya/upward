import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IClientGoal extends Document {
  userId: Types.ObjectId;
  targetWeightKg?: number;
  dailyCalories?: number;
  dailyProteinG?: number;
  dailyWaterMl: number;
  dailySteps: number;
  dailyActiveMinutes: number;
  weeklyWorkoutDays: number;
  reminders: {
    workoutEnabled: boolean;
    workoutTime: string;
    mealEnabled: boolean;
    waterEnabled: boolean;
    waterIntervalMin: number;
    weighInEnabled: boolean;
    weighInDay: string;
  };
}

const ClientGoalSchema = new Schema<IClientGoal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    targetWeightKg: { type: Number },
    dailyCalories: { type: Number },
    dailyProteinG: { type: Number },
    dailyWaterMl: { type: Number, default: 2500 },
    dailySteps: { type: Number, default: 8000 },
    dailyActiveMinutes: { type: Number, default: 30 },
    weeklyWorkoutDays: { type: Number, default: 4, min: 1, max: 7 },
    reminders: {
      workoutEnabled: { type: Boolean, default: true },
      workoutTime: { type: String, default: '07:00' },
      mealEnabled: { type: Boolean, default: true },
      waterEnabled: { type: Boolean, default: false },
      waterIntervalMin: { type: Number, default: 90 },
      weighInEnabled: { type: Boolean, default: true },
      weighInDay: { type: String, default: 'sunday' },
    },
  },
  { timestamps: true }
);

export const ClientGoalModel = mongoose.model<IClientGoal>('ClientGoal', ClientGoalSchema);
