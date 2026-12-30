import { z } from 'zod';
import {
  UserRole,
  FoodPreference,
  WorkoutLogStatus,
  MealStatus,
  MuscleGroup,
  WorkoutCategory,
  WorkoutLogSource,
  LeadStatus,
  RESERVED_SUBDOMAINS,
  SITE_TEMPLATE_KEYS,
  ChatMessageType,
} from '@fitpro/constants';

// Role selection schema (self-onboarding strictly restricts to trainer or client; admin cannot be self-assigned)
export const selectRoleSchema = z.object({
  role: z.enum([UserRole.TRAINER, UserRole.CLIENT], {
    errorMap: () => ({ message: 'Please select a valid role (trainer or client)' }),
  }),
});
export type SelectRoleInput = z.infer<typeof selectRoleSchema>;

const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (val) => !val || val.startsWith('/') || /^https?:\/\/.+/i.test(val),
    'Must be an http(s) URL or relative path starting with /'
  )
  .optional()
  .or(z.literal(''));

export const subdomainSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Subdomain must be at least 3 characters')
  .max(32, 'Subdomain must be 32 characters or fewer')
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
    'Use lowercase letters, numbers, and single hyphens only (cannot start or end with a hyphen)'
  )
  .refine((val) => !val.includes('--'), 'Subdomain cannot contain consecutive hyphens')
  .refine(
    (val) => !(RESERVED_SUBDOMAINS as readonly string[]).includes(val),
    'This subdomain is reserved by FitPro'
  );

// Trainer profile schema (includes slug for brand.fitpro.com)
export const trainerProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  slug: z.string().min(3).max(32).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  brandName: z.string().max(100).optional(),
  logoUrl: safeMediaUrlSchema,
  templateKey: z.enum(SITE_TEMPLATE_KEYS).optional(),
  specialization: z.array(z.string()).min(1, 'Select at least one specialization'),
  experienceYears: z.number().min(0, 'Experience years must be positive'),
  bio: z.string().max(500).optional(),
  coverImageUrl: safeMediaUrlSchema,
  certifications: z.array(z.string()).optional(),
  customDomain: z.string().optional(),
});
export type TrainerProfileInput = z.infer<typeof trainerProfileSchema>;

export const trainerSiteThemeSchema = z.object({
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color (e.g. #0D8075)'),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().or(z.literal('')),
  surfaceMode: z.enum(['light', 'dark']).default('light'),
  buttonStyle: z.enum(['rounded', 'sharp', 'pill']).default('rounded'),
});

export const trainerSiteContentSchema = z.object({
  brandName: z.string().trim().min(2, 'Brand name is required').max(100),
  tagline: z.string().trim().max(160).optional(),
  logoUrl: safeMediaUrlSchema,
  heroHeadline: z.string().trim().max(160).optional(),
  heroSubheadline: z.string().trim().max(400).optional(),
  heroCtaLabel: z.string().trim().max(50).optional(),
  heroImageUrl: safeMediaUrlSchema,
  aboutHeading: z.string().trim().max(120).optional(),
  aboutBody: z.string().trim().max(2000).optional(),
  experienceYears: z.number().min(0).max(80).optional(),
  specialization: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  certifications: z.array(z.string().trim().min(1).max(120)).max(15).optional(),
  stats: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(30),
      })
    )
    .max(6)
    .optional(),
  programs: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        title: z.string().trim().min(1).max(100),
        duration: z.string().trim().max(40).optional(),
        priceLabel: z.string().trim().max(40).optional(),
        description: z.string().trim().max(400).optional(),
        features: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
        featured: z.boolean().optional(),
      })
    )
    .max(8)
    .optional(),
  transformations: z
    .array(
      z.object({
        clientName: z.string().trim().min(1).max(80),
        description: z.string().trim().min(1).max(200),
        beforePhotoUrl: safeMediaUrlSchema,
        afterPhotoUrl: safeMediaUrlSchema,
      })
    )
    .max(12)
    .optional(),
  testimonials: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        name: z.string().trim().min(1).max(80),
        result: z.string().trim().max(80).optional(),
        quote: z.string().trim().min(1).max(600),
      })
    )
    .max(12)
    .optional(),
  faqs: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        question: z.string().trim().min(1).max(200),
        answer: z.string().trim().min(1).max(1000),
      })
    )
    .max(12)
    .optional(),
  socials: z
    .object({
      instagram: safeMediaUrlSchema,
      youtube: safeMediaUrlSchema,
      linkedin: safeMediaUrlSchema,
      website: safeMediaUrlSchema,
    })
    .optional(),
  contactPhone: z.string().trim().max(30).optional(),
  contactEmail: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  showWhatsApp: z.boolean().optional(),
  footerNote: z.string().trim().max(200).optional(),
  seo: z
    .object({
      title: z.string().trim().max(120).optional(),
      description: z.string().trim().max(260).optional(),
      ogImageUrl: safeMediaUrlSchema,
    })
    .optional(),
});

