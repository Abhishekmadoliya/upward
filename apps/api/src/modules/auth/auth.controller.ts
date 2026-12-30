import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserService } from '../users/user.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { WorkoutPlanModel, WorkoutLogModel } from '../workouts/workout.models.js';
import { DietPlanModel, MealLogModel, RecipeModel } from '../diets/diet.models.js';
import { ProgressEntryModel, CheckInModel } from '../progress/progress.models.js';
import { ActivityLogModel } from '../progress/activity.model.js';
import { ClientGoalModel } from '../goals/goal.model.js';
import { clerkClient } from '../../config/clerk.js';
import { UserRole } from '@fitpro/constants';

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function setRole(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { role } = req.body as { role: UserRole };
    if (role !== UserRole.TRAINER && role !== UserRole.CLIENT) {
      res.status(400).json({ success: false, message: 'Invalid role. Self-onboarding allows trainer or client only.' });
      return;
    }

    const existingUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    if (existingUser.role && existingUser.role !== role) {
      res.status(409).json({
        success: false,
        message: 'Role is already locked and cannot be changed',
      });
      return;
    }

    // Update in Clerk publicMetadata
    await clerkClient.users.updateUserMetadata(req.clerkUserId!, {
      publicMetadata: { role },
    });

    // Mirror in MongoDB
    const updatedUser = await UserService.updateRole(req.clerkUserId!, role);
    res.json({ success: true, data: updatedUser });
  } catch (err) {
    next(err);
  }
}

export async function exportMyData(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const [
      healthProfile,
      goals,
      workoutPlans,
      workoutLogs,
      dietPlans,
      mealLogs,
      recipes,
      progressEntries,
      checkIns,
      activityLogs,
    ] = await Promise.all([
      ClientProfileModel.findOne({ userId: user._id }).select('-trainerNotes').lean(),
      ClientGoalModel.findOne({ userId: user._id }).lean(),
      WorkoutPlanModel.find({ clientId: user._id }).lean(),
      WorkoutLogModel.find({ clientId: user._id }).lean(),
      DietPlanModel.find({ clientId: user._id }).lean(),
      MealLogModel.find({ clientId: user._id }).lean(),
      RecipeModel.find({ createdBy: user._id }).lean(),
      ProgressEntryModel.find({ clientId: user._id }).lean(),
      CheckInModel.find({ clientId: user._id }).lean(),
      ActivityLogModel.find({ clientId: user._id }).lean(),
    ]);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="fitpro-data-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      data: {
        user,
        healthProfile,
        goals,
        workoutPlans,
        workoutLogs,
        dietPlans,
        mealLogs,
        recipes,
        progressEntries,
        checkIns,
        activityLogs,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function requestAccountDeletion(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    // Delete user's personal data in MongoDB upon explicit confirmation
    await Promise.all([
      ClientProfileModel.deleteOne({ userId: user._id }),
      ClientGoalModel.deleteOne({ userId: user._id }),
      WorkoutPlanModel.deleteMany({ clientId: user._id, ownerType: 'self' }),
      WorkoutLogModel.deleteMany({ clientId: user._id }),
      DietPlanModel.deleteMany({ clientId: user._id, ownerType: 'self' }),
      MealLogModel.deleteMany({ clientId: user._id }),
      RecipeModel.deleteMany({ createdBy: user._id, ownerType: 'self' }),
      ProgressEntryModel.deleteMany({ clientId: user._id }),
      CheckInModel.deleteMany({ clientId: user._id }),
      ActivityLogModel.deleteMany({ clientId: user._id }),
    ]);

    res.json({
      success: true,
      data: { requested: true, requestedAt: new Date().toISOString() },
      message: 'Your personal FitPro data has been cleared and deletion request logged.',
    });
  } catch (err) {
    next(err);
  }
}
