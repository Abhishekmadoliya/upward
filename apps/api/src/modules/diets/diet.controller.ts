import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { FoodModel, DietPlanModel, MealLogModel, RecipeModel, IMicronutrients } from './diet.models.js';
import { lookupAndCacheBarcode } from './barcode.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { UserService } from '../users/user.service.js';
import { FoodPreference, MealStatus, PlanOwnerType } from '@fitpro/constants';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveTrainerClientUserId(
  trainerUserId: mongoose.Types.ObjectId,
  rawClientId: string
): Promise<mongoose.Types.ObjectId | null> {
  if (!mongoose.Types.ObjectId.isValid(rawClientId)) return null;
  const profile = await ClientProfileModel.findOne({
    trainerId: trainerUserId,
    $or: [{ userId: rawClientId }, { _id: rawClientId }],
  });
  return profile ? profile.userId : null;
}

export async function getFoods(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const preference =
      typeof req.query.preference === 'string' ? req.query.preference.trim() : '';
    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 50;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;

    const filter: Record<string, unknown> = {
      $or: [{ createdBy: null }, { createdBy: user._id }],
    };

    if (preference && Object.values(FoodPreference).includes(preference as FoodPreference)) {
      filter.preference = preference;
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$and = [{ $or: [{ name: regex }, { tags: regex }] }];
    }

    const foods = await FoodModel.find(filter).sort({ isVerified: -1, name: 1 }).limit(limit);
    res.json({ success: true, data: foods });
  } catch (err) {
    next(err);
  }
}

export async function createFood(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const name = String(req.body.name).trim();

    const existing = await FoodModel.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
      $or: [{ createdBy: null }, { createdBy: trainerUser._id }],
    });

    if (existing) {
      res.status(409).json({
        success: false,
        message: 'A food item with this name already exists',
      });
      return;
    }

    const food = await FoodModel.create({
      ...req.body,
      name,
      isVerified: false,
      createdBy: trainerUser._id,
    });

    res.status(201).json({ success: true, data: food });
  } catch (err) {
    next(err);
  }
}

export async function getDietPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const filter: Record<string, unknown> = {
      trainerId: trainerUser._id,
      ownerType: { $ne: PlanOwnerType.SELF },
    };

    if (req.query.isTemplate === 'true') filter.isTemplate = true;
    if (req.query.isTemplate === 'false') filter.isTemplate = false;

    if (typeof req.query.clientId === 'string' && req.query.clientId.trim()) {
      const clientUserId = await resolveTrainerClientUserId(
        trainerUser._id as mongoose.Types.ObjectId,
        req.query.clientId.trim()
      );
      if (!clientUserId) {
        res.json({ success: true, data: [] });
        return;
      }
      filter.clientId = clientUserId;
    }

    const plans = await DietPlanModel.find(filter)
      .populate('clientId', 'name phone avatarUrl')
      .sort({ updatedAt: -1 });

    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function getDietPlanById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plan = await DietPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    }).populate('clientId', 'name phone avatarUrl');

    if (!plan) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }

    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

function normalizeDietPayload(body: any) {
  const days = Array.isArray(body.days) && body.days.length > 0 ? body.days : undefined;
  const meals =
    Array.isArray(body.meals) && body.meals.length > 0
      ? body.meals
      : days
        ? days[0]?.meals || []
        : [];
  return { meals, ...(days !== undefined ? { days } : {}) };
}

function getIsoWeekday(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 1;
  const js = d.getUTCDay();
  return js === 0 ? 7 : js; // 1=Mon..7=Sun
}

function resolveMealsForDate(plan: any, dateStr: string): { meals: any[]; dayOfWeek: number; dayName: string } {
  const weekday = getIsoWeekday(dateStr);
  if (Array.isArray(plan?.days) && plan.days.length > 0) {
    const match = plan.days.find((d: any) => Number(d.dayOfWeek) === weekday) || plan.days[0];
    return {
      meals: match?.meals || plan?.meals || [],
      dayOfWeek: Number(match?.dayOfWeek) || weekday,
      dayName: match?.dayName || '',
    };
  }
  return { meals: plan?.meals || [], dayOfWeek: weekday, dayName: '' };
}