export const saveWebsiteDraftSchema = z.object({
  slug: subdomainSlugSchema.optional(),
  templateKey: z.enum(SITE_TEMPLATE_KEYS),
  theme: trainerSiteThemeSchema,
  content: trainerSiteContentSchema,
});
export type SaveWebsiteDraftInput = z.infer<typeof saveWebsiteDraftSchema>;

export const publishWebsiteSchema = z.object({
  slug: subdomainSlugSchema.optional(),
});

export const trainerImageSignatureSchema = z.object({
  purpose: z.enum(['logo', 'cover', 'transformation', 'og']).default('logo'),
});

export const updateLeadStatusSchema = z.object({
  status: z.nativeEnum(LeadStatus),
});

// Lead inquiry schema (from brand.fitpro.com)
export const createLeadSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  goal: z.string().min(3, 'Please select your fitness goal'),
  note: z.string().max(500).optional(),
  website: z.string().max(200).optional(), // honeypot
});
export type CreateLeadInput = z.infer<typeof createLeadSchema>;

// Client health intake schema
export const clientIntakeSchema = z.object({
  age: z.number().int().min(10).max(110).optional(),
  goal: z.string().min(3, 'Goal is required'),
  targetWeightKg: z.number().positive().optional(),
  heightCm: z.number().positive('Height is required'),
  currentWeightKg: z.number().positive('Current weight is required'),
  conditions: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
  foodPreference: z.nativeEnum(FoodPreference),
  lifestyle: z.string().optional(),
});
export type ClientIntakeInput = z.infer<typeof clientIntakeSchema>;

// Workout media item schema (Cloudinary direct upload or YouTube Unlisted URL)
export const workoutMediaSchema = z.object({
  id: z.string().min(1),
  provider: z.enum(['cloudinary', 'youtube']),
  url: z.string().url('Must be a valid video URL'),
  embedUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
  publicId: z.string().optional(),
  title: z.string().max(120).optional(),
  durationSec: z.number().nonnegative().optional(),
  status: z.enum(['uploading', 'processing', 'ready', 'failed']).default('ready'),
  ownerId: z.string().optional(),
  rightsConfirmed: z.boolean().optional(),
});
export type WorkoutMediaInput = z.infer<typeof workoutMediaSchema>;

// Workout set schema
export const workoutSetSchema = z.object({
  setNumber: z.number().int().positive(),
  targetReps: z.number().int().positive(),
  targetLabel: z.string().max(40).optional(), // e.g. "8-12", "AMRAP", "45s", "500m"
  targetWeightKg: z.number().nonnegative().optional(),
  actualReps: z.number().int().nonnegative().optional(),
  actualWeightKg: z.number().nonnegative().optional(),
  isCompleted: z.boolean().optional(),
});

// Workout plan creation schema
export const workoutPlanSchema = z.object({
  name: z.string().min(2, 'Plan name is required'),
  description: z.string().optional(),
  goal: z.string().optional(),
  category: z.nativeEnum(WorkoutCategory).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  durationWeeks: z.number().int().positive().optional(),
  clientId: z.string().optional().nullable(),
  isTemplate: z.boolean().default(false),
  videos: z.array(workoutMediaSchema).optional(),
  days: z.array(
    z.object({
      dayOfWeek: z.number().int().min(1).max(7),
      dayName: z.string().min(1),
      isRestDay: z.boolean().optional(),
      exercises: z.array(
        z.object({
          exerciseId: z.string().min(1),
          exerciseType: z.enum(['reps', 'time', 'distance']).default('reps'),
          supersetGroup: z.string().max(10).nullable().optional(),
          sets: z.array(workoutSetSchema).min(1),
          restSeconds: z.number().int().nonnegative().default(60),
          notes: z.string().optional(),
          videos: z.array(workoutMediaSchema).optional(),
        })
      ),
    })
  ).min(1, 'Must include at least one workout day'),
});
export type WorkoutPlanInput = z.infer<typeof workoutPlanSchema>;

