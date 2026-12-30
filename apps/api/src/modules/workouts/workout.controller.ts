import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { ExerciseModel, WorkoutPlanModel, WorkoutLogModel } from './workout.models.js';
import { GuidedClassModel } from './class.model.js';
import {
  createCloudinaryVideoSignature,
  isCloudinaryConfigured,
} from './cloudinary.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { UserService } from '../users/user.service.js';
import {
  MuscleGroup,
  PlanOwnerType,
  WorkoutCategory,
  WorkoutLogSource,
  WorkoutLogStatus,
} from '@fitpro/constants';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveTrainerClientUserId(
  trainerUserId: mongoose.Types.ObjectId,
  rawClientId: string
): Promise<mongoose.Types.ObjectId | null> {
  if (!mongoose.Types.ObjectId.isValid(rawClientId)) return null;
  const profile = await ClientProfileModel.findOne({
    trainerId: trainerUserId,
    $or: [{ userId: rawClientId }, { _id: rawClientId }],
  });
  return profile ? profile.userId : null;
}

export async function getExercises(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const muscleGroup =
      typeof req.query.muscleGroup === 'string' ? req.query.muscleGroup.trim() : '';
    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 50;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;

    const filter: Record<string, unknown> = {
      $or: [{ createdBy: null }, { createdBy: user._id }],
    };

    if (muscleGroup && Object.values(MuscleGroup).includes(muscleGroup as MuscleGroup)) {
      filter.muscleGroup = muscleGroup;
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$and = [{ $or: [{ name: regex }, { equipment: regex }] }];
    }

    const exercises = await ExerciseModel.find(filter).sort({ createdBy: 1, name: 1 }).limit(limit);
    res.json({ success: true, data: exercises });
  } catch (err) {
    next(err);
  }
}

export async function createExercise(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findByClerkId(req.clerkUserId!) ||
      (await UserService.findOrCreateFromClerk(req.clerkUserId!));
    const name = String(req.body.name).trim();

    const existing = await ExerciseModel.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
      $or: [{ createdBy: null }, { createdBy: trainerUser._id }],
    });

    if (existing) {
      res.status(409).json({
        success: false,
        message: 'An exercise with this name already exists in the library',
      });
      return;
    }

    const exercise = await ExerciseModel.create({
      ...req.body,
      name,
      videoUrl: req.body.videoUrl || req.body.media?.url || undefined,
      media: req.body.media || undefined,
      createdBy: trainerUser._id,
    });

    res.status(201).json({ success: true, data: exercise });
  } catch (err) {
    next(err);
  }
}

export async function getCloudinaryUploadSignature(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message:
          'Cloudinary direct video upload is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your API environment, or paste a YouTube Unlisted URL instead.',
      });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const payload = createCloudinaryVideoSignature(String(trainerUser._id));
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