export async function createDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    let resolvedClientId: mongoose.Types.ObjectId | null = null;

    if (req.body.clientId) {
      resolvedClientId = await resolveTrainerClientUserId(
        trainerUser._id as mongoose.Types.ObjectId,
        String(req.body.clientId)
      );
      if (!resolvedClientId) {
        res.status(404).json({ success: false, message: 'Client not found in your roster' });
        return;
      }
    }

    const normalized = normalizeDietPayload(req.body);
    const plan = await DietPlanModel.create({
      ...req.body,
      ...normalized,
      trainerId: trainerUser._id,
      clientId: resolvedClientId,
      isTemplate: resolvedClientId ? false : Boolean(req.body.isTemplate),
    });

    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { name, waterGoalMl, targetCalories, targetProteinG, meals, days, supplements, notes } =
      req.body;
    const normalizedMeals: { meals?: any[]; days?: any[] } | null =
      meals !== undefined || days !== undefined
        ? normalizeDietPayload({ meals, days })
        : null;

    const updated = await DietPlanModel.findOneAndUpdate(
      { _id: id, trainerId: trainerUser._id },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(waterGoalMl !== undefined ? { waterGoalMl } : {}),
          ...(targetCalories !== undefined ? { targetCalories } : {}),
          ...(targetProteinG !== undefined ? { targetProteinG } : {}),
          ...(normalizedMeals?.meals !== undefined ? { meals: normalizedMeals.meals } : {}),
          ...(days !== undefined ? { days } : {}),
          ...(supplements !== undefined ? { supplements } : {}),
          ...(notes !== undefined ? { notes } : {}),
        },
      },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

async function computeDietClientWarnings(
  meals: any[],
  clientUserId: mongoose.Types.ObjectId
): Promise<string[]> {
  const profile = await ClientProfileModel.findOne({ userId: clientUserId })
    .select('allergies foodPreference')
    .lean();
  if (!profile) return [];

  const foodIds = new Set<string>();
  for (const meal of meals || []) {
    for (const item of meal.items || []) {
      if (item.foodId && mongoose.Types.ObjectId.isValid(String(item.foodId))) {
        foodIds.add(String(item.foodId));
      }
    }
  }
  if (foodIds.size === 0) return [];

  const foods = await FoodModel.find({ _id: { $in: Array.from(foodIds) } })
    .select('name preference')
    .lean();

  const warnings: string[] = [];
  const seen = new Set<string>();
  const addWarning = (msg: string) => {
    if (!seen.has(msg)) {
      seen.add(msg);
      warnings.push(msg);
    }
  };

  const allergies = (profile.allergies || [])
    .map((a) => String(a).trim())
    .filter(Boolean);

  for (const food of foods) {
    const foodNameLower = food.name.toLowerCase();

    for (const allergy of allergies) {
      const allergyLower = allergy.toLowerCase();
      const tokens = allergyLower.split(/[\s,/]+/).filter((t) => t.length >= 3);
      if (
        foodNameLower.includes(allergyLower) ||
        tokens.some((t) => foodNameLower.includes(t))
      ) {
        addWarning(
          `Allergy alert: "${food.name}" may conflict with client allergy "${allergy}".`
        );
      }
    }

    const pref = profile.foodPreference;
    if (pref === FoodPreference.VEG && (food.preference === FoodPreference.NON_VEG || food.preference === FoodPreference.EGGETARIAN)) {
      addWarning(
        `Diet mismatch: "${food.name}" (${food.preference.replace('_', '-')}) conflicts with client's vegetarian preference.`
      );
    } else if (
      pref === FoodPreference.VEGAN &&
      food.preference !== FoodPreference.VEGAN
    ) {
      addWarning(
        `Diet mismatch: "${food.name}" (${food.preference.replace('_', '-')}) may conflict with client's vegan preference.`
      );
    } else if (
      pref === FoodPreference.EGGETARIAN &&
      food.preference === FoodPreference.NON_VEG
    ) {
      addWarning(
        `Diet mismatch: "${food.name}" (non-veg) conflicts with client's eggetarian preference.`
      );
    }
  }

  return warnings;
}

