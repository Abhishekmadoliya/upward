import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { UserRole } from '@fitpro/constants';
import { clerkClient } from '../../config/clerk.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserModel } from '../users/user.model.js';
import { TrainerProfileModel } from '../trainers/trainer.model.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { WorkoutPlanModel } from '../workouts/workout.models.js';
import { DietPlanModel } from '../diets/diet.models.js';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listAdminUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role : 'all';
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '100'), 10) || 100));

    const filter: Record<string, any> = {};
    if (role !== 'all' && Object.values(UserRole).includes(role as UserRole)) {
      filter.role = role;
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { clerkUserId: rx }];
    }

    const users = await UserModel.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminUserRole(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = String(req.params.userId);
    const { role } = req.body as { role: UserRole };

    const user = await UserModel.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    // Best-effort sync to Clerk publicMetadata so session claims stay aligned
    if (user.clerkUserId && !user.clerkUserId.startsWith('managed_')) {
      try {
        await clerkClient.users.updateUserMetadata(user.clerkUserId, {
          publicMetadata: { role },
        });
      } catch (clerkErr) {
        console.warn('[admin] Clerk role sync warning:', clerkErr);
      }
    }

    user.role = role;
    await user.save();

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function listAdminTrainers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const userFilter: Record<string, any> = { role: UserRole.TRAINER };
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      userFilter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const trainers = await UserModel.find(userFilter).sort({ createdAt: -1 }).lean();
    const trainerIds = trainers.map((t) => t._id);

    const [profiles, clientCounts, workoutCounts, dietCounts] = await Promise.all([
      TrainerProfileModel.find({ userId: { $in: trainerIds } }).lean(),
      ClientProfileModel.aggregate([
        { $match: { trainerId: { $in: trainerIds } } },
        { $group: { _id: '$trainerId', count: { $sum: 1 } } },
      ]),
      WorkoutPlanModel.aggregate([
        { $match: { trainerId: { $in: trainerIds } } },
        { $group: { _id: '$trainerId', count: { $sum: 1 } } },
      ]),
      DietPlanModel.aggregate([
        { $match: { trainerId: { $in: trainerIds } } },
        { $group: { _id: '$trainerId', count: { $sum: 1 } } },
      ]),
    ]);

    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));
    const clientMap = new Map(clientCounts.map((c) => [String(c._id), c.count]));
    const workoutMap = new Map(workoutCounts.map((w) => [String(w._id), w.count]));
    const dietMap = new Map(dietCounts.map((d) => [String(d._id), d.count]));

    const data = trainers.map((t) => {
      const id = String(t._id);
      const profile = profileMap.get(id) || null;
      return {
        _id: t._id,
        name: t.name,
        email: t.email,
        phone: t.phone,
        avatarUrl: t.avatarUrl,
        createdAt: t.createdAt,
        profile: profile
          ? {
              slug: profile.slug,
              brandName: profile.brandName,
              specialization: profile.specialization || [],
              experienceYears: profile.experienceYears || 0,
              bio: profile.bio,
            }
          : null,
        clientCount: clientMap.get(id) || 0,
        workoutPlanCount: workoutMap.get(id) || 0,
        dietPlanCount: dietMap.get(id) || 0,
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listAdminTrainerClients(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerId = new mongoose.Types.ObjectId(String(req.params.trainerId));
    const trainer = await UserModel.findById(trainerId).select('name email phone role').lean();
    if (!trainer) {
      res.status(404).json({ success: false, message: 'Trainer not found' });
      return;
    }

    const clients = await ClientProfileModel.find({ trainerId })
      .populate('userId', 'name email phone avatarUrl createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const clientUserIds = clients
      .map((c: any) => c.userId?._id)
      .filter((id: any) => Boolean(id));

    const [activeWorkouts, activeDiets] = await Promise.all([
      WorkoutPlanModel.find({
        clientId: { $in: clientUserIds },
        trainerId,
        isTemplate: false,
        isActive: { $ne: false },
      })
        .select('clientId name startDate')
        .lean(),
      DietPlanModel.find({
        clientId: { $in: clientUserIds },
        trainerId,
        isTemplate: false,
        isActive: { $ne: false },
      })
        .select('clientId name startDate')
        .lean(),
    ]);

    const wMap = new Map(activeWorkouts.map((w) => [String(w.clientId), w]));
    const dMap = new Map(activeDiets.map((d) => [String(d.clientId), d]));

    const enrichedClients = clients.map((c: any) => {
      const uid = String(c.userId?._id || '');
      return {
        ...c,
        activeWorkout: wMap.get(uid) || null,
        activeDiet: dMap.get(uid) || null,
      };
    });

    res.json({
      success: true,
      data: {
        trainer,
        clients: enrichedClients,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminAllClients(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const type = typeof req.query.type === 'string' ? req.query.type : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '100'), 10) || 100));

    const filter: Record<string, any> = {};
    if (type === 'coached') filter.trainerId = { $ne: null };
    if (type === 'solo') filter.trainerId = null;

    const clients = await ClientProfileModel.find(filter)
      .populate('userId', 'name email phone avatarUrl createdAt')
      .populate('trainerId', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const filtered = q
      ? clients.filter((c: any) => {
          const name = String(c.userId?.name || '').toLowerCase();
          const email = String(c.userId?.email || '').toLowerCase();
          const phone = String(c.userId?.phone || '').toLowerCase();
          const goal = String(c.goal || '').toLowerCase();
          const trainerName = String(c.trainerId?.name || '').toLowerCase();
          return (
            name.includes(q) ||
            email.includes(q) ||
            phone.includes(q) ||
            goal.includes(q) ||
            trainerName.includes(q)
          );
        })
      : clients;

    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
}
