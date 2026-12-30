import { Router } from 'express';
import { UserRole } from '@fitpro/constants';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  adminCreateClassSchema,
  adminCreateDietPlanSchema,
  adminCreateExerciseSchema,
  adminCreateFoodSchema,
  adminCreateRecipeSchema,
  adminCreateWorkoutPlanSchema,
  adminMediaSignatureSchema,
  adminUpdateClassSchema,
  adminUpdateDietPlanSchema,
  adminUpdateExerciseSchema,
  adminUpdateFoodSchema,
  adminUpdateRecipeSchema,
  adminUpdateUserRoleSchema,
  adminUpdateWorkoutPlanSchema,
  validateObjectIdParam,
} from './admin.validation.js';
import { getAdminOverview } from './admin.overview.controller.js';
import {
  listAdminAllClients,
  listAdminTrainerClients,
  listAdminTrainers,
  listAdminUsers,
  updateAdminUserRole,
} from './admin.users.controller.js';
import {
  createAdminClass,
  createAdminDietPlan,
  createAdminExercise,
  createAdminFood,
  createAdminRecipe,
  createAdminWorkoutPlan,
  deleteAdminClass,
  deleteAdminDietPlan,
  deleteAdminExercise,
  deleteAdminFood,
  deleteAdminRecipe,
  deleteAdminWorkoutPlan,
  getAdminMediaSignature,
  listAdminClasses,
  listAdminDietPlans,
  listAdminExercises,
  listAdminFoods,
  listAdminRecipes,
  listAdminWorkoutPlans,
  updateAdminClass,
  updateAdminDietPlan,
  updateAdminExercise,
  updateAdminFood,
  updateAdminRecipe,
  updateAdminWorkoutPlan,
} from './admin.media.controller.js';

export const adminRouter = Router();

// Strictly protect every admin endpoint
adminRouter.use(requireAuth, requireRole(UserRole.ADMIN));

// Overview
adminRouter.get('/overview', getAdminOverview);

// Users, Trainers & Clients Directory
adminRouter.get('/users', listAdminUsers);
adminRouter.patch(
  '/users/:userId/role',
  validateObjectIdParam('userId'),
  validate(adminUpdateUserRoleSchema),
  updateAdminUserRole
);
adminRouter.get('/trainers', listAdminTrainers);
adminRouter.get(
  '/trainers/:trainerId/clients',
  validateObjectIdParam('trainerId'),
  listAdminTrainerClients
);
adminRouter.get('/clients', listAdminAllClients);

// Cloudinary direct upload signature (images & videos)
adminRouter.post(
  '/media/cloudinary-signature',
  validate(adminMediaSignatureSchema),
  getAdminMediaSignature
);

// Foods CRUD & Media
adminRouter.get('/foods', listAdminFoods);
adminRouter.post('/foods', validate(adminCreateFoodSchema), createAdminFood);
adminRouter.patch(
  '/foods/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateFoodSchema),
  updateAdminFood
);
adminRouter.delete('/foods/:id', validateObjectIdParam('id'), deleteAdminFood);

// Exercises CRUD & Media
adminRouter.get('/exercises', listAdminExercises);
adminRouter.post('/exercises', validate(adminCreateExerciseSchema), createAdminExercise);
adminRouter.patch(
  '/exercises/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateExerciseSchema),
  updateAdminExercise
);
adminRouter.delete('/exercises/:id', validateObjectIdParam('id'), deleteAdminExercise);

// Recipes CRUD & Media
adminRouter.get('/recipes', listAdminRecipes);
adminRouter.post('/recipes', validate(adminCreateRecipeSchema), createAdminRecipe);
adminRouter.patch(
  '/recipes/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateRecipeSchema),
  updateAdminRecipe
);
adminRouter.delete('/recipes/:id', validateObjectIdParam('id'), deleteAdminRecipe);

// Diet Plans CRUD & Media
adminRouter.get('/diet-plans', listAdminDietPlans);
adminRouter.post('/diet-plans', validate(adminCreateDietPlanSchema), createAdminDietPlan);
adminRouter.patch(
  '/diet-plans/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateDietPlanSchema),
  updateAdminDietPlan
);
adminRouter.delete('/diet-plans/:id', validateObjectIdParam('id'), deleteAdminDietPlan);

// Workout Plans CRUD & Media
adminRouter.get('/workout-plans', listAdminWorkoutPlans);
adminRouter.post(
  '/workout-plans',
  validate(adminCreateWorkoutPlanSchema),
  createAdminWorkoutPlan
);
adminRouter.patch(
  '/workout-plans/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateWorkoutPlanSchema),
  updateAdminWorkoutPlan
);
adminRouter.delete('/workout-plans/:id', validateObjectIdParam('id'), deleteAdminWorkoutPlan);

// Guided Classes CRUD & Media
adminRouter.get('/classes', listAdminClasses);
adminRouter.post('/classes', validate(adminCreateClassSchema), createAdminClass);
adminRouter.patch(
  '/classes/:id',
  validateObjectIdParam('id'),
  validate(adminUpdateClassSchema),
  updateAdminClass
);
adminRouter.delete('/classes/:id', validateObjectIdParam('id'), deleteAdminClass);