// Workout logging schema
export const workoutLogSchema = z.object({
  planId: z.string().min(1).nullable().optional(),
  title: z.string().trim().max(120).optional(),
  category: z.nativeEnum(WorkoutCategory).optional(),
  source: z.nativeEnum(WorkoutLogSource).optional(),
  caloriesBurned: z.number().nonnegative().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  status: z.nativeEnum(WorkoutLogStatus),
  exercises: z.array(
    z.object({
      exerciseId: z.string(),
      exerciseName: z.string().optional(),
      sets: z.array(workoutSetSchema),
    })
  ).default([]),
  durationMinutes: z.number().positive().optional(),
  notes: z.string().optional(),
  skipReason: z.string().optional(),
});
export type WorkoutLogInput = z.infer<typeof workoutLogSchema>;

const dietMealSchema = z.object({
  mealType: z.enum(['breakfast', 'lunch', 'snacks', 'dinner']),
  mealName: z.string().min(1),
  time: z.string().optional(),
  substitutions: z.array(z.string().trim().min(1)).optional(),
  items: z.array(
    z.object({
      foodId: z.string(),
      portionMultiplier: z.number().positive().default(1),
      cachedCalories: z.number().nonnegative(),
      cachedProtein: z.number().nonnegative(),
      cachedCarbs: z.number().nonnegative(),
      cachedFat: z.number().nonnegative(),
      notes: z.string().optional(),
    })
  ).min(1),
});

const dietDaySchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7),
  dayName: z.string().min(1),
  meals: z.array(dietMealSchema).min(1),
});

// Diet plan creation schema
export const dietPlanSchema = z
  .object({
    name: z.string().min(2, 'Plan name is required'),
    clientId: z.string().optional().nullable(),
    isTemplate: z.boolean().default(false),
    targetCalories: z.number().nonnegative().optional(),
    targetProteinG: z.number().nonnegative().optional(),
    waterGoalMl: z.number().positive().default(2500),
    meals: z.array(dietMealSchema).default([]),
    days: z.array(dietDaySchema).optional(),
    supplements: z.array(z.string()).optional(),
    notes: z.string().optional(),
  })
  .refine(
    (d) =>
      (Array.isArray(d.meals) && d.meals.length > 0) ||
      (Array.isArray(d.days) && d.days.length > 0),
    { message: 'Include at least one meal or one scheduled day.' }
  );
export type DietPlanInput = z.infer<typeof dietPlanSchema>;

export const micronutrientsSchema = z.object({
  fiberG: z.number().nonnegative().optional(),
  sugarG: z.number().nonnegative().optional(),
  sodiumMg: z.number().nonnegative().optional(),
  calciumMg: z.number().nonnegative().optional(),
  ironMg: z.number().nonnegative().optional(),
  potassiumMg: z.number().nonnegative().optional(),
  vitaminCMg: z.number().nonnegative().optional(),
  vitaminDMcg: z.number().nonnegative().optional(),
});

// Meal logging schema
export const mealLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  mealType: z.enum(['breakfast', 'lunch', 'snacks', 'dinner', 'water']),
  status: z.nativeEnum(MealStatus),
  substituteDescription: z.string().optional(),
  waterMlLogged: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});
export type MealLogInput = z.infer<typeof mealLogSchema>;

export const logFoodItemSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  mealType: z.enum(['breakfast', 'lunch', 'snacks', 'dinner']),
  foodId: z.string().optional(),
  name: z.string().trim().min(1).max(150),
  servingSize: z.string().trim().max(80).optional(),
  portionMultiplier: z.number().positive().default(1),
  calories: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  micronutrients: micronutrientsSchema.optional(),
});

export const createRecipeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  prepMinutes: z.number().int().positive().max(600).optional(),
  servings: z.number().int().positive().max(50).default(1),
  preference: z.nativeEnum(FoodPreference).default(FoodPreference.VEG),
  ingredients: z
    .array(
      z.object({
        foodId: z.string().optional(),
        name: z.string().trim().min(1).max(120),
        quantityText: z.string().trim().max(60).optional(),
        calories: z.number().nonnegative(),
        protein: z.number().nonnegative(),
        carbs: z.number().nonnegative(),
        fat: z.number().nonnegative(),
        micronutrients: micronutrientsSchema.optional(),
      })
    )
    .min(1),
  instructions: z.array(z.string().trim().min(1)).default([]),
  tags: z.array(z.string().trim()).optional(),
});