export async function getWorkoutPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const filter: Record<string, unknown> = {
      trainerId: trainerUser._id,
      ownerType: { $ne: PlanOwnerType.SELF },
    };

    if (req.query.isTemplate === 'true') filter.isTemplate = true;
    if (req.query.isTemplate === 'false') filter.isTemplate = false;

    if (typeof req.query.clientId === 'string' && req.query.clientId.trim()) {
      const clientUserId = await resolveTrainerClientUserId(
        trainerUser._id as mongoose.Types.ObjectId,
        req.query.clientId.trim()
      );
      if (!clientUserId) {
        res.json({ success: true, data: [] });
        return;
      }
      filter.clientId = clientUserId;
    }

    const plans = await WorkoutPlanModel.find(filter)
      .populate('clientId', 'name phone avatarUrl')
      .sort({ updatedAt: -1 });

    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function getWorkoutPlanById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plan = await WorkoutPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    }).populate('clientId', 'name phone avatarUrl');

    if (!plan) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }

    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function createWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    let resolvedClientId: mongoose.Types.ObjectId | null = null;

    if (req.body.clientId) {
      resolvedClientId = await resolveTrainerClientUserId(
        trainerUser._id as mongoose.Types.ObjectId,
        String(req.body.clientId)
      );
      if (!resolvedClientId) {
        res.status(404).json({ success: false, message: 'Client not found in your roster' });
        return;
      }
    }

    const plan = await WorkoutPlanModel.create({
      ...req.body,
      trainerId: trainerUser._id,
      clientId: resolvedClientId,
      isTemplate: resolvedClientId ? false : Boolean(req.body.isTemplate),
    });

    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { name, description, goal, category, level, durationWeeks, videos, days } = req.body;

    const updated = await WorkoutPlanModel.findOneAndUpdate(
      { _id: id, trainerId: trainerUser._id },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(goal !== undefined ? { goal } : {}),
          ...(category !== undefined ? { category } : {}),
          ...(level !== undefined ? { level } : {}),
          ...(durationWeeks !== undefined ? { durationWeeks } : {}),
          ...(videos !== undefined ? { videos } : {}),
          ...(days !== undefined ? { days } : {}),
        },
      },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function assignWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const sourcePlan = await WorkoutPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!sourcePlan) {
      res.status(404).json({ success: false, message: 'Workout plan template not found' });
      return;
    }

    const clientUserId = await resolveTrainerClientUserId(
      trainerUser._id as mongoose.Types.ObjectId,
      String(req.body.clientId)
    );

    if (!clientUserId) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    const startDate =
      typeof req.body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.startDate)
        ? new Date(`${req.body.startDate}T00:00:00.000Z`)
        : new Date();

    // Only deactivate currently active plans when the new plan takes effect today or earlier.
    // Future-scheduled plans stay active alongside the current plan until their startDate arrives.
    const todayEnd = new Date();
    todayEnd.setUTCHours(23, 59, 59, 999);
    if (startDate <= todayEnd) {
      await WorkoutPlanModel.updateMany(
        {
          trainerId: trainerUser._id,
          clientId: clientUserId,
          isTemplate: false,
          isActive: { $ne: false },
          $or: [
            { startDate: null },
            { startDate: { $exists: false } },
            { startDate: { $lte: todayEnd } },
          ],
        },
        { $set: { isActive: false } }
      );
    }

    const assignedPlan = await WorkoutPlanModel.create({
      trainerId: trainerUser._id,
      clientId: clientUserId,
      name: sourcePlan.name,
      description: sourcePlan.description,
      goal: sourcePlan.goal,
      category: sourcePlan.category,
      level: sourcePlan.level,
      durationWeeks: sourcePlan.durationWeeks,
      videos: sourcePlan.videos || [],
      isTemplate: false,
      isActive: true,
      startDate,
      days: sourcePlan.days,
    });

    res.status(201).json({ success: true, data: assignedPlan });
  } catch (err) {
    next(err);
  }
}

export async function duplicateWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const sourcePlan = await WorkoutPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!sourcePlan) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }

    const duplicated = await WorkoutPlanModel.create({
      trainerId: trainerUser._id,
      clientId: null,
      name: `${sourcePlan.name} (Copy)`,
      description: sourcePlan.description,
      goal: sourcePlan.goal,
      category: sourcePlan.category,
      level: sourcePlan.level,
      durationWeeks: sourcePlan.durationWeeks,
      videos: sourcePlan.videos || [],
      isTemplate: true,
      isActive: true,
      days: sourcePlan.days,
    });

    res.status(201).json({ success: true, data: duplicated });
  } catch (err) {
    next(err);
  }
}

export async function deleteWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await WorkoutPlanModel.findOneAndDelete({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!deleted) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }

    res.json({ success: true, message: 'Workout plan deleted' });
  } catch (err) {
    next(err);
  }
}

