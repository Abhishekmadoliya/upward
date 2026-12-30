import mongoose, { Schema, Document, Types } from 'mongoose';
import { FoodPreference, MealStatus, PlanOwnerType } from '@fitpro/constants';

export interface IMicronutrients {
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  potassiumMg?: number;
  vitaminCMg?: number;
  vitaminDMcg?: number;
}

const MicronutrientsSchema = new Schema<IMicronutrients>(
  {
    fiberG: { type: Number, default: 0 },
    sugarG: { type: Number, default: 0 },
    sodiumMg: { type: Number, default: 0 },
    calciumMg: { type: Number, default: 0 },
    ironMg: { type: Number, default: 0 },
    potassiumMg: { type: Number, default: 0 },
    vitaminCMg: { type: Number, default: 0 },
    vitaminDMcg: { type: Number, default: 0 },
  },
  { _id: false }
);

// Food Model (IFCT dataset + custom + barcode cached)
export interface IFood extends Document {
  name: string;
  servingSize: string;
  servingWeightGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  preference: FoodPreference;
  imageUrl?: string;
  videoUrl?: string;
  barcode?: string;
  micronutrients?: IMicronutrients;
  tags?: string[];
  isVerified: boolean;
  createdBy?: Types.ObjectId | null;
}

const FoodSchema = new Schema<IFood>(
  {
    name: { type: String, required: true, trim: true },
    servingSize: { type: String, required: true, trim: true },
    servingWeightGrams: { type: Number, required: true },
    calories: { type: Number, required: true },
    protein: { type: Number, required: true },
    carbs: { type: Number, required: true },
    fat: { type: Number, required: true },
    preference: { type: String, enum: Object.values(FoodPreference), default: FoodPreference.VEG, index: true },
    imageUrl: { type: String, trim: true },
    videoUrl: { type: String, trim: true },
    barcode: { type: String, trim: true, index: { sparse: true } },
    micronutrients: { type: MicronutrientsSchema, default: {} },
    tags: { type: [String], default: [] },
    isVerified: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);
FoodSchema.index({ name: 1, createdBy: 1 });
export const FoodModel = mongoose.model<IFood>('Food', FoodSchema);

// Diet Plan Model
export interface IDietPlan extends Document {
  trainerId?: Types.ObjectId | null;
  clientId?: Types.ObjectId | null;
  ownerType: PlanOwnerType;
  name: string;
  isTemplate: boolean;
  isActive: boolean;
  startDate?: Date;
  targetCalories?: number;
  targetProteinG?: number;
  waterGoalMl: number;
  imageUrl?: string;
  videoUrl?: string;
  meals: any[];
  days?: any[];
  supplements?: string[];
  notes?: string;
}

const DietPlanSchema = new Schema<IDietPlan>(
  {
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    ownerType: {
      type: String,
      enum: Object.values(PlanOwnerType),
      default: PlanOwnerType.TRAINER,
      index: true,
    },
    name: { type: String, required: true },
    isTemplate: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    startDate: { type: Date },
    targetCalories: { type: Number },
    targetProteinG: { type: Number },
    waterGoalMl: { type: Number, default: 2500 },
    imageUrl: { type: String, trim: true },
    videoUrl: { type: String, trim: true },
    meals: [Schema.Types.Mixed],
    days: { type: [Schema.Types.Mixed], default: [] },
    supplements: { type: [String], default: [] },
    notes: { type: String },
  },
  { timestamps: true }
);
DietPlanSchema.index({ clientId: 1, ownerType: 1, isActive: 1 });
export const DietPlanModel = mongoose.model<IDietPlan>('DietPlan', DietPlanSchema);

// Logged Food Item subdocument
export interface ILoggedFoodItem {
  _id?: Types.ObjectId;
  foodId?: Types.ObjectId;
  name: string;
  servingSize?: string;
  portionMultiplier: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients?: IMicronutrients;
}

const LoggedFoodItemSchema = new Schema<ILoggedFoodItem>({
  foodId: { type: Schema.Types.ObjectId, ref: 'Food' },
  name: { type: String, required: true },
  servingSize: { type: String },
  portionMultiplier: { type: Number, default: 1 },
  calories: { type: Number, default: 0 },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
  micronutrients: { type: MicronutrientsSchema, default: {} },
});

// Meal Log Model
export interface IMealLog extends Document {
  clientId: Types.ObjectId;
  date: string;
  mealType: string;
  status: MealStatus;
  plannedCompleted?: boolean;
  substituteDescription?: string;
  waterMlLogged: number;
  items: ILoggedFoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalMicronutrients: IMicronutrients;
  notes?: string;
}

const MealLogSchema = new Schema<IMealLog>(
  {
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true },
    mealType: { type: String, required: true },
    status: { type: String, enum: Object.values(MealStatus), default: MealStatus.EATEN },
    plannedCompleted: { type: Boolean },
    substituteDescription: { type: String },
    waterMlLogged: { type: Number, default: 0 },
    items: { type: [LoggedFoodItemSchema], default: [] },
    totalCalories: { type: Number, default: 0 },
    totalProtein: { type: Number, default: 0 },
    totalCarbs: { type: Number, default: 0 },
    totalFat: { type: Number, default: 0 },
    totalMicronutrients: { type: MicronutrientsSchema, default: {} },
    notes: { type: String },
  },
  { timestamps: true }
);
MealLogSchema.index({ clientId: 1, date: 1, mealType: 1 });
MealLogSchema.index({ clientId: 1, date: -1 });
export const MealLogModel = mongoose.model<IMealLog>('MealLog', MealLogSchema);

// Recipe Model
export interface IRecipe extends Document {
  name: string;
  description?: string;
  prepMinutes?: number;
  servings: number;
  preference: FoodPreference;
  imageUrl?: string;
  videoUrl?: string;
  ownerType: 'system' | 'self';
  createdBy?: Types.ObjectId | null;
  ingredients: {
    foodId?: Types.ObjectId;
    name: string;
    quantityText?: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    micronutrients?: IMicronutrients;
  }[];
  instructions: string[];
  tags: string[];
}

const RecipeSchema = new Schema<IRecipe>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String },
    prepMinutes: { type: Number },
    servings: { type: Number, default: 1 },
    preference: { type: String, enum: Object.values(FoodPreference), default: FoodPreference.VEG },
    imageUrl: { type: String, trim: true },
    videoUrl: { type: String, trim: true },
    ownerType: { type: String, enum: ['system', 'self'], default: 'self', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    ingredients: { type: Schema.Types.Mixed, default: [] } as any,
    instructions: { type: [String], default: [] },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);
export const RecipeModel = mongoose.model<IRecipe>('Recipe', RecipeSchema);
