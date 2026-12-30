import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { ProgressEntryModel, CheckInModel } from './progress.models.js';
import { ActivityLogModel } from './activity.model.js';
import { WorkoutLogModel, ExerciseModel } from '../workouts/workout.models.js';
import {
  createCloudinaryImageSignature,
  isCloudinaryConfigured,
} from '../workouts/cloudinary.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { UserService } from '../users/user.service.js';
import { WorkoutLogStatus } from '@fitpro/constants';

export async function logProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { date, weightKg } = req.body;

    const entry = await ProgressEntryModel.findOneAndUpdate(
      { clientId: clientUser._id, date },
      { $set: { ...req.body, clientId: clientUser._id } },
      { upsert: true, new: true }
    );

    if (typeof weightKg === 'number' && weightKg > 0) {
      await ClientProfileModel.updateOne(
        { userId: clientUser._id },
        { $set: { currentWeightKg: weightKg } }
      );
    }

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
}

export async function getMyProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const [entries, checkIns] = await Promise.all([
      ProgressEntryModel.find({ clientId: clientUser._id }).sort({ date: -1 }).limit(60),
      CheckInModel.find({ clientId: clientUser._id }).sort({ weekOf: -1 }).limit(12),
    ]);

    res.json({ success: true, data: { entries, checkIns } });
  } catch (err) {
    next(err);
  }
}

export async function getClientProgress(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawClientId = String(req.params.clientId);
    if (!mongoose.Types.ObjectId.isValid(rawClientId)) {
      res.status(400).json({ success: false, message: 'Invalid client ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const profile = await ClientProfileModel.findOne({
      trainerId: trainerUser._id,
      $or: [{ userId: rawClientId }, { _id: rawClientId }],
    });

    if (!profile) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    const [entries, checkIns] = await Promise.all([
      ProgressEntryModel.find({ clientId: profile.userId }).sort({ date: -1 }).limit(60),
      CheckInModel.find({ clientId: profile.userId }).sort({ weekOf: -1 }).limit(12),
    ]);

    res.json({ success: true, data: { entries, checkIns } });
  } catch (err) {
    next(err);
  }
}

export async function submitCheckIn(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { weekOf } = req.body;

    const checkIn = await CheckInModel.findOneAndUpdate(
      { clientId: clientUser._id, weekOf },
      { $set: { ...req.body, clientId: clientUser._id } },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, data: checkIn });
  } catch (err) {
    next(err);
  }
}

export async function addCheckInFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid check-in ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const checkIn = await CheckInModel.findById(id);
    if (!checkIn) {
      res.status(404).json({ success: false, message: 'Check-in not found' });
      return;
    }

    const clientProfile = await ClientProfileModel.findOne({
      trainerId: trainerUser._id,
      userId: checkIn.clientId,
    });

    if (!clientProfile) {
      res.status(403).json({ success: false, message: 'Forbidden: client is not in your roster' });
      return;
    }

    checkIn.trainerFeedback = req.body.trainerFeedback;
    await checkIn.save();

    res.json({ success: true, data: checkIn });
  } catch (err) {
    next(err);
  }
}

export async function getActivityLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const filter: Record<string, unknown> = { clientId: clientUser._id };
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    if (from || to) {
      filter.date = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: to } : {}),
      };
    }
    const logs = await ActivityLogModel.find(filter).sort({ date: -1 }).limit(90).lean();
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}

export async function upsertActivityLog(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date = String(req.params.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ success: false, message: 'Date must be YYYY-MM-DD' });
      return;
    }

    const log = await ActivityLogModel.findOneAndUpdate(
      { clientId: clientUser._id, date },
      {
        $set: {
          clientId: clientUser._id,
          date,
          steps: Number(req.body.steps) || 0,
          distanceKm: Number(req.body.distanceKm) || 0,
          caloriesBurned: Number(req.body.caloriesBurned) || 0,
          activeMinutes: Number(req.body.activeMinutes) || 0,
          source: req.body.source || 'manual',
        },
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
}

export async function getPersonalRecords(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const logs = await WorkoutLogModel.find({
      clientId: clientUser._id,
      status: WorkoutLogStatus.COMPLETED,
    })
      .sort({ date: -1 })
      .lean();

    const prMap = new Map<
      string,
      {
        exerciseId: string;
        exerciseName: string;
        maxWeightKg: number;
        estimated1RM: number;
        maxReps: number;
        maxSetVolume: number;
        achievedDate: string;
      }
    >();
    const unknownIds = new Set<string>();

    for (const log of logs) {
      for (const ex of log.exercises || []) {
        const exId = String(ex.exerciseId || '');
        if (!exId) continue;
        if (!ex.exerciseName && mongoose.Types.ObjectId.isValid(exId)) {
          unknownIds.add(exId);
        }

        const current = prMap.get(exId) || {
          exerciseId: exId,
          exerciseName: ex.exerciseName || '',
          maxWeightKg: 0,
          estimated1RM: 0,
          maxReps: 0,
          maxSetVolume: 0,
          achievedDate: log.date,
        };

        for (const s of ex.sets || []) {
          const w = Number(s.actualWeightKg) || 0;
          const r = Number(s.actualReps) || 0;
          const vol = w * r;
          const e1rm = w > 0 && r > 0 ? Number((w * (1 + r / 30)).toFixed(1)) : 0;

          if (w > current.maxWeightKg) {
            current.maxWeightKg = w;
            current.achievedDate = log.date;
          }
          if (e1rm > current.estimated1RM) current.estimated1RM = e1rm;
          if (r > current.maxReps) current.maxReps = r;
          if (vol > current.maxSetVolume) current.maxSetVolume = vol;
        }
        prMap.set(exId, current);
      }
    }

    if (unknownIds.size > 0) {
      const exDocs = await ExerciseModel.find({
        _id: { $in: Array.from(unknownIds) },
      })
        .select('name')
        .lean();
      const nameMap = new Map(exDocs.map((e) => [String(e._id), e.name]));
      for (const pr of prMap.values()) {
        if (!pr.exerciseName) {
          pr.exerciseName = nameMap.get(pr.exerciseId) || 'Exercise';
        }
      }
    }

    const prs = Array.from(prMap.values())
      .filter((p) => p.maxWeightKg > 0 || p.maxReps > 0)
      .sort((a, b) => b.estimated1RM - a.estimated1RM || b.maxReps - a.maxReps);

    res.json({ success: true, data: prs });
  } catch (err) {
    next(err);
  }
}

export async function getProgressPhotoSignature(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message: 'Cloudinary is not configured yet. Add CLOUDINARY_* keys in apps/api/.env to upload progress photos.',
      });
      return;
    }
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const sig = createCloudinaryImageSignature(String(clientUser._id));
    res.json({ success: true, data: sig });
  } catch (err) {
    next(err);
  }
}
