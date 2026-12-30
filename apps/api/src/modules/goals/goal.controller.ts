import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserService } from '../users/user.service.js';
import { ClientGoalModel } from './goal.model.js';
import { WorkoutLogModel } from '../workouts/workout.models.js';
import { MealLogModel } from '../diets/diet.models.js';
import { ActivityLogModel } from '../progress/activity.model.js';
import { MealStatus, WorkoutLogStatus } from '@fitpro/constants';

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function calcStreak(activeDates: Set<string>, todayStr: string): { current: number; longest: number } {
  const sorted = Array.from(activeDates).sort();
  if (sorted.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00Z`).getTime();
    const cur = new Date(`${sorted[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((cur - prev) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  let current = 0;
  const startCursor = new Date(`${todayStr}T00:00:00Z`);
  if (!activeDates.has(todayStr)) {
    startCursor.setUTCDate(startCursor.getUTCDate() - 1);
  }
  while (activeDates.has(toDateStr(startCursor))) {
    current += 1;
    startCursor.setUTCDate(startCursor.getUTCDate() - 1);
  }

  return { current, longest };
}

export async function getMyGoals(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const goal = await ClientGoalModel.findOneAndUpdate(
      { userId: user._id },
      { $setOnInsert: { userId: user._id } },
      { upsert: true, new: true }
    ).lean();
    res.json({ success: true, data: goal });
  } catch (err) {
    next(err);
  }
}

export async function updateMyGoals(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const {
      targetWeightKg,
      dailyCalories,
      dailyProteinG,
      dailyWaterMl,
      dailySteps,
      dailyActiveMinutes,
      weeklyWorkoutDays,
      reminders,
    } = req.body;

    const updated = await ClientGoalModel.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          ...(targetWeightKg !== undefined ? { targetWeightKg } : {}),
          ...(dailyCalories !== undefined ? { dailyCalories } : {}),
          ...(dailyProteinG !== undefined ? { dailyProteinG } : {}),
          ...(dailyWaterMl !== undefined ? { dailyWaterMl } : {}),
          ...(dailySteps !== undefined ? { dailySteps } : {}),
          ...(dailyActiveMinutes !== undefined ? { dailyActiveMinutes } : {}),
          ...(weeklyWorkoutDays !== undefined ? { weeklyWorkoutDays } : {}),
          ...(reminders !== undefined ? { reminders } : {}),
        },
      },
      { upsert: true, new: true }
    ).lean();

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function getMyStreaks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const today = new Date();
    const todayStr = toDateStr(today);
    const weekAgo = new Date(today);
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
    const weekAgoStr = toDateStr(weekAgo);

    const [goal, workoutLogs, mealLogs, activityLogs] = await Promise.all([
      ClientGoalModel.findOne({ userId: user._id }).lean(),
      WorkoutLogModel.find({
        clientId: user._id,
        status: WorkoutLogStatus.COMPLETED,
      })
        .select('date')
        .lean(),
      MealLogModel.find({ clientId: user._id })
        .select('date mealType status waterMlLogged items')
        .lean(),
      ActivityLogModel.find({ clientId: user._id })
        .select('date steps')
        .lean(),
    ]);

    const waterGoalMl = goal?.dailyWaterMl || 2500;
    const stepsGoal = goal?.dailySteps || 8000;
    const weeklyTarget = goal?.weeklyWorkoutDays || 4;

    const workoutDates = new Set(workoutLogs.map((l) => l.date));
    const weeklyCompleted = workoutLogs.filter((l) => l.date >= weekAgoStr && l.date <= todayStr).length;

    const nutritionDates = new Set<string>();
    const waterByDate = new Map<string, number>();
    for (const log of mealLogs) {
      if (log.mealType !== 'water' && (log.status === MealStatus.EATEN || (log.items && log.items.length > 0))) {
        nutritionDates.add(log.date);
      }
      waterByDate.set(log.date, (waterByDate.get(log.date) || 0) + (Number(log.waterMlLogged) || 0));
    }

    const waterHitDates = new Set<string>();
    for (const [d, ml] of waterByDate.entries()) {
      if (ml >= waterGoalMl) waterHitDates.add(d);
    }

    const stepsHitDates = new Set<string>();
    let todaySteps = 0;
    for (const act of activityLogs) {
      if (act.date === todayStr) todaySteps = act.steps || 0;
      if ((act.steps || 0) >= stepsGoal) stepsHitDates.add(act.date);
    }

    const workoutStreak = calcStreak(workoutDates, todayStr);
    const nutritionStreak = calcStreak(nutritionDates, todayStr);
    const waterStreak = calcStreak(waterHitDates, todayStr);
    const stepsStreak = calcStreak(stepsHitDates, todayStr);

    res.json({
      success: true,
      data: {
        workout: { ...workoutStreak, weeklyCompleted, weeklyTarget },
        nutrition: nutritionStreak,
        water: {
          ...waterStreak,
          todayMl: waterByDate.get(todayStr) || 0,
          goalMl: waterGoalMl,
        },
        steps: {
          ...stepsStreak,
          todaySteps,
          goalSteps: stepsGoal,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
