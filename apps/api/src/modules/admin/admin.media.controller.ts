import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { FoodModel, DietPlanModel, RecipeModel } from '../diets/diet.models.js';
import { ExerciseModel, WorkoutPlanModel } from '../workouts/workout.models.js';
import { GuidedClassModel } from '../workouts/class.model.js';
import {
  createAdminMediaSignature,
  isCloudinaryConfigured,
} from '../workouts/cloudinary.service.js';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanOptionalMedia<T extends Record<string, any>>(body: T, keys: string[]) {
  const out: Record<string, any> = { ...body };
  for (const key of keys) {
    if (key in out && (out[key] === '' || out[key] === null)) {
      out[key] = undefined;
    }
  }
  return out;
}

// ---------- Cloudinary Direct Media Upload Signature ----------
export async function getAdminMediaSignature(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message:
          'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in apps/api/.env, or paste an image/video URL directly.',
      });
      return;
    }
    const { resourceType, category } = req.body as {
      resourceType: 'image' | 'video';
      category: 'food' | 'diet' | 'exercise' | 'recipe' | 'class' | 'workout' | 'general';
    };
    const payload = createAdminMediaSignature(resourceType, category);
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

// ---------- Foods CRUD & Media ----------
export async function listAdminFoods(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const preference = typeof req.query.preference === 'string' ? req.query.preference : 'all';
    const mediaFilter = typeof req.query.media === 'string' ? req.query.media : 'all';

    const filter: Record<string, any> = {};
    if (q) filter.name = new RegExp(escapeRegex(q), 'i');
    if (preference !== 'all') filter.preference = preference;
    if (mediaFilter === 'missing-image') {
      filter.$or = [{ imageUrl: null }, { imageUrl: '' }, { imageUrl: { $exists: false } }];
    } else if (mediaFilter === 'missing-video') {
      filter.$or = [{ videoUrl: null }, { videoUrl: '' }, { videoUrl: { $exists: false } }];
    } else if (mediaFilter === 'has-video') {
      filter.videoUrl = { $exists: true, $nin: [null, ''] };
    }

    const foods = await FoodModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: foods });
  } catch (err) {
    next(err);
  }
}

export async function createAdminFood(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl']);
    const food = await FoodModel.create({ ...data, createdBy: null });
    res.status(201).json({ success: true, data: food });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminFood(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl']);
    const $unset: Record<string, 1> = {};
    for (const k of ['imageUrl', 'videoUrl']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const food = await FoodModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!food) {
      res.status(404).json({ success: false, message: 'Food not found' });
      return;
    }
    res.json({ success: true, data: food });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminFood(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await FoodModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Food not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

// ---------- Exercises CRUD & Media ----------
export async function listAdminExercises(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const muscleGroup = typeof req.query.muscleGroup === 'string' ? req.query.muscleGroup : 'all';
    const mediaFilter = typeof req.query.media === 'string' ? req.query.media : 'all';

    const filter: Record<string, any> = {};
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { equipment: rx }];
    }
    if (muscleGroup !== 'all') filter.muscleGroup = muscleGroup;
    if (mediaFilter === 'missing-image') {
      filter.$and = [
        { $or: [{ imageUrl: null }, { imageUrl: '' }, { imageUrl: { $exists: false } }] },
        { $or: [{ 'media.thumbnailUrl': null }, { 'media.thumbnailUrl': '' }, { 'media.thumbnailUrl': { $exists: false } }] },
      ];
    } else if (mediaFilter === 'missing-video') {
      filter.$and = [
        { $or: [{ videoUrl: null }, { videoUrl: '' }, { videoUrl: { $exists: false } }] },
        { $or: [{ 'media.url': null }, { 'media.url': '' }, { 'media.url': { $exists: false } }] },
      ];
    } else if (mediaFilter === 'has-video') {
      filter.$or = [
        { videoUrl: { $exists: true, $nin: [null, ''] } },
        { 'media.url': { $exists: true, $nin: [null, ''] } },
      ];
    }

    const exercises = await ExerciseModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: exercises });
  } catch (err) {
    next(err);
  }
}

