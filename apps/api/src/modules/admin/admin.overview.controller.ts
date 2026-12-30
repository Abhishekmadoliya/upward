import { Response, NextFunction } from 'express';
import { UserRole } from '@fitpro/constants';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserModel } from '../users/user.model.js';
import { TrainerProfileModel } from '../trainers/trainer.model.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { ExerciseModel, WorkoutPlanModel } from '../workouts/workout.models.js';
import { DietPlanModel, FoodModel, RecipeModel } from '../diets/diet.models.js';
import { GuidedClassModel } from '../workouts/class.model.js';
import { isCloudinaryConfigured } from '../workouts/cloudinary.service.js';

function hasNonEmptyString(field: string) {
  return { [field]: { $exists: true, $nin: [null, ''] } };
}

export async function getAdminOverview(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalTrainers,
      trainerProfilesCount,
      totalClients,
      coachedClients,
      soloClients,
      recentUsers,
      foodsTotal,
      foodsWithImage,
      foodsWithVideo,
      exercisesTotal,
      exercisesWithImage,
      exercisesWithVideo,
      recipesTotal,
      recipesWithImage,
      recipesWithVideo,
      dietPlansTotal,
      dietPlansWithImage,
      dietPlansWithVideo,
      workoutPlansTotal,
      workoutPlansWithImage,
      workoutPlansWithVideo,
      classesTotal,
      classesWithImage,
      classesWithVideo,
    ] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ role: UserRole.ADMIN }),
      UserModel.countDocuments({ role: UserRole.TRAINER }),
      TrainerProfileModel.countDocuments(),
      ClientProfileModel.countDocuments(),
      ClientProfileModel.countDocuments({ trainerId: { $ne: null } }),
      ClientProfileModel.countDocuments({ trainerId: null }),
      UserModel.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .select('name email phone role createdAt')
        .lean(),
      FoodModel.countDocuments(),
      FoodModel.countDocuments(hasNonEmptyString('imageUrl')),
      FoodModel.countDocuments(hasNonEmptyString('videoUrl')),
      ExerciseModel.countDocuments(),
      ExerciseModel.countDocuments({
        $or: [hasNonEmptyString('imageUrl'), hasNonEmptyString('media.thumbnailUrl')],
      }),
      ExerciseModel.countDocuments({
        $or: [hasNonEmptyString('videoUrl'), hasNonEmptyString('media.url')],
      }),
      RecipeModel.countDocuments(),
      RecipeModel.countDocuments(hasNonEmptyString('imageUrl')),
      RecipeModel.countDocuments(hasNonEmptyString('videoUrl')),
      DietPlanModel.countDocuments(),
      DietPlanModel.countDocuments(hasNonEmptyString('imageUrl')),
      DietPlanModel.countDocuments(hasNonEmptyString('videoUrl')),
      WorkoutPlanModel.countDocuments(),
      WorkoutPlanModel.countDocuments(hasNonEmptyString('imageUrl')),
      WorkoutPlanModel.countDocuments({ 'videos.0': { $exists: true } }),
      GuidedClassModel.countDocuments(),
      GuidedClassModel.countDocuments(hasNonEmptyString('thumbnailUrl')),
      GuidedClassModel.countDocuments({
        $or: [hasNonEmptyString('videoUrl'), hasNonEmptyString('liveUrl')],
      }),
    ]);

    const mediaCoverage = [
      {
        key: 'foods',
        label: 'Foods (IFCT & Custom)',
        href: '/admin/foods',
        total: foodsTotal,
        withImage: foodsWithImage,
        withVideo: foodsWithVideo,
        missingImage: Math.max(0, foodsTotal - foodsWithImage),
      },
      {
        key: 'exercises',
        label: 'Workout Exercises',
        href: '/admin/exercises',
        total: exercisesTotal,
        withImage: exercisesWithImage,
        withVideo: exercisesWithVideo,
        missingImage: Math.max(0, exercisesTotal - exercisesWithImage),
      },
      {
        key: 'recipes',
        label: 'Recipes',
        href: '/admin/diets?tab=recipes',
        total: recipesTotal,
        withImage: recipesWithImage,
        withVideo: recipesWithVideo,
        missingImage: Math.max(0, recipesTotal - recipesWithImage),
      },
      {
        key: 'dietPlans',
        label: 'Diet Plans',
        href: '/admin/diets?tab=plans',
        total: dietPlansTotal,
        withImage: dietPlansWithImage,
        withVideo: dietPlansWithVideo,
        missingImage: Math.max(0, dietPlansTotal - dietPlansWithImage),
      },
      {
        key: 'workoutPlans',
        label: 'Workout Plans',
        href: '/admin/workouts?tab=plans',
        total: workoutPlansTotal,
        withImage: workoutPlansWithImage,
        withVideo: workoutPlansWithVideo,
        missingImage: Math.max(0, workoutPlansTotal - workoutPlansWithImage),
      },
      {
        key: 'classes',
        label: 'Guided Classes',
        href: '/admin/workouts?tab=classes',
        total: classesTotal,
        withImage: classesWithImage,
        withVideo: classesWithVideo,
        missingImage: Math.max(0, classesTotal - classesWithImage),
      },
    ];

    const totalMissingImages = mediaCoverage.reduce((sum, row) => sum + row.missingImage, 0);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalAdmins,
          totalTrainers,
          trainerProfilesCount,
          totalClients,
          coachedClients,
          soloClients,
          totalMissingImages,
          cloudinaryConfigured: isCloudinaryConfigured(),
        },
        mediaCoverage,
        recentUsers,
      },
    });
  } catch (err) {
    next(err);
  }
}
