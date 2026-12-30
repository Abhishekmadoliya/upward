import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserService } from '../users/user.service.js';
import { UserModel } from '../users/user.model.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { ExerciseModel, WorkoutLogModel, WorkoutPlanModel } from '../workouts/workout.models.js';
import { DietPlanModel, MealLogModel } from '../diets/diet.models.js';
import { ClientStatus, MealStatus, PlanOwnerType, UserRole, WorkoutLogStatus } from '@fitpro/constants';

export async function getTrainerClients(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const tagParam = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const filter: Record<string, unknown> = {
      trainerId: trainerUser._id,
    };

    if (statusParam && Object.values(ClientStatus).includes(statusParam as ClientStatus)) {
      filter.status = statusParam;
    }

    if (tagParam) {
      filter.tags = tagParam;
    }

    const clients = await ClientProfileModel.find(filter)
      .populate('userId', 'name phone email avatarUrl')
      .sort({ updatedAt: -1 });

    const filtered = q
      ? clients.filter((c: any) => {
          const name = String(c.userId?.name || '').toLowerCase();
          const phone = String(c.userId?.phone || '').toLowerCase();
          const email = String(c.userId?.email || '').toLowerCase();
          const goal = String(c.goal || '').toLowerCase();
          return (
            name.includes(q) || phone.includes(q) || email.includes(q) || goal.includes(q)
          );
        })
      : clients;

    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
}

export async function getTrainerClient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      res.status(400).json({ success: false, message: 'Invalid client ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const client = await ClientProfileModel.findOne({
      trainerId: trainerUser._id,
      $or: [{ _id: rawId }, { userId: rawId }],
    }).populate('userId', 'name phone email avatarUrl');

    if (!client) {
      res.status(404).json({ success: false, message: 'Client not found' });
      return;
    }

    res.json({ success: true, data: client });
  } catch (err) {
    next(err);
  }
}