export const activityLogSchema = z.object({
  steps: z.number().int().nonnegative().default(0),
  distanceKm: z.number().nonnegative().default(0),
  caloriesBurned: z.number().nonnegative().default(0),
  activeMinutes: z.number().int().nonnegative().default(0),
  source: z.enum(['manual', 'import']).default('manual'),
});

export const clientGoalSchema = z.object({
  targetWeightKg: z.number().positive().optional(),
  dailyCalories: z.number().positive().optional(),
  dailyProteinG: z.number().positive().optional(),
  dailyWaterMl: z.number().positive().default(2500),
  dailySteps: z.number().int().positive().default(8000),
  dailyActiveMinutes: z.number().int().positive().default(30),
  weeklyWorkoutDays: z.number().int().min(1).max(7).default(4),
  reminders: z
    .object({
      workoutEnabled: z.boolean().default(true),
      workoutTime: z.string().regex(/^\d{2}:\d{2}$/).default('07:00'),
      mealEnabled: z.boolean().default(true),
      waterEnabled: z.boolean().default(false),
      waterIntervalMin: z.number().int().min(30).max(240).default(90),
      weighInEnabled: z.boolean().default(true),
      weighInDay: z
        .enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
        .default('sunday'),
    })
    .optional(),
});

// Progress logging schema
export const progressEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  weightKg: z.number().positive('Weight must be positive'),
  measurements: z.object({
    chestCm: z.number().positive().optional(),
    waistCm: z.number().positive().optional(),
    hipsCm: z.number().positive().optional(),
    armsCm: z.number().positive().optional(),
    thighsCm: z.number().positive().optional(),
  }).optional(),
  photoKeys: z.array(z.string()).optional(),
  photoUrls: z.array(z.string().url()).optional(),
});
export type ProgressEntryInput = z.infer<typeof progressEntrySchema>;

// Weekly check-in schema
export const checkInSchema = z.object({
  weekOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  energyLevel: z.number().int().min(1).max(5),
  sleepQuality: z.number().int().min(1).max(5),
  stressLevel: z.number().int().min(1).max(5),
  hungerLevel: z.number().int().min(1).max(5),
  planAdherenceSelfScore: z.number().int().min(1).max(5),
  notes: z.string().optional(),
});
export type CheckInInput = z.infer<typeof checkInSchema>;

// Exercise creation schema
export const createExerciseSchema = z.object({
  name: z.string().min(2, 'Exercise name is required').max(100),
  muscleGroup: z.nativeEnum(MuscleGroup),
  equipment: z.string().min(2, 'Equipment is required').max(60),
  videoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  media: workoutMediaSchema.optional(),
  instructions: z.string().max(1000).optional(),
});
export type CreateExerciseInput = z.infer<typeof createExerciseSchema>;

// Food creation schema (custom or IFCT)
export const createFoodSchema = z.object({
  name: z.string().min(2, 'Food name is required').max(120),
  servingSize: z.string().min(1, 'Serving size is required').max(60),
  servingWeightGrams: z.number().positive('Serving weight must be positive'),
  calories: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  preference: z.nativeEnum(FoodPreference).default(FoodPreference.VEG),
  imageUrl: z.string().trim().max(500).optional(),
  barcode: z.string().trim().max(40).optional(),
  micronutrients: micronutrientsSchema.optional(),
  tags: z.array(z.string()).optional(),
});
export type CreateFoodInput = z.infer<typeof createFoodSchema>;

// Assign plan template to a client
export const assignPlanSchema = z.object({
  clientId: z.string().min(1, 'Client ID is required'),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD')
    .optional(),
});
export type AssignPlanInput = z.infer<typeof assignPlanSchema>;