export async function getTodayWorkout(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);

    const planDoc = await WorkoutPlanModel.findOne({
      clientId: clientUser._id,
      isTemplate: false,
      isActive: { $ne: false },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!planDoc) {
      res.json({ success: true, data: { plan: null, todayLog: null, date } });
      return;
    }

    // Batch-populate Exercise details across all days
    const exerciseIds = new Set<string>();
    for (const day of planDoc.days || []) {
      for (const item of day.exercises || []) {
        if (item.exerciseId && mongoose.Types.ObjectId.isValid(String(item.exerciseId))) {
          exerciseIds.add(String(item.exerciseId));
        }
      }
    }

    const exercises = exerciseIds.size
      ? await ExerciseModel.find({ _id: { $in: Array.from(exerciseIds) } })
          .select('name muscleGroup equipment videoUrl media instructions')
          .lean()
      : [];
    const exerciseMap = new Map(exercises.map((ex) => [String(ex._id), ex]));

    const enrichedDays = (planDoc.days || []).map((day: any) => ({
      ...day,
      exercises: (day.exercises || []).map((item: any) => ({
        ...item,
        exercise: exerciseMap.get(String(item.exerciseId)) || null,
      })),
    }));

    const todayLog = await WorkoutLogModel.findOne({
      clientId: clientUser._id,
      planId: planDoc._id,
      date,
    }).lean();

    // Compute progressive overload suggestions from recent completed logs
    const recentLogs = await WorkoutLogModel.find({
      clientId: clientUser._id,
      status: WorkoutLogStatus.COMPLETED,
      date: { $lt: date },
    })
      .sort({ date: -1 })
      .limit(10)
      .lean();

    const overloadSuggestions: Record<
      string,
      {
        lastWeightKg?: number;
        lastReps?: number;
        suggestedWeightKg?: number;
        suggestedReps?: number;
        reason: string;
      }
    > = {};

    for (const log of recentLogs) {
      for (const loggedEx of log.exercises || []) {
        const exId = String(loggedEx.exerciseId || '');
        if (!exId || overloadSuggestions[exId]) continue;

        const completedSets = (loggedEx.sets || []).filter(
          (s: any) => s.actualWeightKg !== undefined || s.actualReps !== undefined
        );
        if (completedSets.length === 0) continue;

        const bestSet = completedSets.reduce((best: any, cur: any) => {
          const curScore = (Number(cur.actualWeightKg) || 0) * 100 + (Number(cur.actualReps) || 0);
          const bestScore =
            (Number(best.actualWeightKg) || 0) * 100 + (Number(best.actualReps) || 0);
          return curScore > bestScore ? cur : best;
        }, completedSets[0]);

        const lastWeightKg =
          bestSet.actualWeightKg !== undefined ? Number(bestSet.actualWeightKg) : undefined;
        const lastReps =
          bestSet.actualReps !== undefined ? Number(bestSet.actualReps) : undefined;
        const targetReps = Number(bestSet.targetReps) || 10;

        if (lastWeightKg && lastWeightKg > 0) {
          if ((lastReps ?? targetReps) >= targetReps) {
            const suggestedWeightKg = Math.round((lastWeightKg + 2.5) * 2) / 2;
            overloadSuggestions[exId] = {
              lastWeightKg,
              lastReps,
              suggestedWeightKg,
              suggestedReps: targetReps,
              reason: `Hit ${lastWeightKg}kg × ${lastReps ?? targetReps} last session — try ${suggestedWeightKg}kg`,
            };
          } else {
            const nextReps = Math.min(targetReps, (lastReps || 1) + 1);
            overloadSuggestions[exId] = {
              lastWeightKg,
              lastReps,
              suggestedWeightKg: lastWeightKg,
              suggestedReps: nextReps,
              reason: `Keep ${lastWeightKg}kg steady — aim for ${nextReps} reps`,
            };
          }
        } else if (lastReps && lastReps > 0) {
          const nextReps = lastReps + 1;
          overloadSuggestions[exId] = {
            lastReps,
            suggestedReps: nextReps,
            reason: `Completed ${lastReps} reps last session — aim for ${nextReps} reps`,
          };
        }
      }
    }

    res.json({
      success: true,
      data: {
        plan: { ...planDoc, days: enrichedDays },
        todayLog,
        date,
        overloadSuggestions,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logWorkout(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { planId, date } = req.body;

    if (planId) {
      if (!mongoose.Types.ObjectId.isValid(String(planId))) {
        res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
        return;
      }
      const plan = await WorkoutPlanModel.findOne({
        _id: planId,
        clientId: clientUser._id,
      })
        .select('_id')
        .lean();
      if (!plan) {
        res.status(404).json({ success: false, message: 'Workout plan not found for your account' });
        return;
      }

      const log = await WorkoutLogModel.findOneAndUpdate(
        { clientId: clientUser._id, planId, date },
        {
          $set: {
            ...req.body,
            clientId: clientUser._id,
            planId,
            source: req.body.source || WorkoutLogSource.PLAN,
          },
        },
        { upsert: true, new: true }
      );
      res.status(201).json({ success: true, data: log });
      return;
    }

    // Quick / ad-hoc / guided class workout log (no planId)
    const log = await WorkoutLogModel.create({
      ...req.body,
      clientId: clientUser._id,
      planId: null,
      source: req.body.source || WorkoutLogSource.QUICK,
    });
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
}

// Helper to enrich workout plan days with exercise details
async function enrichWorkoutPlan(planDoc: any) {
  if (!planDoc) return null;
  const exerciseIds = new Set<string>();
  for (const day of planDoc.days || []) {
    for (const item of day.exercises || []) {
      if (item.exerciseId && mongoose.Types.ObjectId.isValid(String(item.exerciseId))) {
        exerciseIds.add(String(item.exerciseId));
      }
    }
  }
  const exercises = exerciseIds.size
    ? await ExerciseModel.find({ _id: { $in: Array.from(exerciseIds) } })
        .select('name muscleGroup equipment videoUrl media instructions')
        .lean()
    : [];
  const exerciseMap = new Map(exercises.map((ex) => [String(ex._id), ex]));

  return {
    ...planDoc,
    days: (planDoc.days || []).map((day: any) => ({
      ...day,
      exercises: (day.exercises || []).map((item: any) => ({
        ...item,
        exercise: exerciseMap.get(String(item.exerciseId)) || null,
      })),
    })),
  };
}

export async function getTodayWorkoutV2(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const requestedSource =
      req.query.source === 'self'
        ? 'self'
        : req.query.source === 'trainer'
          ? 'trainer'
          : undefined;

    const dateEnd = new Date(`${date}T23:59:59.999Z`);
    const [coachDoc, personalDoc, todayLogs] = await Promise.all([
      WorkoutPlanModel.findOne({
        clientId: clientUser._id,
        ownerType: { $nin: [PlanOwnerType.SELF, PlanOwnerType.SYSTEM] },
        isTemplate: false,
        isActive: { $ne: false },
        $or: [
          { startDate: null },
          { startDate: { $exists: false } },
          { startDate: { $lte: dateEnd } },
        ],
      })
        .sort({ startDate: -1, createdAt: -1 })
        .lean(),
      WorkoutPlanModel.findOne({
        clientId: clientUser._id,
        ownerType: PlanOwnerType.SELF,
        isTemplate: false,
        isActive: { $ne: false },
      })
        .sort({ updatedAt: -1 })
        .lean(),
      WorkoutLogModel.find({ clientId: clientUser._id, date }).sort({ createdAt: -1 }).lean(),
    ]);

    const activeSource: 'trainer' | 'self' | null =
      requestedSource === 'self' && personalDoc
        ? 'self'
        : requestedSource === 'trainer' && coachDoc
          ? 'trainer'
          : coachDoc
            ? 'trainer'
            : personalDoc
              ? 'self'
              : null;

    const selectedDoc = activeSource === 'self' ? personalDoc : coachDoc;
    const [coachPlan, personalPlan] = await Promise.all([
      enrichWorkoutPlan(coachDoc),
      enrichWorkoutPlan(personalDoc),
    ]);
    const plan = activeSource === 'self' ? personalPlan : coachPlan;

    const todayLog = selectedDoc
      ? todayLogs.find((l) => String(l.planId) === String(selectedDoc._id)) || null
      : todayLogs[0] || null;

    // Progressive overload suggestions from recent completed logs
    const recentLogs = await WorkoutLogModel.find({
      clientId: clientUser._id,
      status: WorkoutLogStatus.COMPLETED,
      date: { $lt: date },
    })
      .sort({ date: -1 })
      .limit(12)
      .lean();

    const overloadSuggestions: Record<
      string,
      {
        lastWeightKg?: number;
        lastReps?: number;
        suggestedWeightKg?: number;
        suggestedReps?: number;
        reason: string;
      }
    > = {};

    for (const log of recentLogs) {
      for (const loggedEx of log.exercises || []) {
        const exId = String(loggedEx.exerciseId || '');
        if (!exId || overloadSuggestions[exId]) continue;
        const completedSets = (loggedEx.sets || []).filter(
          (s: any) => s.actualWeightKg !== undefined || s.actualReps !== undefined
        );
        if (completedSets.length === 0) continue;
        const bestSet = completedSets.reduce((best: any, cur: any) => {
          const curScore = (Number(cur.actualWeightKg) || 0) * 100 + (Number(cur.actualReps) || 0);
          const bestScore =
            (Number(best.actualWeightKg) || 0) * 100 + (Number(best.actualReps) || 0);
          return curScore > bestScore ? cur : best;
        }, completedSets[0]);
        const lastWeightKg =
          bestSet.actualWeightKg !== undefined ? Number(bestSet.actualWeightKg) : undefined;
        const lastReps =
          bestSet.actualReps !== undefined ? Number(bestSet.actualReps) : undefined;
        const targetReps = Number(bestSet.targetReps) || 10;

        if (lastWeightKg && lastWeightKg > 0) {
          if ((lastReps ?? targetReps) >= targetReps) {
            const suggestedWeightKg = Math.round((lastWeightKg + 2.5) * 2) / 2;
            overloadSuggestions[exId] = {
              lastWeightKg,
              lastReps,
              suggestedWeightKg,
              suggestedReps: targetReps,
              reason: `Hit ${lastWeightKg}kg × ${lastReps ?? targetReps} last session — try ${suggestedWeightKg}kg`,
            };
          } else {
            const nextReps = Math.min(targetReps, (lastReps || 1) + 1);
            overloadSuggestions[exId] = {
              lastWeightKg,
              lastReps,
              suggestedWeightKg: lastWeightKg,
              suggestedReps: nextReps,
              reason: `Keep ${lastWeightKg}kg steady — aim for ${nextReps} reps`,
            };
          }
        } else if (lastReps && lastReps > 0) {
          const nextReps = lastReps + 1;
          overloadSuggestions[exId] = {
            lastReps,
            suggestedReps: nextReps,
            reason: `Completed ${lastReps} reps last session — aim for ${nextReps} reps`,
          };
        }
      }
    }

    res.json({
      success: true,
      data: {
        plan,
        coachPlan,
        personalPlan,
        activeSource,
        todayLog,
        todayLogs,
        date,
        overloadSuggestions,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Self-service client exercise & workout plan CRUD
export async function createMyExercise(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const name = String(req.body.name).trim();
    const existing = await ExerciseModel.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
      $or: [{ createdBy: null }, { createdBy: user._id }],
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'An exercise with this name already exists' });
      return;
    }
    const exercise = await ExerciseModel.create({
      ...req.body,
      name,
      videoUrl: req.body.videoUrl || req.body.media?.url || undefined,
      media: req.body.media || undefined,
      createdBy: user._id,
    });
    res.status(201).json({ success: true, data: exercise });
  } catch (err) {
    next(err);
  }
}

export async function getMyWorkoutPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plans = await WorkoutPlanModel.find({
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      isTemplate: false,
    }).sort({ isActive: -1, updatedAt: -1 });
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function getMyWorkoutPlanById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plan = await WorkoutPlanModel.findOne({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    }).lean();
    if (!plan) {
      res.status(404).json({ success: false, message: 'Personal workout plan not found' });
      return;
    }
    res.json({ success: true, data: await enrichWorkoutPlan(plan) });
  } catch (err) {
    next(err);
  }
}

export async function createMyWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { trainerId: _t, clientId: _c, ownerType: _o, isTemplate: _it, ...safeBody } = req.body || {};

    await WorkoutPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF, isActive: { $ne: false } },
      { $set: { isActive: false } }
    );

    const plan = await WorkoutPlanModel.create({
      ...safeBody,
      trainerId: null,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      isTemplate: false,
      isActive: true,
      startDate: new Date(),
    });
    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateMyWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { name, description, goal, category, level, durationWeeks, videos, days } = req.body;
    const updated = await WorkoutPlanModel.findOneAndUpdate(
      { _id: id, clientId: user._id, ownerType: PlanOwnerType.SELF },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(goal !== undefined ? { goal } : {}),
          ...(category !== undefined ? { category } : {}),
          ...(level !== undefined ? { level } : {}),
          ...(durationWeeks !== undefined ? { durationWeeks } : {}),
          ...(videos !== undefined ? { videos } : {}),
          ...(days !== undefined ? { days } : {}),
        },
      },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ success: false, message: 'Personal workout plan not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteMyWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await WorkoutPlanModel.findOneAndDelete({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    });
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Personal workout plan not found' });
      return;
    }
    res.json({ success: true, message: 'Personal workout plan deleted' });
  } catch (err) {
    next(err);
  }
}