export async function checkDietCompatibility(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    if (!mongoose.Types.ObjectId.isValid(id) || !clientId) {
      res.status(400).json({ success: false, message: 'Valid plan ID and clientId are required' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plan = await DietPlanModel.findOne({ _id: id, trainerId: trainerUser._id }).lean();
    if (!plan) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }

    const clientUserId = await resolveTrainerClientUserId(
      trainerUser._id as mongoose.Types.ObjectId,
      clientId
    );
    if (!clientUserId) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    const allPlanMeals = [
      ...(plan.meals || []),
      ...((plan as any).days || []).flatMap((d: any) => d.meals || []),
    ];
    const warnings = await computeDietClientWarnings(allPlanMeals, clientUserId);
    res.json({ success: true, data: { warnings } });
  } catch (err) {
    next(err);
  }
}

export async function assignDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const sourcePlan = await DietPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!sourcePlan) {
      res.status(404).json({ success: false, message: 'Diet plan template not found' });
      return;
    }

    const clientUserId = await resolveTrainerClientUserId(
      trainerUser._id as mongoose.Types.ObjectId,
      String(req.body.clientId)
    );

    if (!clientUserId) {
      res.status(404).json({ success: false, message: 'Client not found in your roster' });
      return;
    }

    const allSourceMeals = [
      ...(sourcePlan.meals || []),
      ...((sourcePlan as any).days || []).flatMap((d: any) => d.meals || []),
    ];
    const warnings = await computeDietClientWarnings(allSourceMeals, clientUserId);
    const startDate =
      typeof req.body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.startDate)
        ? new Date(`${req.body.startDate}T00:00:00.000Z`)
        : new Date();

    await DietPlanModel.updateMany(
      { trainerId: trainerUser._id, clientId: clientUserId, isTemplate: false, isActive: { $ne: false } },
      { $set: { isActive: false } }
    );

    const assignedPlan = await DietPlanModel.create({
      trainerId: trainerUser._id,
      clientId: clientUserId,
      name: sourcePlan.name,
      isTemplate: false,
      isActive: true,
      startDate,
      targetCalories: sourcePlan.targetCalories,
      targetProteinG: sourcePlan.targetProteinG,
      waterGoalMl: sourcePlan.waterGoalMl,
      meals: sourcePlan.meals,
      days: (sourcePlan as any).days || [],
      supplements: sourcePlan.supplements,
    });

    res.status(201).json({ success: true, data: assignedPlan, warnings });
  } catch (err) {
    next(err);
  }
}

export async function duplicateDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const sourcePlan = await DietPlanModel.findOne({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!sourcePlan) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }

    const duplicated = await DietPlanModel.create({
      trainerId: trainerUser._id,
      clientId: null,
      name: `${sourcePlan.name} (Copy)`,
      isTemplate: true,
      isActive: true,
      targetCalories: sourcePlan.targetCalories,
      targetProteinG: sourcePlan.targetProteinG,
      waterGoalMl: sourcePlan.waterGoalMl,
      meals: sourcePlan.meals,
      days: (sourcePlan as any).days || [],
      supplements: sourcePlan.supplements,
    });

    res.status(201).json({ success: true, data: duplicated });
  } catch (err) {
    next(err);
  }
}

export async function deleteDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }

    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await DietPlanModel.findOneAndDelete({
      _id: id,
      trainerId: trainerUser._id,
    });

    if (!deleted) {
      res.status(404).json({ success: false, message: 'Diet plan not found' });
      return;
    }

    res.json({ success: true, message: 'Diet plan deleted' });
  } catch (err) {
    next(err);
  }
}

