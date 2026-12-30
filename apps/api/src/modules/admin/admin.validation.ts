import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { z, ZodError, ZodSchema } from 'zod';
import {
  FoodPreference,
  MuscleGroup,
  PlanOwnerType,
  UserRole,
  WorkoutCategory,
} from '@fitpro/constants';
import { workoutMediaSchema } from '@fitpro/validation';

const optionalMediaUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((val) => !val || val.startsWith('/') || /^https?:\/\/.+/i.test(val), {
    message: 'Must be an http(s) URL or relative path starting with /',
  })
  .optional()
  .nullable();

// ---------- Middleware Helpers ----------
export function validateAdminQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.query);
      (req as any).validatedQuery = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: 'Invalid query parameters',
          errors: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
        });
        return;
      }
      next(err);
    }
  };
}

export function validateObjectIdParam(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const val = String(req.params[paramName] || '');
    if (!mongoose.Types.ObjectId.isValid(val)) {
      res.status(400).json({ success: false, message: `Invalid ${paramName}` });
      return;
    }
    next();
  };
}

// ---------- User / Trainer / Client Schemas ----------
export const adminUpdateUserRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
});

export const adminMediaSignatureSchema = z.object({
  resourceType: z.enum(['image', 'video']),
  category: z.enum(['food', 'diet', 'exercise', 'recipe', 'class', 'workout', 'general']),
});

// ---------- Food Admin Schemas ----------
export const adminCreateFoodSchema = z.object({
  name: z.string().trim().min(2).max(120),
  servingSize: z.string().trim().min(1).max(60),
  servingWeightGrams: z.number().positive(),
  calories: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  preference: z.nativeEnum(FoodPreference).default(FoodPreference.VEG),
  imageUrl: optionalMediaUrl,
  videoUrl: optionalMediaUrl,
  barcode: z.string().trim().max(40).optional(),
  tags: z.array(z.string().trim()).optional(),
  isVerified: z.boolean().default(true),
});

export const adminUpdateFoodSchema = adminCreateFoodSchema.partial();

// ---------- Exercise Admin Schemas ----------
export const adminCreateExerciseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  muscleGroup: z.nativeEnum(MuscleGroup),
  equipment: z.string().trim().min(2).max(60),
  imageUrl: optionalMediaUrl,
  videoUrl: optionalMediaUrl,
  media: workoutMediaSchema.optional().nullable(),
  instructions: z.string().trim().max(1500).optional().nullable(),
});

export const adminUpdateExerciseSchema = adminCreateExerciseSchema.partial();

// ---------- Recipe Admin Schemas ----------
export const adminCreateRecipeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  prepMinutes: z.number().int().positive().max(600).optional().nullable(),
  servings: z.number().positive().max(50).default(1),
  preference: z.nativeEnum(FoodPreference).default(FoodPreference.VEG),
  imageUrl: optionalMediaUrl,
  videoUrl: optionalMediaUrl,
  ownerType: z.enum(['system', 'self']).default('system'),
  instructions: z.array(z.string().trim()).optional(),
  tags: z.array(z.string().trim()).optional(),
});

export const adminUpdateRecipeSchema = adminCreateRecipeSchema.partial();

// ---------- Diet Plan Admin Schemas ----------
export const adminCreateDietPlanSchema = z.object({
  name: z.string().trim().min(2).max(140),
  ownerType: z.nativeEnum(PlanOwnerType).default(PlanOwnerType.SYSTEM),
  isTemplate: z.boolean().default(true),
  isActive: z.boolean().default(true),
  targetCalories: z.number().nonnegative().optional().nullable(),
  targetProteinG: z.number().nonnegative().optional().nullable(),
  waterGoalMl: z.number().positive().default(2500),
  imageUrl: optionalMediaUrl,
  videoUrl: optionalMediaUrl,
  notes: z.string().trim().max(1500).optional().nullable(),
  supplements: z.array(z.string().trim()).optional(),
});

export const adminUpdateDietPlanSchema = adminCreateDietPlanSchema.partial();

// ---------- Workout Plan Admin Schemas ----------
export const adminCreateWorkoutPlanSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(1500).optional().nullable(),
  goal: z.string().trim().max(120).optional().nullable(),
  category: z.nativeEnum(WorkoutCategory).default(WorkoutCategory.STRENGTH),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  durationWeeks: z.number().int().positive().max(52).default(4),
  ownerType: z.nativeEnum(PlanOwnerType).default(PlanOwnerType.SYSTEM),
  isTemplate: z.boolean().default(true),
  isActive: z.boolean().default(true),
  imageUrl: optionalMediaUrl,
  videos: z.array(workoutMediaSchema).optional(),
});

export const adminUpdateWorkoutPlanSchema = adminCreateWorkoutPlanSchema.partial();

// ---------- Guided Class Admin Schemas ----------
export const adminCreateClassSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.nativeEnum(WorkoutCategory).default(WorkoutCategory.STRENGTH),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  durationMinutes: z.number().int().min(1).max(300),
  instructorName: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1500).optional().nullable(),
  thumbnailUrl: optionalMediaUrl,
  videoUrl: optionalMediaUrl,
  isLive: z.boolean().default(false),
  liveUrl: optionalMediaUrl,
  scheduledAt: z.string().datetime().optional().nullable(),
  equipment: z.string().trim().max(80).default('Bodyweight'),
  caloriesEstimate: z.number().int().nonnegative().default(150),
});

export const adminUpdateClassSchema = adminCreateClassSchema.partial();