export async function updateTrainerClient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      res.status(400).json({ success: false, message: 'Invalid client ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const {
      name,
      phone,
      status,
      goal,
      targetWeightKg,
      age,
      heightCm,
      currentWeightKg,
      conditions,
      allergies,
      foodPreference,
      lifestyle,
      tags,
      trainerNotes,
    } = req.body;

    if (status !== undefined && !Object.values(ClientStatus).includes(status as ClientStatus)) {
      res.status(400).json({ success: false, message: 'Invalid client status' });
      return;
    }

    const existing = await ClientProfileModel.findOne({
      $or: [{ _id: rawId }, { userId: rawId }],
      trainerId: trainerUser._id,
    });

    if (!existing) {
      res.status(404).json({ success: false, message: 'Client not found' });
      return;
    }

    if (name !== undefined || phone !== undefined) {
      await UserModel.findByIdAndUpdate(existing.userId, {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      });
    }

    const updated = await ClientProfileModel.findByIdAndUpdate(
      existing._id,
      {
        ...(status !== undefined ? { status } : {}),
        ...(goal !== undefined ? { goal } : {}),
        ...(targetWeightKg !== undefined ? { targetWeightKg } : {}),
        ...(age !== undefined ? { age } : {}),
        ...(heightCm !== undefined ? { heightCm } : {}),
        ...(currentWeightKg !== undefined ? { currentWeightKg } : {}),
        ...(conditions !== undefined ? { conditions } : {}),
        ...(allergies !== undefined ? { allergies } : {}),
        ...(foodPreference !== undefined ? { foodPreference } : {}),
        ...(lifestyle !== undefined ? { lifestyle } : {}),
        ...(tags !== undefined ? { tags } : {}),
        ...(trainerNotes !== undefined ? { trainerNotes } : {}),
      },
      { new: true }
    ).populate('userId', 'name phone email avatarUrl');

    if (!updated) {
      res.status(404).json({ success: false, message: 'Client not found' });
      return;
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function createManagedClient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { name, phone, goal, age, heightCm, currentWeightKg, foodPreference, tags } = req.body;

    const managedUser = await UserModel.create({
      clerkUserId: `managed_${crypto.randomUUID()}`,
      role: UserRole.CLIENT,
      name,
      phone,
    });

    const profile = await ClientProfileModel.create({
      userId: managedUser._id,
      trainerId: trainerUser._id,
      goal,
      ...(age !== undefined ? { age } : {}),
      heightCm: heightCm || 170,
      ...(currentWeightKg !== undefined ? { currentWeightKg } : {}),
      foodPreference,
      tags: tags || [],
      isManaged: true,
      status: ClientStatus.ACTIVE,
    });

    const populated = await ClientProfileModel.findById(profile._id).populate(
      'userId',
      'name phone email avatarUrl'
    );

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function transferClient(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      res.status(400).json({ success: false, message: 'Invalid client ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const identifier = String(req.body.targetTrainerIdentifier).trim();

    const targetTrainer = await UserModel.findOne({
      role: UserRole.TRAINER,
      $or: [
        { phone: identifier },
        { email: new RegExp(`^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      ],
    });

    if (!targetTrainer) {
      res.status(404).json({
        success: false,
        message: 'Target trainer not found with that email or phone',
      });
      return;
    }

    if (String(targetTrainer._id) === String(trainerUser._id)) {
      res.status(400).json({ success: false, message: 'Client is already assigned to you' });
      return;
    }

    const clientProfile = await ClientProfileModel.findOneAndUpdate(
      { $or: [{ _id: rawId }, { userId: rawId }], trainerId: trainerUser._id },
      { $set: { trainerId: targetTrainer._id } },
      { new: true }
    );

    if (!clientProfile) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    await Promise.all([
      WorkoutPlanModel.updateMany(
        { clientId: clientProfile.userId, trainerId: trainerUser._id },
        { $set: { trainerId: targetTrainer._id } }
      ),
      DietPlanModel.updateMany(
        { clientId: clientProfile.userId, trainerId: trainerUser._id },
        { $set: { trainerId: targetTrainer._id } }
      ),
    ]);

    res.json({
      success: true,
      message: `Client transferred to ${targetTrainer.name}`,
      data: clientProfile,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTrainerClientActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(rawId)) {
      res.status(400).json({ success: false, message: 'Invalid client ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const profile = await ClientProfileModel.findOne({
      trainerId: trainerUser._id,
      $or: [{ _id: rawId }, { userId: rawId }],
    });

    if (!profile) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);

    const sevenDaysAgoDate = new Date();
    sevenDaysAgoDate.setUTCDate(sevenDaysAgoDate.getUTCDate() - 6);
    const sevenDaysAgo = sevenDaysAgoDate.toISOString().slice(0, 10);

    const [rawWorkoutLogs, mealLogs, activeDiet, clientPersonalWorkout] = await Promise.all([
      WorkoutLogModel.find({ clientId: profile.userId })
        .sort({ date: -1, createdAt: -1 })
        .limit(14)
        .lean(),
      MealLogModel.find({ clientId: profile.userId })
        .sort({ date: -1, updatedAt: -1 })
        .limit(40)
        .lean(),
      DietPlanModel.findOne({ clientId: profile.userId }).sort({ createdAt: -1 }).lean(),
      WorkoutPlanModel.findOne({
        clientId: profile.userId,
        ownerType: PlanOwnerType.SELF,
        isTemplate: false,
        isActive: { $ne: false },
      })
        .select('name description goal category level durationWeeks startDate days')
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    // Batch-populate exercise names for workout logs
    const exerciseIds = new Set<string>();
    for (const log of rawWorkoutLogs) {
      for (const ex of log.exercises || []) {
        if (ex.exerciseId && mongoose.Types.ObjectId.isValid(String(ex.exerciseId))) {
          exerciseIds.add(String(ex.exerciseId));
        }
      }
    }

    const exercises = exerciseIds.size
      ? await ExerciseModel.find({ _id: { $in: Array.from(exerciseIds) } })
          .select('name muscleGroup equipment')
          .lean()
      : [];
    const exerciseMap = new Map(exercises.map((e) => [String(e._id), e]));

    const workoutLogs = rawWorkoutLogs.map((log) => ({
      ...log,
      exercises: (log.exercises || []).map((ex: any) => ({
        ...ex,
        exerciseName: exerciseMap.get(String(ex.exerciseId))?.name || 'Exercise',
      })),
    }));

    // Compute today's nutrition & activity summary
    const todayMealLogs = mealLogs.filter((m) => m.date === date);
    const todayWorkoutLog = workoutLogs.find((w) => w.date === date) || null;
    const workoutsThisWeek = workoutLogs.filter(
      (w) => w.date >= sevenDaysAgo && w.status === WorkoutLogStatus.COMPLETED
    ).length;

    // Resolve activeDiet meals for the requested date's weekday (Mon=1..Sun=7)
    const getIsoWeekday = (dateStr: string) => {
      const d = new Date(`${dateStr}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return 1;
      const js = d.getUTCDay();
      return js === 0 ? 7 : js;
    };
    const activeDietDays = Array.isArray((activeDiet as any)?.days) ? (activeDiet as any).days : [];
    const matchedDay =
      activeDietDays.length > 0
        ? activeDietDays.find((d: any) => Number(d.dayOfWeek) === getIsoWeekday(date)) ||
          activeDietDays[0]
        : null;
    const planMeals = matchedDay?.meals || activeDiet?.meals || [];
    const totalMealsInPlan = planMeals.length;
    const waterGoalMl = activeDiet?.waterGoalMl || 2500;
    const waterMlLogged = todayMealLogs.reduce(
      (sum, m) => sum + (Number(m.waterMlLogged) || 0),
      0
    );

    const mealStatusMap = new Map(todayMealLogs.map((m) => [m.mealType, m]));
    let targetCalories = Number(activeDiet?.targetCalories) || 0;
    let planTargetSum = 0;
    let caloriesConsumed = 0;
    let proteinConsumed = 0;
    let carbsConsumed = 0;
    let fatConsumed = 0;

    // 1. Always count free-form logged items (off-plan / barcode / recipes)
    for (const log of todayMealLogs) {
      if (log.mealType === 'water') continue;
      if (Array.isArray(log.items) && log.items.length > 0) {
        caloriesConsumed += Number(log.totalCalories) || 0;
        proteinConsumed += Number(log.totalProtein) || 0;
        carbsConsumed += Number(log.totalCarbs) || 0;
        fatConsumed += Number(log.totalFat) || 0;
      }
    }

    // 2. Count planned meals only when explicitly checked off (avoid double-counting off-plan items)
    for (const meal of planMeals) {
      let mCal = 0;
      let mPro = 0;
      let mCarb = 0;
      let mFat = 0;
      for (const it of meal.items || []) {
        mCal += Number(it.cachedCalories) || 0;
        mPro += Number(it.cachedProtein) || 0;
        mCarb += Number(it.cachedCarbs) || 0;
        mFat += Number(it.cachedFat) || 0;
      }
      planTargetSum += mCal;
      const log = mealStatusMap.get(meal.mealType);
      const hasLoggedItems = Array.isArray(log?.items) && log.items.length > 0;
      const isPlannedChecked =
        log?.plannedCompleted === true ||
        (log?.plannedCompleted === undefined &&
          !hasLoggedItems &&
          (log?.status === MealStatus.EATEN || log?.status === MealStatus.CHANGED));
      if (isPlannedChecked) {
        caloriesConsumed += mCal;
        proteinConsumed += mPro;
        carbsConsumed += mCarb;
        fatConsumed += mFat;
      }
    }
    if (!targetCalories) {
      targetCalories = planTargetSum;
    }

    const mealsLoggedCount = planMeals.filter((meal: any) => {
      const log = mealStatusMap.get(meal.mealType);
      if (!log) return false;
      const hasLoggedItems = Array.isArray(log.items) && log.items.length > 0;
      return (
        log.plannedCompleted === true ||
        (log.plannedCompleted === undefined &&
          !hasLoggedItems &&
          (log.status === MealStatus.EATEN || log.status === MealStatus.CHANGED))
      );
    }).length;

    res.json({
      success: true,
      data: {
        date,
        todaySummary: {
          workoutsThisWeek,
          mealsLoggedCount,
          totalMealsInPlan,
          caloriesConsumed: Math.round(caloriesConsumed),
          targetCalories: Math.round(targetCalories),
          proteinConsumed: Math.round(proteinConsumed),
          carbsConsumed: Math.round(carbsConsumed),
          fatConsumed: Math.round(fatConsumed),
          waterMlLogged,
          waterGoalMl,
        },
        todayWorkoutLog,
        todayMealLogs,
        workoutLogs,
        mealLogs,
        clientPersonalWorkout: clientPersonalWorkout || null,
      },
    });
  } catch (err) {
    next(err);
  }
}
