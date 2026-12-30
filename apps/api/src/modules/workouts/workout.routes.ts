import { Router } from 'express';
import {
  getExercises,
  createExercise,
  createMyExercise,
  getCloudinaryUploadSignature,
  getWorkoutPlans,
  getWorkoutPlanById,
  createWorkoutPlan,
  updateWorkoutPlan,
  assignWorkoutPlan,
  duplicateWorkoutPlan,
  deleteWorkoutPlan,
  getTodayWorkoutV2,
  logWorkout,
  getMyWorkoutPlans,
  getMyWorkoutPlanById,
  createMyWorkoutPlan,
  updateMyWorkoutPlan,
  deleteMyWorkoutPlan,
  activateMyWorkoutPlan,
  getMyWorkoutLogs,
  getWorkoutPrograms,
  cloneWorkoutProgram,
  getGuidedClasses,
} from './workout.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  assignPlanSchema,
  createExerciseSchema,
  workoutPlanSchema,
  updateWorkoutPlanSchema,
  workoutLogSchema,
} from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';

export const workoutsRouter = Router();

// Shared catalog + client self-service exercise creation
workoutsRouter.get('/exercises', requireAuth, getExercises);
workoutsRouter.post(
  '/exercises',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(createExerciseSchema),
  createExercise
);
workoutsRouter.post(
  '/me/exercises',
  requireAuth,
  validate(createExerciseSchema),
  createMyExercise
);

// System starter programs & guided/live classes
workoutsRouter.get('/programs', requireAuth, getWorkoutPrograms);
workoutsRouter.post('/programs/:id/clone', requireAuth, cloneWorkoutProgram);
workoutsRouter.get('/classes', requireAuth, getGuidedClasses);

// Cloudinary direct upload signature (trainer workout videos)
workoutsRouter.post(
  '/media/cloudinary-signature',
  requireAuth,
  requireRole(UserRole.TRAINER),
  getCloudinaryUploadSignature
);

// Client self-service personal workout plans
workoutsRouter.get('/me/plans', requireAuth, getMyWorkoutPlans);
workoutsRouter.get('/me/plans/:id', requireAuth, getMyWorkoutPlanById);
workoutsRouter.post('/me/plans', requireAuth, validate(workoutPlanSchema), createMyWorkoutPlan);
workoutsRouter.put('/me/plans/:id', requireAuth, validate(updateWorkoutPlanSchema), updateMyWorkoutPlan);
workoutsRouter.patch('/me/plans/:id/activate', requireAuth, activateMyWorkoutPlan);
workoutsRouter.delete('/me/plans/:id', requireAuth, deleteMyWorkoutPlan);
workoutsRouter.get('/me/logs', requireAuth, getMyWorkoutLogs);

// Trainer workout plans CRUD
workoutsRouter.get('/plans', requireAuth, requireRole(UserRole.TRAINER), getWorkoutPlans);
workoutsRouter.get('/plans/:id', requireAuth, requireRole(UserRole.TRAINER), getWorkoutPlanById);
workoutsRouter.post(
  '/plans',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(workoutPlanSchema),
  createWorkoutPlan
);
workoutsRouter.put(
  '/plans/:id',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(updateWorkoutPlanSchema),
  updateWorkoutPlan
);
workoutsRouter.post(
  '/plans/:id/assign',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(assignPlanSchema),
  assignWorkoutPlan
);
workoutsRouter.post(
  '/plans/:id/duplicate',
  requireAuth,
  requireRole(UserRole.TRAINER),
  duplicateWorkoutPlan
);
workoutsRouter.delete('/plans/:id', requireAuth, requireRole(UserRole.TRAINER), deleteWorkoutPlan);

// Daily workout & logging
workoutsRouter.get('/today', requireAuth, getTodayWorkoutV2);
workoutsRouter.post('/logs', requireAuth, validate(workoutLogSchema), logWorkout);