const MICRO_KEYS: (keyof IMicronutrients)[] = [
  'fiberG',
  'sugarG',
  'sodiumMg',
  'calciumMg',
  'ironMg',
  'potassiumMg',
  'vitaminCMg',
  'vitaminDMcg',
];

function emptyMicros(): Required<IMicronutrients> {
  return {
    fiberG: 0,
    sugarG: 0,
    sodiumMg: 0,
    calciumMg: 0,
    ironMg: 0,
    potassiumMg: 0,
    vitaminCMg: 0,
    vitaminDMcg: 0,
  };
}

function addMicros(target: Required<IMicronutrients>, source?: IMicronutrients, mult = 1): void {
  if (!source) return;
  for (const k of MICRO_KEYS) {
    target[k] = Number((target[k] + (Number(source[k]) || 0) * mult).toFixed(2));
  }
}

function recomputeMealLogTotals(items: any[]) {
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;
  const totalMicronutrients = emptyMicros();

  for (const it of items || []) {
    const mult = Number(it.portionMultiplier) || 1;
    totalCalories += (Number(it.calories) || 0) * mult;
    totalProtein += (Number(it.protein) || 0) * mult;
    totalCarbs += (Number(it.carbs) || 0) * mult;
    totalFat += (Number(it.fat) || 0) * mult;
    addMicros(totalMicronutrients, it.micronutrients, mult);
  }

  return {
    totalCalories: Math.round(totalCalories),
    totalProtein: Number(totalProtein.toFixed(1)),
    totalCarbs: Number(totalCarbs.toFixed(1)),
    totalFat: Number(totalFat.toFixed(1)),
    totalMicronutrients,
  };
}

async function enrichDietPlan(planDoc: any) {
  if (!planDoc) return null;
  const foodIds = new Set<string>();
  const collectFromMeals = (meals: any[]) => {
    for (const meal of meals || []) {
      for (const item of meal.items || []) {
        if (item.foodId && mongoose.Types.ObjectId.isValid(String(item.foodId))) {
          foodIds.add(String(item.foodId));
        }
      }
    }
  };
  collectFromMeals(planDoc.meals || []);
  for (const d of planDoc.days || []) {
    collectFromMeals(d.meals || []);
  }
  const foods = foodIds.size
    ? await FoodModel.find({ _id: { $in: Array.from(foodIds) } })
        .select('name servingSize servingWeightGrams calories protein carbs fat preference imageUrl micronutrients barcode')
        .lean()
    : [];
  const foodMap = new Map(foods.map((f) => [String(f._id), f]));

  const mapMeals = (meals: any[]) =>
    (meals || []).map((meal: any) => ({
      ...meal,
      items: (meal.items || []).map((item: any) => ({
        ...item,
        food: foodMap.get(String(item.foodId)) || null,
      })),
    }));

  return {
    ...planDoc,
    meals: mapMeals(planDoc.meals || []),
    days: Array.isArray(planDoc.days)
      ? planDoc.days.map((d: any) => ({
          ...d,
          meals: mapMeals(d.meals || []),
        }))
      : [],
  };
}

