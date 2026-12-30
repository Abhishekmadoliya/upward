import { Router } from 'express';
import {
  getFoods,
  createFood,
  createMyFood,
  lookupFoodByBarcode,
  getDietPlans,
  getDietPlanById,
  createDietPlan,
  updateDietPlan,
  assignDietPlan,
  duplicateDietPlan,
  checkDietCompatibility,
  deleteDietPlan,
  getTodayDiet,
  logMeal,
  clearMealStatus,
  setDailyWater,
  logFoodItem,
  updateLoggedFoodItem,
  removeLoggedFoodItem,
  getMyDietPlans,
  getMyDietPlanById,
  createMyDietPlan,
  updateMyDietPlan,
  deleteMyDietPlan,
  activateMyDietPlan,
  getDietPrograms,
  cloneDietProgram,
  getRecipes,
  createMyRecipe,
  deleteMyRecipe,
} from './diet.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  assignPlanSchema,
  createFoodSchema,
  dietPlanSchema,
  updateDietPlanSchema,
  mealLogSchema,
  logFoodItemSchema,
  createRecipeSchema,
} from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';

export const dietsRouter = Router();

// Foods catalog + barcode lookup + client custom foods
dietsRouter.get('/foods', requireAuth, getFoods);
dietsRouter.get('/foods/barcode/:code', requireAuth, lookupFoodByBarcode);
dietsRouter.post(
  '/foods',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(createFoodSchema),
  createFood
);
dietsRouter.post('/me/foods', requireAuth, validate(createFoodSchema), createMyFood);

// System starter diet plans & recipes
dietsRouter.get('/programs', requireAuth, getDietPrograms);
dietsRouter.post('/programs/:id/clone', requireAuth, cloneDietProgram);
dietsRouter.get('/recipes', requireAuth, getRecipes);
dietsRouter.post('/me/recipes', requireAuth, validate(createRecipeSchema), createMyRecipe);
dietsRouter.delete('/me/recipes/:id', requireAuth, deleteMyRecipe);

// Client self-service personal diet plans
dietsRouter.get('/me/plans', requireAuth, getMyDietPlans);
dietsRouter.get('/me/plans/:id', requireAuth, getMyDietPlanById);
dietsRouter.post('/me/plans', requireAuth, validate(dietPlanSchema), createMyDietPlan);
dietsRouter.put('/me/plans/:id', requireAuth, validate(updateDietPlanSchema), updateMyDietPlan);
dietsRouter.patch('/me/plans/:id/activate', requireAuth, activateMyDietPlan);
dietsRouter.delete('/me/plans/:id', requireAuth, deleteMyDietPlan);

// Trainer diet plans CRUD
dietsRouter.get('/plans', requireAuth, requireRole(UserRole.TRAINER), getDietPlans);
dietsRouter.get('/plans/:id', requireAuth, requireRole(UserRole.TRAINER), getDietPlanById);
dietsRouter.post(
  '/plans',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(dietPlanSchema),
  createDietPlan
);
dietsRouter.put(
  '/plans/:id',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(updateDietPlanSchema),
  updateDietPlan
);
dietsRouter.get(
  '/plans/:id/compatibility',
  requireAuth,
  requireRole(UserRole.TRAINER),
  checkDietCompatibility
);
dietsRouter.post(
  '/plans/:id/assign',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(assignPlanSchema),
  assignDietPlan
);
dietsRouter.post(
  '/plans/:id/duplicate',
  requireAuth,
  requireRole(UserRole.TRAINER),
  duplicateDietPlan
);
dietsRouter.delete('/plans/:id', requireAuth, requireRole(UserRole.TRAINER), deleteDietPlan);

// Daily diet, water & food item logging
dietsRouter.get('/today', requireAuth, getTodayDiet);
dietsRouter.post('/logs', requireAuth, validate(mealLogSchema), logMeal);
dietsRouter.delete('/logs/:date/:mealType', requireAuth, clearMealStatus);
dietsRouter.post('/logs/items', requireAuth, validate(logFoodItemSchema), logFoodItem);
dietsRouter.patch('/logs/:mealLogId/items/:itemId', requireAuth, updateLoggedFoodItem);
dietsRouter.delete('/logs/:mealLogId/items/:itemId', requireAuth, removeLoggedFoodItem);
dietsRouter.post('/water', requireAuth, setDailyWater);