export async function activateMyWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid workout plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const target = await WorkoutPlanModel.findOne({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    });
    if (!target) {
      res.status(404).json({ success: false, message: 'Personal workout plan not found' });
      return;
    }
    await WorkoutPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF },
      { $set: { isActive: false } }
    );
    target.isActive = true;
    await target.save();
    res.json({ success: true, data: target });
  } catch (err) {
    next(err);
  }
}

export async function getMyWorkoutLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 20;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;
    const logs = await WorkoutLogModel.find({ clientId: user._id })
      .sort({ date: -1, createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}

// Pre-built system workout programs
export async function getWorkoutPrograms(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = {
      ownerType: PlanOwnerType.SYSTEM,
      isTemplate: true,
    };
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (category && Object.values(WorkoutCategory).includes(category as WorkoutCategory)) {
      filter.category = category;
    }
    if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) {
      filter.level = level;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { goal: regex }];
    }

    const programs = await WorkoutPlanModel.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, data: programs });
  } catch (err) {
    next(err);
  }
}

export async function cloneWorkoutProgram(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid program ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const source = await WorkoutPlanModel.findOne({
      _id: id,
      ownerType: PlanOwnerType.SYSTEM,
      isTemplate: true,
    }).lean();
    if (!source) {
      res.status(404).json({ success: false, message: 'Starter program not found' });
      return;
    }

    await WorkoutPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF, isActive: { $ne: false } },
      { $set: { isActive: false } }
    );

    const cloned = await WorkoutPlanModel.create({
      trainerId: null,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      category: source.category,
      name: source.name,
      description: source.description,
      goal: source.goal,
      level: source.level,
      durationWeeks: source.durationWeeks,
      isTemplate: false,
      isActive: true,
      startDate: new Date(),
      videos: source.videos || [],
      days: source.days || [],
    });
    res.status(201).json({ success: true, data: cloned });
  } catch (err) {
    next(err);
  }
}

// Guided & live classes
export async function getGuidedClasses(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filter: Record<string, unknown> = {};
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
    if (category && Object.values(WorkoutCategory).includes(category as WorkoutCategory)) {
      filter.category = category;
    }
    if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) {
      filter.level = level;
    }
    if (req.query.isLive === 'true') filter.isLive = true;
    if (req.query.isLive === 'false') filter.isLive = false;

    const classes = await GuidedClassModel.find(filter)
      .sort({ isLive: -1, scheduledAt: 1, title: 1 })
      .lean();
    res.json({ success: true, data: classes });
  } catch (err) {
    next(err);
  }
}