export async function getTodayDiet(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const requestedSource =
      req.query.source === 'self'
        ? 'self'
        : req.query.source === 'trainer'
          ? 'trainer'
          : undefined;

    const [coachDoc, personalDoc, todayLogs] = await Promise.all([
      DietPlanModel.findOne({
        clientId: clientUser._id,
        ownerType: { $nin: [PlanOwnerType.SELF, PlanOwnerType.SYSTEM] },
        isTemplate: false,
        isActive: { $ne: false },
      })
        .sort({ createdAt: -1 })
        .lean(),
      DietPlanModel.findOne({
        clientId: clientUser._id,
        ownerType: PlanOwnerType.SELF,
        isTemplate: false,
        isActive: { $ne: false },
      })
        .sort({ updatedAt: -1 })
        .lean(),
      MealLogModel.find({ clientId: clientUser._id, date }).lean(),
    ]);

    const activeSource: 'trainer' | 'self' | null =
      requestedSource === 'self' && personalDoc
        ? 'self'
        : requestedSource === 'trainer' && coachDoc
          ? 'trainer'
          : coachDoc
            ? 'trainer'
            : personalDoc
              ? 'self'
              : null;

    const [coachPlan, personalPlan] = await Promise.all([
      enrichDietPlan(coachDoc),
      enrichDietPlan(personalDoc),
    ]);
    const plan = activeSource === 'self' ? personalPlan : coachPlan;

    const totalWaterMl = todayLogs.reduce(
      (sum, log) => sum + (Number(log.waterMlLogged) || 0),
      0
    );

    // Aggregate daily totals across free-form logged items AND checked-off planned meals
    const dailyMicros = emptyMicros();
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    const logsByMeal = new Map(todayLogs.map((l) => [l.mealType, l]));

    // 1. Free-form items logged on any meal
    for (const log of todayLogs) {
      if (log.mealType === 'water') continue;
      if (Array.isArray(log.items) && log.items.length > 0) {
        calories += Number(log.totalCalories) || 0;
        protein += Number(log.totalProtein) || 0;
        carbs += Number(log.totalCarbs) || 0;
        fat += Number(log.totalFat) || 0;
        addMicros(dailyMicros, log.totalMicronutrients, 1);
      }
    }

    const activeDayInfo = plan ? resolveMealsForDate(plan, date) : { meals: [], dayOfWeek: getIsoWeekday(date), dayName: '' };
    const effectiveMeals = activeDayInfo.meals;

    // 2. Checked-off planned meals (FIX: avoid double-counting when free-form items logged without checking off planned meal)
    for (const meal of effectiveMeals) {
      const log = logsByMeal.get(meal.mealType);
      const hasLoggedItems = Array.isArray(log?.items) && log.items.length > 0;
      const isPlannedChecked =
        log?.plannedCompleted === true ||
        (log?.plannedCompleted === undefined &&
          !hasLoggedItems &&
          (log?.status === MealStatus.EATEN || log?.status === MealStatus.CHANGED));
      if (isPlannedChecked) {
        for (const it of meal.items || []) {
          calories += Number(it.cachedCalories) || 0;
          protein += Number(it.cachedProtein) || 0;
          carbs += Number(it.cachedCarbs) || 0;
          fat += Number(it.cachedFat) || 0;
          const mult = Number(it.portionMultiplier) || 1;
          addMicros(dailyMicros, it.food?.micronutrients, mult);
        }
      }
    }

    res.json({
      success: true,
      data: {
        plan: plan ? { ...plan, meals: effectiveMeals } : null,
        activeDayOfWeek: activeDayInfo.dayOfWeek,
        activeDayName: activeDayInfo.dayName,
        coachPlan,
        personalPlan,
        activeSource,
        todayLogs,
        totalWaterMl,
        dailyTotals: {
          calories: Math.round(calories),
          protein: Number(protein.toFixed(1)),
          carbs: Number(carbs.toFixed(1)),
          fat: Number(fat.toFixed(1)),
          micronutrients: dailyMicros,
        },
        date,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logMeal(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { date, mealType } = req.body;

    const plannedCompleted =
      req.body.status === MealStatus.EATEN || req.body.status === MealStatus.CHANGED;
    const log = await MealLogModel.findOneAndUpdate(
      { clientId: clientUser._id, date, mealType },
      { $set: { ...req.body, clientId: clientUser._id, plannedCompleted } },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
}

export async function clearMealStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date = String(req.params.date);
    const mealType = String(req.params.mealType);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['breakfast', 'lunch', 'snacks', 'dinner'].includes(mealType)) {
      res.status(400).json({ success: false, message: 'Invalid date or meal type' });
      return;
    }

    const doc = await MealLogModel.findOne({ clientId: clientUser._id, date, mealType });
    if (!doc) {
      res.json({ success: true, data: { cleared: true } });
      return;
    }

    const hasItems = Array.isArray(doc.items) && doc.items.length > 0;
    const hasWater = Number(doc.waterMlLogged) > 0;
    if (!hasItems && !hasWater) {
      await MealLogModel.deleteOne({ _id: doc._id });
    } else {
      // Preserve off-plan items & water while clearing planned meal status
      await MealLogModel.updateOne(
        { _id: doc._id },
        {
          $set: { status: MealStatus.EATEN, plannedCompleted: false },
          $unset: { substituteDescription: 1 },
        }
      );
    }

    res.json({ success: true, data: { cleared: true } });
  } catch (err) {
    next(err);
  }
}

// Standalone daily water logging (never alters meal eaten/skipped statuses)
export async function setDailyWater(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const date =
      typeof req.body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
        ? req.body.date
        : new Date().toISOString().slice(0, 10);

    const existing = await MealLogModel.findOne({
      clientId: clientUser._id,
      date,
      mealType: 'water',
    });

    // Migrate any legacy water stored on meal rows into calculation baseline
    const otherLogs = await MealLogModel.find({
      clientId: clientUser._id,
      date,
      mealType: { $ne: 'water' },
    }).lean();
    const otherWater = otherLogs.reduce((s, l) => s + (Number(l.waterMlLogged) || 0), 0);

    const currentWaterDoc = Number(existing?.waterMlLogged) || 0;
    let nextWaterDoc = currentWaterDoc;

    if (typeof req.body.waterMl === 'number') {
      nextWaterDoc = Math.max(0, Math.round(req.body.waterMl - otherWater));
    } else if (typeof req.body.deltaMl === 'number') {
      nextWaterDoc = Math.max(0, Math.round(currentWaterDoc + req.body.deltaMl));
    }

    await MealLogModel.findOneAndUpdate(
      { clientId: clientUser._id, date, mealType: 'water' },
      {
        $set: {
          clientId: clientUser._id,
          date,
          mealType: 'water',
          status: MealStatus.EATEN,
          waterMlLogged: Math.min(nextWaterDoc, 15000),
        },
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: { date, totalWaterMl: nextWaterDoc + otherWater } });
  } catch (err) {
    next(err);
  }
}

// Free-form food item logging & removal
export async function logFoodItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { date, mealType, foodId, name, servingSize, portionMultiplier, calories, protein, carbs, fat, micronutrients } = req.body;

    let doc = await MealLogModel.findOne({ clientId: clientUser._id, date, mealType });
    if (!doc) {
      doc = new MealLogModel({
        clientId: clientUser._id,
        date,
        mealType,
        status: MealStatus.EATEN,
        plannedCompleted: false,
        waterMlLogged: 0,
        items: [],
      });
    }

    doc.items.push({
      ...(foodId && mongoose.Types.ObjectId.isValid(foodId) ? { foodId: new mongoose.Types.ObjectId(foodId) } : {}),
      name,
      servingSize,
      portionMultiplier: Number(portionMultiplier) || 1,
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      micronutrients: micronutrients || {},
    });

    const totals = recomputeMealLogTotals(doc.items);
    doc.totalCalories = totals.totalCalories;
    doc.totalProtein = totals.totalProtein;
    doc.totalCarbs = totals.totalCarbs;
    doc.totalFat = totals.totalFat;
    doc.totalMicronutrients = totals.totalMicronutrients;
    if (!doc.status) doc.status = MealStatus.EATEN;

    await doc.save();
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}