// Partial plan update schemas
export const updateWorkoutPlanSchema = workoutPlanSchema.partial();
export const updateDietPlanSchema = z.object({
  name: z.string().min(2).optional(),
  clientId: z.string().optional().nullable(),
  isTemplate: z.boolean().optional(),
  targetCalories: z.number().nonnegative().optional(),
  targetProteinG: z.number().nonnegative().optional(),
  waterGoalMl: z.number().positive().optional(),
  meals: z.array(dietMealSchema).optional(),
  days: z.array(dietDaySchema).optional(),
  supplements: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

// Trainer feedback on a client's weekly check-in
export const checkInFeedbackSchema = z.object({
  trainerFeedback: z.string().trim().min(1, 'Feedback cannot be empty').max(1000),
});
export type CheckInFeedbackInput = z.infer<typeof checkInFeedbackSchema>;

// Single invite schema
export const createInviteSchema = z.object({
  name: z.string().trim().max(80).optional(),
  phone: z.string().trim().min(6, 'Phone is too short').max(25).optional(),
  email: z.string().trim().toLowerCase().email('Invalid email address').optional(),
  goal: z.string().trim().max(120).optional(),
});

// Bulk invite schema (CSV / batch)
export const bulkInviteSchema = z.object({
  items: z
    .array(
      z
        .object({
          name: z.string().trim().max(80).optional(),
          phone: z.string().trim().min(6, 'Phone is too short').max(25).optional(),
          email: z.string().trim().toLowerCase().email('Invalid email address').optional(),
          goal: z.string().trim().max(120).optional(),
        })
        .refine((row) => Boolean(row.phone || row.email), {
          message: 'Either phone or email is required for each invite',
        })
    )
    .min(1, 'At least one invite row is required')
    .max(100, 'Maximum 100 invites per batch'),
});

// Managed client (no login) creation schema
export const createManagedClientSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  phone: z.string().trim().min(6, 'Phone is required').max(25),
  goal: z.string().trim().min(2, 'Goal is required').max(120),
  age: z.number().int().min(10).max(110).optional(),
  heightCm: z.number().positive().default(170),
  currentWeightKg: z.number().positive().optional(),
  foodPreference: z.nativeEnum(FoodPreference).default(FoodPreference.VEG),
  tags: z.array(z.string().trim()).optional(),
});

// Transfer client to another trainer
export const transferClientSchema = z.object({
  targetTrainerIdentifier: z.string().trim().min(3, 'Trainer email or phone is required'),
});

// ----------------- Chat & Messaging -----------------
export const createConversationSchema = z.object({
  otherUserId: z.string().trim().min(1, 'Recipient user ID is required'),
});

export const chatLinkPreviewSchema = z.object({
  url: z
    .string()
    .trim()
    .min(4)
    .max(1000)
    .refine((val) => /^https?:\/\/.+/i.test(val), 'Only http:// and https:// URLs are allowed'),
});

export const chatMediaSignatureSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required'),
  kind: z.enum(['image', 'video', 'voice']),
});

export const sendMessageSchema = z
  .object({
    messageType: z.nativeEnum(ChatMessageType).default(ChatMessageType.TEXT),
    text: z.string().trim().max(4000).optional(),
    attachmentUrl: safeMediaUrlSchema,
    thumbnailUrl: safeMediaUrlSchema,
    mimeType: z.string().trim().max(120).optional(),
    durationSec: z.number().nonnegative().max(3600).optional(),
    fileSizeBytes: z.number().nonnegative().max(120 * 1024 * 1024).optional(),
    clientTempId: z.string().trim().max(100).optional(),
    linkPreview: z
      .object({
        url: z.string().trim().refine((val) => /^https?:\/\/.+/i.test(val), 'Invalid URL'),
        title: z.string().trim().max(240).optional(),
        description: z.string().trim().max(500).optional(),
        imageUrl: safeMediaUrlSchema,
        domain: z.string().trim().max(120),
      })
      .optional(),
    planAttachment: z
      .object({
        planType: z.enum(['workout', 'diet']),
        planId: z.string().trim().min(1),
        assignToClient: z.boolean().optional(),
      })
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (val.messageType === ChatMessageType.TEXT && !val.text?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Message text cannot be empty',
        path: ['text'],
      });
    }
    if (
      (val.messageType === ChatMessageType.IMAGE ||
        val.messageType === ChatMessageType.VIDEO ||
        val.messageType === ChatMessageType.VOICE) &&
      !val.attachmentUrl
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'attachmentUrl is required for media messages',
        path: ['attachmentUrl'],
      });
    }
    if (val.messageType === ChatMessageType.PLAN && !val.planAttachment?.planId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'planAttachment is required for plan messages',
        path: ['planAttachment'],
      });
    }
    if (val.messageType === ChatMessageType.LINK && !val.linkPreview?.url && !val.text?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A URL or link preview is required',
        path: ['linkPreview'],
      });
    }
  });
