import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { ClientProfileModel } from './client.model.js';
import { UserService } from '../users/user.service.js';

export async function getMyHealthProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const profile = await ClientProfileModel.findOne({ userId: clientUser._id })
      .select('-trainerNotes')
      .populate('trainerId', 'name phone avatarUrl')
      .lean();

    res.json({
      success: true,
      data: profile ? { ...profile, hasTrainer: Boolean(profile.trainerId) } : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function submitHealthProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { trainerId: _ignoreTrainerId, trainerNotes: _ignoreNotes, ...safeBody } = req.body || {};

    const profile = await ClientProfileModel.findOneAndUpdate(
      { userId: clientUser._id },
      {
        $set: { ...safeBody, userId: clientUser._id },
        $setOnInsert: { trainerId: null },
      },
      { upsert: true, new: true }
    )
      .select('-trainerNotes')
      .populate('trainerId', 'name phone avatarUrl')
      .lean();

    res.json({
      success: true,
      data: profile ? { ...profile, hasTrainer: Boolean(profile.trainerId) } : null,
    });
  } catch (err) {
    next(err);
  }
}