export async function updateLoggedFoodItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const mealLogId = String(req.params.mealLogId);
    const itemId = String(req.params.itemId);
    const nextPortion = Number(req.body?.portionMultiplier);

    if (!mongoose.Types.ObjectId.isValid(mealLogId)) {
      res.status(400).json({ success: false, message: 'Invalid meal log ID' });
      return;
    }
    if (!Number.isFinite(nextPortion) || nextPortion < 0.25 || nextPortion > 20) {
      res.status(400).json({
        success: false,
        message: 'Portion multiplier must be between 0.25 and 20',
      });
      return;
    }

    const doc = await MealLogModel.findOne({ _id: mealLogId, clientId: clientUser._id });
    if (!doc) {
      res.status(404).json({ success: false, message: 'Meal log not found' });
      return;
    }

    const target = doc.items.find((it: any) => String(it._id) === itemId);
    if (!target) {
      res.status(404).json({ success: false, message: 'Logged food item not found' });
      return;
    }

    target.portionMultiplier = Number(nextPortion.toFixed(2));
    doc.markModified('items');
    const totals = recomputeMealLogTotals(doc.items);
    doc.totalCalories = totals.totalCalories;
    doc.totalProtein = totals.totalProtein;
    doc.totalCarbs = totals.totalCarbs;
    doc.totalFat = totals.totalFat;
    doc.totalMicronutrients = totals.totalMicronutrients;
    await doc.save();

    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}