export async function createAdminExercise(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'instructions']);
    const exercise = await ExerciseModel.create({ ...data, createdBy: null });
    res.status(201).json({ success: true, data: exercise });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminExercise(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'instructions']);
    const $unset: Record<string, 1> = {};
    for (const k of ['imageUrl', 'videoUrl', 'instructions', 'media']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const exercise = await ExerciseModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!exercise) {
      res.status(404).json({ success: false, message: 'Exercise not found' });
      return;
    }
    res.json({ success: true, data: exercise });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminExercise(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await ExerciseModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Exercise not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

// ---------- Recipes CRUD & Media ----------
export async function listAdminRecipes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter: Record<string, any> = {};
    if (q) filter.name = new RegExp(escapeRegex(q), 'i');

    const recipes = await RecipeModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: recipes });
  } catch (err) {
    next(err);
  }
}

export async function createAdminRecipe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'description']);
    const recipe = await RecipeModel.create({ ...data, createdBy: null });
    res.status(201).json({ success: true, data: recipe });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminRecipe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'description']);
    const $unset: Record<string, 1> = {};
    for (const k of ['imageUrl', 'videoUrl', 'description']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const recipe = await RecipeModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!recipe) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }
    res.json({ success: true, data: recipe });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminRecipe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await RecipeModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

// ---------- Diet Plans CRUD & Media ----------
export async function listAdminDietPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter: Record<string, any> = {};
    if (q) filter.name = new RegExp(escapeRegex(q), 'i');

    const plans = await DietPlanModel.find(filter)
      .populate('trainerId', 'name email')
      .populate('clientId', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function createAdminDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'notes']);
    const plan = await DietPlanModel.create({ ...data, meals: [], days: [] });
    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'videoUrl', 'notes']);
    const $unset: Record<string, 1> = {};
    for (const k of ['imageUrl', 'videoUrl', 'notes']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const plan = await DietPlanModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!plan) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }
    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await DietPlanModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

// ---------- Workout Plans CRUD & Media ----------
export async function listAdminWorkoutPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter: Record<string, any> = {};
    if (q) filter.name = new RegExp(escapeRegex(q), 'i');

    const plans = await WorkoutPlanModel.find(filter)
      .populate('trainerId', 'name email')
      .populate('clientId', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function createAdminWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'description', 'goal']);
    const plan = await WorkoutPlanModel.create({ ...data, days: [] });
    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['imageUrl', 'description', 'goal']);
    const $unset: Record<string, 1> = {};
    for (const k of ['imageUrl', 'description', 'goal']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const plan = await WorkoutPlanModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!plan) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }
    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminWorkoutPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await WorkoutPlanModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Workout plan not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

// ---------- Guided Classes CRUD & Media ----------
export async function listAdminClasses(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter: Record<string, any> = {};
    if (q) filter.title = new RegExp(escapeRegex(q), 'i');

    const classes = await GuidedClassModel.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, data: classes });
  } catch (err) {
    next(err);
  }
}

export async function createAdminClass(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = cleanOptionalMedia(req.body, ['thumbnailUrl', 'videoUrl', 'liveUrl', 'description']);
    if (data.scheduledAt) data.scheduledAt = new Date(data.scheduledAt);
    const created = await GuidedClassModel.create(data);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminClass(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const data = cleanOptionalMedia(req.body, ['thumbnailUrl', 'videoUrl', 'liveUrl', 'description']);
    if (data.scheduledAt) data.scheduledAt = new Date(data.scheduledAt);
    const $unset: Record<string, 1> = {};
    for (const k of ['thumbnailUrl', 'videoUrl', 'liveUrl', 'description', 'scheduledAt']) {
      if (k in req.body && (req.body[k] === '' || req.body[k] === null)) {
        delete data[k];
        $unset[k] = 1;
      }
    }
    const update: Record<string, any> = {};
    if (Object.keys(data).length > 0) update.$set = data;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const updated = await GuidedClassModel.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!updated) {
      res.status(404).json({ success: false, message: 'Guided class not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminClass(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const deleted = await GuidedClassModel.findByIdAndDelete(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Guided class not found' });
      return;
    }
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}
