import {
  UserRole,
  ClientStatus,
  InviteStatus,
  WorkoutLogStatus,
  MealStatus,
  FoodPreference,
  MuscleGroup,
  NotificationType,
  LeadStatus,
  PlanOwnerType,
  WorkoutCategory,
  WorkoutLogSource,
  ChatMessageType,
  ChatMessageStatus,
} from '@fitpro/constants';

// ----------------- User & Profiles -----------------
export interface User {
  id: string;
  clerkUserId: string;
  role: UserRole | null;
  name: string;
  phone: string;
  avatarUrl?: string;
  consentAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrainerSiteStat {
  label: string;
  value: string;
}

export interface TrainerSiteProgram {
  id: string;
  title: string;
  duration?: string;
  priceLabel?: string;
  description?: string;
  features: string[];
  featured?: boolean;
}

export interface TrainerSiteTransformation {
  clientName: string;
  description: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
}

export interface TrainerSiteTestimonial {
  id: string;
  name: string;
  result?: string;
  quote: string;
}

export interface TrainerSiteFaq {
  id: string;
  question: string;
  answer: string;
}

export interface TrainerSiteSocials {
  instagram?: string;
  youtube?: string;
  linkedin?: string;
  website?: string;
}

export interface TrainerSiteSeo {
  title?: string;
  description?: string;
  ogImageUrl?: string;
}

export interface TrainerSiteTheme {
  accentColor: string;
  secondaryColor?: string;
  surfaceMode: 'light' | 'dark';
  buttonStyle: 'rounded' | 'sharp' | 'pill';
}

export interface TrainerSiteContent {
  brandName: string;
  tagline?: string;
  logoUrl?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  heroCtaLabel?: string;
  heroImageUrl?: string;
  aboutHeading?: string;
  aboutBody?: string;
  experienceYears?: number;
  specialization?: string[];
  certifications?: string[];
  stats?: TrainerSiteStat[];
  programs?: TrainerSiteProgram[];
  transformations?: TrainerSiteTransformation[];
  testimonials?: TrainerSiteTestimonial[];
  faqs?: TrainerSiteFaq[];
  socials?: TrainerSiteSocials;
  contactPhone?: string;
  contactEmail?: string;
  showWhatsApp?: boolean;
  footerNote?: string;
  seo?: TrainerSiteSeo;
}

export interface TrainerWebsiteSnapshot {
  templateKey: string;
  theme: TrainerSiteTheme;
  content: TrainerSiteContent;
  updatedAt?: string;
}

export interface SiteTemplateMeta {
  id?: string;
  key: string;
  name: string;
  tagline: string;
  description: string;
  category: 'editorial' | 'performance' | 'wellness' | 'creator';
  previewImageUrl?: string;
  accentColor: string;
  supportsDark: boolean;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  defaultTheme: TrainerSiteTheme;
}

export interface SlugHistoryEntry {
  slug: string;
  releasedAt: string;
  expiresAt: string;
}

export interface SlugAvailabilityResult {
  slug: string;
  normalized: string;
  available: boolean;
  reason?: string;
  suggestions: string[];
}

export interface TrainerProfile {
  id: string;
  userId: string;
  slug: string; // e.g. "coach-rahul" for coach-rahul.fitpro.com
  brandName?: string;
  logoUrl?: string;
  templateKey?: string;
  specialization: string[];
  experienceYears: number;
  bio?: string;
  coverImageUrl?: string;
  certifications?: string[];
  transformations?: TrainerSiteTransformation[];
  customDomain?: string; // Phase 2 (e.g. coachrahul.com)
  customDomainStatus?: 'none' | 'pending' | 'verified';
  isPublished?: boolean;
  publishedAt?: string;
  draftSite?: TrainerWebsiteSnapshot;
  publishedSite?: TrainerWebsiteSnapshot;
  slugHistory?: SlugHistoryEntry[];
  user?: User;
}

export interface PublicTrainerSitePayload {
  redirectToSlug?: string;
  slug: string;
  brandName: string;
  templateKey: string;
  theme: TrainerSiteTheme;
  content: TrainerSiteContent;
  publishedAt?: string;
  coach: {
    name: string;
    avatarUrl?: string;
    phone?: string;
  };
}

export interface Lead {
  id: string;
  trainerId: string;
  name: string;
  phone: string;
  goal: string;
  note?: string;
  status: LeadStatus;
  createdAt: string;
}

export interface ClientProfile {
  id: string;
  userId: string;
  trainerId: string | null;
  hasTrainer?: boolean;
  age?: number;
  goal: string;
  targetWeightKg?: number;
  heightCm: number;
  currentWeightKg?: number;
  conditions?: string[];
  allergies?: string[];
  foodPreference: FoodPreference;
  lifestyle?: string;
  tags?: string[];
  trainerNotes?: string;
  isManaged?: boolean;
  status: ClientStatus;
  user?: User;
  trainer?: User;
}

// ----------------- Workouts -----------------
export interface WorkoutMediaItem {
  id: string;
  provider: 'cloudinary' | 'youtube';
  url: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  publicId?: string;
  title?: string;
  durationSec?: number;
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  ownerId?: string;
  rightsConfirmed?: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  videoUrl?: string;
  media?: WorkoutMediaItem;
  instructions?: string;
  createdBy?: string | null;
}

export interface WorkoutSet {
  setNumber: number;
  targetReps: number;
  targetWeightKg?: number;
  actualReps?: number;
  actualWeightKg?: number;
  isCompleted?: boolean;
}

export interface OverloadSuggestion {
  lastWeightKg?: number;
  lastReps?: number;
  suggestedWeightKg?: number;
  suggestedReps?: number;
  reason: string;
}

export interface PlanExerciseItem {
  exerciseId: string;
  exercise?: Exercise;
  exerciseType?: 'reps' | 'time' | 'distance';
  supersetGroup?: string | null;
  sets: WorkoutSet[];
  restSeconds: number;
  notes?: string;
  videos?: WorkoutMediaItem[];
}

export interface WorkoutDay {
  dayOfWeek: number;
  dayName: string;
  isRestDay?: boolean;
  exercises: PlanExerciseItem[];
}

export interface WorkoutPlan {
  id: string;
  trainerId?: string | null;
  clientId?: string | null;
  ownerType?: PlanOwnerType;
  category?: WorkoutCategory;
  name: string;
  description?: string;
  goal?: string;
  level?: 'beginner' | 'intermediate' | 'advanced';
  durationWeeks?: number;
  isTemplate: boolean;
  isActive?: boolean;
  startDate?: string;
  videos?: WorkoutMediaItem[];
  days: WorkoutDay[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutLog {
  id: string;
  clientId: string;
  planId?: string | null;
  title?: string;
  category?: WorkoutCategory;
  source?: WorkoutLogSource;
  caloriesBurned?: number;
  date: string;
  status: WorkoutLogStatus;
  exercises: {
    exerciseId: string;
    exerciseName?: string;
    sets: WorkoutSet[];
  }[];
  durationMinutes?: number;
  notes?: string;
  skipReason?: string;
  createdAt: string;
}

export interface GuidedClass {
  _id?: string;
  id: string;
  title: string;
  category: WorkoutCategory;
  level: 'beginner' | 'intermediate' | 'advanced';
  durationMinutes: number;
  instructorName: string;
  description?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  isLive: boolean;
  liveUrl?: string;
  scheduledAt?: string;
  equipment?: string;
  caloriesEstimate?: number;
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  maxWeightKg: number;
  estimated1RM: number;
  maxReps: number;
  maxSetVolume: number;
  achievedDate: string;
}

// ----------------- Diet -----------------
export interface Micronutrients {
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  potassiumMg?: number;
  vitaminCMg?: number;
  vitaminDMcg?: number;
}

export interface FoodItem {
  id: string;
  _id?: string;
  name: string;
  servingSize: string;
  servingWeightGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  preference: FoodPreference;
  imageUrl?: string;
  barcode?: string;
  micronutrients?: Micronutrients;
  isVerified?: boolean;
  createdBy?: string | null;
  tags?: string[];
}

export interface LoggedFoodItem {
  _id?: string;
  id?: string;
  foodId?: string;
  name: string;
  servingSize?: string;
  portionMultiplier: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients?: Micronutrients;
}

export interface Recipe {
  _id?: string;
  id: string;
  name: string;
  description?: string;
  prepMinutes?: number;
  servings: number;
  preference: FoodPreference;
  imageUrl?: string;
  ownerType: 'system' | 'self';
  ingredients: {
    foodId?: string;
    name: string;
    quantityText?: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    micronutrients?: Micronutrients;
  }[];
  instructions: string[];
  tags?: string[];
}

export interface DietMealItem {
  foodId: string;
  food?: FoodItem;
  portionMultiplier: number;
  cachedCalories: number;
  cachedProtein: number;
  cachedCarbs: number;
  cachedFat: number;
  notes?: string;
}

export interface DietMeal {
  mealType: 'breakfast' | 'lunch' | 'snacks' | 'dinner';
  mealName: string;
  time?: string;
  substitutions?: string[];
  items: DietMealItem[];
}

export interface DietDay {
  dayOfWeek: number; // 1 = Monday ... 7 = Sunday
  dayName: string;
  meals: DietMeal[];
}

export interface DietPlan {
  id: string;
  _id?: string;
  trainerId?: string | null;
  clientId?: string | null;
  ownerType?: PlanOwnerType;
  name: string;
  isTemplate: boolean;
  isActive?: boolean;
  startDate?: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  targetCalories?: number;
  targetProteinG?: number;
  waterGoalMl: number;
  meals: DietMeal[];
  days?: DietDay[];
  supplements?: string[];
  notes?: string;
  createdAt: string;
}

export interface MealLog {
  id: string;
  _id?: string;
  clientId: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'snacks' | 'dinner' | 'water' | string;
  status: MealStatus;
  plannedCompleted?: boolean;
  substituteDescription?: string;
  waterMlLogged?: number;
  items?: LoggedFoodItem[];
  totalCalories?: number;
  totalProtein?: number;
  totalCarbs?: number;
  totalFat?: number;
  totalMicronutrients?: Micronutrients;
  photoUrl?: string;
  notes?: string;
  createdAt: string;
}

// ----------------- Activity & Goals -----------------
export interface ActivityLog {
  _id?: string;
  id?: string;
  clientId: string;
  date: string;
  steps: number;
  distanceKm: number;
  caloriesBurned: number;
  activeMinutes: number;
  source: 'manual' | 'import';
}

export interface ReminderSettings {
  workoutEnabled: boolean;
  workoutTime: string;
  mealEnabled: boolean;
  waterEnabled: boolean;
  waterIntervalMin: number;
  weighInEnabled: boolean;
  weighInDay: string;
}

export interface ClientGoal {
  _id?: string;
  id?: string;
  userId: string;
  targetWeightKg?: number;
  dailyCalories?: number;
  dailyProteinG?: number;
  dailyWaterMl: number;
  dailySteps: number;
  dailyActiveMinutes: number;
  weeklyWorkoutDays: number;
  reminders: ReminderSettings;
}

export interface StreakSummary {
  workout: { current: number; longest: number; weeklyCompleted: number; weeklyTarget: number };
  nutrition: { current: number; longest: number };
  water: { current: number; longest: number; todayMl: number; goalMl: number };
  steps: { current: number; longest: number; todaySteps: number; goalSteps: number };
}

// ----------------- Progress -----------------
export interface ProgressEntry {
  id: string;
  clientId: string;
  date: string;
  weightKg: number;
  measurements?: {
    chestCm?: number;
    waistCm?: number;
    hipsCm?: number;
    armsCm?: number;
    thighsCm?: number;
  };
  photoKeys?: string[];
  photoUrls?: string[];
  signedPhotoUrls?: string[];
  createdAt: string;
}

export interface CheckIn {
  id: string;
  clientId: string;
  weekOf: string;
  energyLevel: number;
  sleepQuality: number;
  stressLevel: number;
  hungerLevel: number;
  planAdherenceSelfScore: number;
  notes?: string;
  trainerFeedback?: string;
  createdAt: string;
}

// ----------------- Chat & Messaging -----------------
export interface ChatParticipant {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  role?: UserRole | null;
  phone?: string;
}

export interface ChatLinkPreview {
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  domain: string;
}

export interface ChatPlanAttachment {
  planType: 'workout' | 'diet';
  planId: string;
  title: string;
  summary: string;
  isAssigned?: boolean;
}

export interface Conversation {
  id: string;
  _id?: string;
  trainerId: string;
  clientId: string;
  lastMessageText?: string;
  lastMessageType?: ChatMessageType;
  lastMessageAt?: string;
  unreadCountTrainer: number;
  unreadCountClient: number;
  participant?: ChatParticipant;
  createdAt?: string;
  updatedAt?: string;
}

export interface Message {
  id: string;
  _id?: string;
  conversationId: string;
  senderId: string;
  messageType: ChatMessageType;
  status: ChatMessageStatus;
  text?: string;
  attachmentUrl?: string;
  attachmentType?: 'image' | 'voice' | 'video';
  thumbnailUrl?: string;
  mimeType?: string;
  durationSec?: number;
  fileSizeBytes?: number;
  linkPreview?: ChatLinkPreview;
  planAttachment?: ChatPlanAttachment;
  clientTempId?: string;
  readAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatRealtimeTokenResponse {
  configured: boolean;
  clientId?: string;
  conversationIds?: string[];
  tokenRequest?: Record<string, unknown>;
}

// ----------------- Invites -----------------
export interface Invite {
  id: string;
  trainerId: string;
  token: string;
  name?: string;
  phone?: string;
  email?: string;
  goal?: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

// ----------------- Notifications -----------------
export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: string;
  createdAt: string;
}

// ----------------- API Common -----------------
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