export async function removeLoggedFoodItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const mealLogId = String(req.params.mealLogId);
    const itemId = String(req.params.itemId);
    if (!mongoose.Types.ObjectId.isValid(mealLogId)) {
      res.status(400).json({ success: false, message: 'Invalid meal log ID' });
      return;
    }

    const doc = await MealLogModel.findOne({ _id: mealLogId, clientId: clientUser._id });
    if (!doc) {
      res.status(404).json({ success: false, message: 'Meal log not found' });
      return;
    }

    doc.items = doc.items.filter((it: any) => String(it._id) !== itemId);
    const totals = recomputeMealLogTotals(doc.items);
    doc.totalCalories = totals.totalCalories;
    doc.totalProtein = totals.totalProtein;
    doc.totalCarbs = totals.totalCarbs;
    doc.totalFat = totals.totalFat;
    doc.totalMicronutrients = totals.totalMicronutrients;
    await doc.save();

    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
}

// Barcode lookup (Open Food Facts + local cache)
export async function lookupFoodByBarcode(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const code = String(req.params.code || '').trim();
    if (!code) {
      res.status(400).json({ success: false, message: 'Barcode is required' });
      return;
    }
    const food = await lookupAndCacheBarcode(code);
    if (!food) {
      res.status(404).json({
        success: false,
        message: 'Product not found for this barcode. You can add it as a custom food.',
      });
      return;
    }
    res.json({ success: true, data: food });
  } catch (err) {
    next(err);
  }
}

// Client self-service food & diet plan CRUD
export async function createMyFood(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const name = String(req.body.name).trim();
    const existing = await FoodModel.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
      $or: [{ createdBy: null }, { createdBy: user._id }],
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'A food item with this name already exists' });
      return;
    }
    const food = await FoodModel.create({
      ...req.body,
      name,
      isVerified: false,
      createdBy: user._id,
    });
    res.status(201).json({ success: true, data: food });
  } catch (err) {
    next(err);
  }
}

export async function getMyDietPlans(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plans = await DietPlanModel.find({
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      isTemplate: false,
    }).sort({ isActive: -1, updatedAt: -1 });
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function getMyDietPlanById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const plan = await DietPlanModel.findOne({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    }).lean();
    if (!plan) {
      res.status(404).json({ success: false, message: 'Personal diet plan not found' });
      return;
    }
    res.json({ success: true, data: await enrichDietPlan(plan) });
  } catch (err) {
    next(err);
  }
}

export async function createMyDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { trainerId: _t, clientId: _c, ownerType: _o, isTemplate: _it, ...safeBody } = req.body || {};

    await DietPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF, isActive: { $ne: false } },
      { $set: { isActive: false } }
    );

    const normalized = normalizeDietPayload(safeBody);
    const plan = await DietPlanModel.create({
      ...safeBody,
      ...normalized,
      trainerId: null,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      isTemplate: false,
      isActive: true,
      startDate: new Date(),
    });
    res.status(201).json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
}

