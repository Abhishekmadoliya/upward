export enum UserRole {
  ADMIN = 'admin',
  TRAINER = 'trainer',
  CLIENT = 'client',
}

export enum ClientStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  NEEDS_ATTENTION = 'needs_attention',
  PAUSED = 'paused',
  ARCHIVED = 'archived',
}

export enum InviteStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  EXPIRED = 'expired',
}

export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  CONVERTED = 'converted',
  ARCHIVED = 'archived',
}

export enum WorkoutLogStatus {
  COMPLETED = 'completed',
  SKIPPED = 'skipped',
  PARTIAL = 'partial',
}

export enum MealStatus {
  EATEN = 'eaten',
  SKIPPED = 'skipped',
  CHANGED = 'changed',
}

export enum FoodPreference {
  VEG = 'veg',
  NON_VEG = 'non_veg',
  EGGETARIAN = 'eggetarian',
  VEGAN = 'vegan',
}

export enum MuscleGroup {
  CHEST = 'chest',
  BACK = 'back',
  LEGS = 'legs',
  SHOULDERS = 'shoulders',
  BICEPS = 'biceps',
  TRICEPS = 'triceps',
  CORE = 'core',
  CARDIO = 'cardio',
  FULL_BODY = 'full_body',
}

export enum PlanOwnerType {
  TRAINER = 'trainer',
  SELF = 'self',
  SYSTEM = 'system',
}

export enum WorkoutCategory {
  STRENGTH = 'strength',
  CARDIO = 'cardio',
  YOGA = 'yoga',
  HIIT = 'hiit',
  MOBILITY = 'mobility',
  PILATES = 'pilates',
  OTHER = 'other',
}

export enum WorkoutLogSource {
  PLAN = 'plan',
  QUICK = 'quick',
  CLASS = 'class',
}

export enum ChatMessageType {
  TEXT = 'text',
  VOICE = 'voice',
  VIDEO = 'video',
  IMAGE = 'image',
  LINK = 'link',
  PLAN = 'plan',
}

export enum ChatMessageStatus {
  ACTIVE = 'active',
  DELETED = 'deleted',
}

export enum NotificationType {
  WORKOUT_REMINDER = 'workout_reminder',
  MEAL_REMINDER = 'meal_reminder',
  WEIGH_IN_REMINDER = 'weigh_in_reminder',
  PLAN_UPDATED = 'plan_updated',
  NEW_MESSAGE = 'new_message',
  INACTIVITY_ALERT = 'inactivity_alert',
  NEW_LEAD = 'new_lead',
}

export const API_ROUTES = {
  AUTH: {
    ME: '/me',
    SET_ROLE: '/me/role',
    WEBHOOK_CLERK: '/webhooks/clerk',
  },
  TRAINERS: {
    BASE: '/trainers',
    PROFILE: '/trainers/profile',
    PUBLIC_PROFILE: '/trainers/public/:slug',
    PUBLIC_BY_HOST: '/trainers/public/by-host',
    SITE_TEMPLATES: '/trainers/site-templates',
    SLUG_AVAILABILITY: '/trainers/slug-availability',
    WEBSITE_PREVIEW: '/trainers/website/preview',
    WEBSITE_DRAFT: '/trainers/website/draft',
    WEBSITE_PUBLISH: '/trainers/website/publish',
    WEBSITE_UNPUBLISH: '/trainers/website/unpublish',
    IMAGE_SIGNATURE: '/trainers/media/image-signature',
    LEADS: '/trainers/leads',
    UPDATE_LEAD: '/trainers/leads/:id',
    SUBMIT_LEAD: '/trainers/public/:slug/leads',
  },
  CLIENTS: {
    BASE: '/clients',
    HEALTH_PROFILE: '/clients/health-profile',
    ATTENTION: '/clients/needs-attention',
  },
  INVITES: {
    BASE: '/invites',
    ACCEPT: '/invites/accept',
  },
  WORKOUTS: {
    EXERCISES: '/exercises',
    PLANS: '/workout-plans',
    ASSIGN: '/workout-plans/:id/assign',
    TODAY: '/me/workout/today',
    LOGS: '/me/workout-logs',
  },
  DIETS: {
    FOODS: '/foods',
    PLANS: '/diet-plans',
    ASSIGN: '/diet-plans/:id/assign',
    TODAY: '/me/diet/today',
    LOGS: '/me/meal-logs',
  },
  PROGRESS: {
    LOG: '/me/progress',
    ENTRIES: '/clients/:id/progress',
    CHECK_IN: '/me/check-in',
  },
  CHAT: {
    CONVERSATIONS: '/chat/conversations',
    MESSAGES: '/chat/conversations/:id/messages',
    MARK_READ: '/chat/conversations/:id/read',
    DELETE_MESSAGE: '/chat/messages/:id',
    REALTIME_TOKEN: '/chat/realtime-token',
    MEDIA_SIGNATURE: '/chat/media/signature',
    LINK_PREVIEW: '/chat/link-preview',
    UNREAD_COUNT: '/chat/unread-count',
  },
} as const;

export const SITE_TEMPLATE_KEYS = [
  'editorial-coach',
  'athletic-obsidian',
  'clinical-forest',
  'minimal-creator',
] as const;

export type SiteTemplateKey = (typeof SITE_TEMPLATE_KEYS)[number];

export const RESERVED_SUBDOMAINS = [
  'www',
  'app',
  'api',
  'admin',
  'site',
  'sites',
  'preview',
  'mail',
  'smtp',
  'imap',
  'pop',
  'ftp',
  'support',
  'help',
  'billing',
  'pay',
  'checkout',
  'docs',
  'blog',
  'status',
  'cdn',
  'static',
  'assets',
  'media',
  'images',
  'staging',
  'stage',
  'dev',
  'test',
  'testing',
  'demo',
  'sandbox',
  'fitpro',
  'dashboard',
  'portal',
  'login',
  'logout',
  'signin',
  'signup',
  'sign-in',
  'sign-up',
  'onboarding',
  'invite',
  'invites',
  'client',
  'clients',
  'trainer',
  'trainers',
  'coach',
  'coaches',
  'webhook',
  'webhooks',
  'root',
  'ns1',
  'ns2',
  'm',
] as const;