export async function updateMyDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const { name, waterGoalMl, targetCalories, targetProteinG, meals, days, supplements, notes } = req.body;
    const normalizedMeals: { meals?: any[]; days?: any[] } | null =
      meals !== undefined || days !== undefined
        ? normalizeDietPayload({ meals, days })
        : null;
    const updated = await DietPlanModel.findOneAndUpdate(
      { _id: id, clientId: user._id, ownerType: PlanOwnerType.SELF },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(waterGoalMl !== undefined ? { waterGoalMl } : {}),
          ...(targetCalories !== undefined ? { targetCalories } : {}),
          ...(targetProteinG !== undefined ? { targetProteinG } : {}),
          ...(normalizedMeals?.meals !== undefined ? { meals: normalizedMeals.meals } : {}),
          ...(days !== undefined ? { days } : {}),
          ...(supplements !== undefined ? { supplements } : {}),
          ...(notes !== undefined ? { notes } : {}),
        },
      },
      { new: true }
    );
    if (!updated) {
      res.status(404).json({ success: false, message: 'Personal diet plan not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteMyDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await DietPlanModel.findOneAndDelete({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    });
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Personal diet plan not found' });
      return;
    }
    res.json({ success: true, message: 'Personal diet plan deleted' });
  } catch (err) {
    next(err);
  }
}

export async function activateMyDietPlan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet plan ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const target = await DietPlanModel.findOne({
      _id: id,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
    });
    if (!target) {
      res.status(404).json({ success: false, message: 'Personal diet plan not found' });
      return;
    }
    await DietPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF },
      { $set: { isActive: false } }
    );
    target.isActive = true;
    await target.save();
    res.json({ success: true, data: target });
  } catch (err) {
    next(err);
  }
}

// System starter diet plans
export async function getDietPrograms(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const plans = await DietPlanModel.find({
      ownerType: PlanOwnerType.SYSTEM,
      isTemplate: true,
    })
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
}

export async function cloneDietProgram(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid diet program ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const source = await DietPlanModel.findOne({
      _id: id,
      ownerType: PlanOwnerType.SYSTEM,
      isTemplate: true,
    }).lean();
    if (!source) {
      res.status(404).json({ success: false, message: 'Starter diet plan not found' });
      return;
    }

    await DietPlanModel.updateMany(
      { clientId: user._id, ownerType: PlanOwnerType.SELF, isActive: { $ne: false } },
      { $set: { isActive: false } }
    );

    const cloned = await DietPlanModel.create({
      trainerId: null,
      clientId: user._id,
      ownerType: PlanOwnerType.SELF,
      name: source.name,
      isTemplate: false,
      isActive: true,
      startDate: new Date(),
      targetCalories: source.targetCalories,
      targetProteinG: source.targetProteinG,
      waterGoalMl: source.waterGoalMl,
      meals: source.meals || [],
      days: Array.isArray((source as any).days) ? (source as any).days : [],
      supplements: source.supplements || [],
      notes: source.notes,
    });
    res.status(201).json({ success: true, data: cloned });
  } catch (err) {
    next(err);
  }
}

// Recipes
export async function getRecipes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const filter: Record<string, unknown> = {
      $or: [{ ownerType: 'system' }, { createdBy: user._id }],
    };
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const preference = typeof req.query.preference === 'string' ? req.query.preference.trim() : '';
    if (preference && Object.values(FoodPreference).includes(preference as FoodPreference)) {
      filter.preference = preference;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$and = [{ $or: [{ name: regex }, { description: regex }, { tags: regex }] }];
    }
    const recipes = await RecipeModel.find(filter).sort({ ownerType: 1, name: 1 }).lean();
    res.json({ success: true, data: recipes });
  } catch (err) {
    next(err);
  }
}

export async function createMyRecipe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const recipe = await RecipeModel.create({
      ...req.body,
      ownerType: 'self',
      createdBy: user._id,
    });
    res.status(201).json({ success: true, data: recipe });
  } catch (err) {
    next(err);
  }
}

export async function deleteMyRecipe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid recipe ID' });
      return;
    }
    const user = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await RecipeModel.findOneAndDelete({
      _id: id,
      ownerType: 'self',
      createdBy: user._id,
    });
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }
    res.json({ success: true, message: 'Recipe deleted' });
  } catch (err) {
    next(err);
  }
}
