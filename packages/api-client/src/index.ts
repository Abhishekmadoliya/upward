import {
  ApiResponse,
  User,
  TrainerProfile,
  ClientProfile,
  WorkoutPlan,
  WorkoutLog,
  OverloadSuggestion,
  DietPlan,
  MealLog,
  ProgressEntry,
  CheckIn,
  Exercise,
  FoodItem,
  Invite,
  Lead,
  Conversation,
  Message,
  GuidedClass,
  PersonalRecord,
  Recipe,
  ActivityLog,
  ClientGoal,
  StreakSummary,
  Micronutrients,
  SiteTemplateMeta,
  SlugAvailabilityResult,
  TrainerWebsiteSnapshot,
  PublicTrainerSitePayload,
  ChatLinkPreview,
  ChatRealtimeTokenResponse,
} from '@fitpro/shared-types';
import { API_ROUTES } from '@fitpro/constants';

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => Promise<string | null>;
}

export class FitProApiClient {
  private baseUrl: string;
  private getToken: () => Promise<string | null>;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.getToken = config.getToken;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const token = await this.getToken();
    const headers = new Headers(options.headers);
    if (!headers.has('Content-Type') && options.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  get = <T>(endpoint: string) => this.request<T>(endpoint, { method: 'GET' });
  post = <T>(endpoint: string, body?: unknown) =>
    this.request<T>(endpoint, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  put = <T>(endpoint: string, body?: unknown) =>
    this.request<T>(endpoint, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  patch = <T>(endpoint: string, body?: unknown) =>
    this.request<T>(endpoint, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  delete = <T>(endpoint: string) => this.request<T>(endpoint, { method: 'DELETE' });

  // Auth / Me
  getMe = () => this.get<User>(API_ROUTES.AUTH.ME);
  setRole = (role: string) => this.post<User>(API_ROUTES.AUTH.SET_ROLE, { role });
  exportMyData = () => this.get<Record<string, unknown>>('/me/export');
  requestAccountDeletion = (reason?: string) =>
    this.post<{ requested: boolean; requestedAt: string }>('/me/deletion-request', { reason });

  // Trainers & Leads
  getTrainerDashboard = () =>
    this.get<{
      stats: {
        activeClients: number;
        adherence7d: number;
        checkInsDue: number;
        unreadMessages: number;
      };
      needsAttention: {
        clientId: string;
        userId: string;
        name: string;
        reason: string;
        chip: string;
      }[];
      weeklyAdherence: { day: string; date: string; adherence: number }[];
    }>('/trainers/dashboard');
  getTrainerProfile = () => this.get<TrainerProfile>(API_ROUTES.TRAINERS.PROFILE);
  updateTrainerProfile = (data: Record<string, unknown>) =>
    this.put<TrainerProfile>(API_ROUTES.TRAINERS.PROFILE, data);
  getSiteTemplates = () => this.get<SiteTemplateMeta[]>(API_ROUTES.TRAINERS.SITE_TEMPLATES);
  checkSlugAvailability = (slug: string) =>
    this.get<SlugAvailabilityResult>(
      `${API_ROUTES.TRAINERS.SLUG_AVAILABILITY}?slug=${encodeURIComponent(slug)}`
    );
  getTrainerImageSignature = (purpose: 'logo' | 'cover' | 'transformation' | 'og') =>
    this.post<{
      signature: string;
      timestamp: number;
      cloudName: string;
      apiKey: string;
      folder: string;
      uploadUrl: string;
      maxFileSizeBytes: number;
    }>(API_ROUTES.TRAINERS.IMAGE_SIGNATURE, { purpose });
  getWebsitePreview = () =>
    this.get<{
      slug: string;
      isPublished: boolean;
      publishedAt?: string;
      liveUrl: string;
      draftSite: TrainerWebsiteSnapshot;
      publishedSite?: TrainerWebsiteSnapshot | null;
      coach: { name: string; phone?: string; avatarUrl?: string };
    }>(API_ROUTES.TRAINERS.WEBSITE_PREVIEW);
  saveWebsiteDraft = (data: {
    slug?: string;
    templateKey: string;
    theme: TrainerWebsiteSnapshot['theme'];
    content: TrainerWebsiteSnapshot['content'];
  }) =>
    this.put<{
      slug: string;
      isPublished: boolean;
      liveUrl: string;
      draftSite: TrainerWebsiteSnapshot;
    }>(API_ROUTES.TRAINERS.WEBSITE_DRAFT, data);
  publishWebsite = (slug?: string) =>
    this.post<{
      slug: string;
      isPublished: boolean;
      publishedAt: string;
      liveUrl: string;
      publishedSite: TrainerWebsiteSnapshot;
    }>(API_ROUTES.TRAINERS.WEBSITE_PUBLISH, slug ? { slug } : {});
  unpublishWebsite = () =>
    this.post<{ slug: string; isPublished: boolean }>(API_ROUTES.TRAINERS.WEBSITE_UNPUBLISH, {});
  getTrainerLeads = () => this.get<Lead[]>(API_ROUTES.TRAINERS.LEADS);
  updateLeadStatus = (id: string, status: string) =>
    this.patch<Lead>(API_ROUTES.TRAINERS.UPDATE_LEAD.replace(':id', id), { status });
  getPublicTrainer = (slug: string) =>
    this.get<PublicTrainerSitePayload>(API_ROUTES.TRAINERS.PUBLIC_PROFILE.replace(':slug', slug));
  getPublicSiteByHost = (host: string) =>
    this.get<PublicTrainerSitePayload>(
      `${API_ROUTES.TRAINERS.PUBLIC_BY_HOST}?host=${encodeURIComponent(host)}`
    );
  submitLead = (slug: string, data: Record<string, unknown>) =>
    this.post<Lead>(API_ROUTES.TRAINERS.SUBMIT_LEAD.replace(':slug', slug), data);

  // Clients (Trainer-scoped + Client intake)
  getClients = (params?: { status?: string; tag?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.tag) qs.set('tag', params.tag);
    if (params?.q) qs.set('q', params.q);
    const query = qs.toString();
    return this.get<ClientProfile[]>(`/trainers/clients${query ? `?${query}` : ''}`);
  };
  createManagedClient = (data: Record<string, unknown>) =>
    this.post<ClientProfile>('/trainers/clients/managed', data);
  transferClient = (id: string, targetTrainerIdentifier: string) =>
    this.post<ClientProfile>(`/trainers/clients/${id}/transfer`, { targetTrainerIdentifier });
  getClient = (id: string) => this.get<ClientProfile>(`/trainers/clients/${id}`);
  getClientActivity = (id: string, date?: string) =>
    this.get<{
      date: string;
      todaySummary: {
        workoutsThisWeek: number;
        mealsLoggedCount: number;
        totalMealsInPlan: number;
        caloriesConsumed: number;
        targetCalories: number;
        proteinConsumed: number;
        carbsConsumed: number;
        fatConsumed: number;
        waterMlLogged: number;
        waterGoalMl: number;
      };
      todayWorkoutLog: any | null;
      todayMealLogs: any[];
      workoutLogs: any[];
      mealLogs: any[];
      clientPersonalWorkout?: any | null;
    }>(`/trainers/clients/${id}/activity${date ? `?date=${encodeURIComponent(date)}` : ''}`);
  updateClient = (id: string, data: Record<string, unknown>) =>
    this.patch<ClientProfile>(`/trainers/clients/${id}`, data);
  getMyHealthProfile = () => this.get<ClientProfile | null>(API_ROUTES.CLIENTS.HEALTH_PROFILE);
  submitClientIntake = (data: Record<string, unknown>) =>
    this.post<ClientProfile>(API_ROUTES.CLIENTS.HEALTH_PROFILE, data);

  // Invites
  getInvites = (status?: string) =>
    this.get<Invite[]>(
      status ? `${API_ROUTES.INVITES.BASE}?status=${encodeURIComponent(status)}` : API_ROUTES.INVITES.BASE
    );
  getInviteByToken = (token: string) =>
    this.get<{
      token: string;
      name?: string;
      email?: string;
      goal?: string;
      expiresAt: string;
    }>(`${API_ROUTES.INVITES.BASE}/token/${encodeURIComponent(token)}`);
  createInvite = (
    payload?: string | { name?: string; phone?: string; email?: string; goal?: string }
  ) => {
    const body = typeof payload === 'string' ? { phone: payload } : payload || {};
    return this.post<Invite>(API_ROUTES.INVITES.BASE, body);
  };
  createBulkInvites = (
    items: { name?: string; phone?: string; email?: string; goal?: string }[]
  ) => this.post<Invite[]>(`${API_ROUTES.INVITES.BASE}/bulk`, { items });
  revokeInvite = (id: string) =>
    this.delete<unknown>(`${API_ROUTES.INVITES.BASE}/${id}`);
  acceptInvite = (token: string) =>
    this.post<{ success: boolean }>(API_ROUTES.INVITES.ACCEPT, { token });

  // Workouts
  getExercises = (params?: { q?: string; muscleGroup?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.muscleGroup) qs.set('muscleGroup', params.muscleGroup);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return this.get<Exercise[]>(`/workouts/exercises${query ? `?${query}` : ''}`);
  };
  createExercise = (data: Record<string, unknown>) =>
    this.post<Exercise>('/workouts/exercises', data);
  getCloudinaryUploadSignature = () =>
    this.post<{
      signature: string;
      timestamp: number;
      cloudName: string;
      apiKey: string;
      folder: string;
      uploadUrl: string;
      maxFileSizeBytes: number;
      maxDurationSeconds: number;
    }>('/workouts/media/cloudinary-signature', {});
  getWorkoutPlans = (params?: { isTemplate?: boolean; clientId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.isTemplate !== undefined) qs.set('isTemplate', String(params.isTemplate));
    if (params?.clientId) qs.set('clientId', params.clientId);
    const query = qs.toString();
    return this.get<WorkoutPlan[]>(`/workouts/plans${query ? `?${query}` : ''}`);
  };
  getWorkoutPlan = (id: string) => this.get<WorkoutPlan>(`/workouts/plans/${id}`);
  assignWorkoutPlan = (planId: string, clientId: string, startDate?: string) =>
    this.post<WorkoutPlan>(`/workouts/plans/${planId}/assign`, {
      clientId,
      ...(startDate ? { startDate } : {}),
    });
  duplicateWorkoutPlan = (planId: string) =>
    this.post<WorkoutPlan>(`/workouts/plans/${planId}/duplicate`, {});
  deleteWorkoutPlan = (planId: string) => this.delete<unknown>(`/workouts/plans/${planId}`);
  getTodayWorkout = (date?: string, source?: 'trainer' | 'self') => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (source) qs.set('source', source);
    const query = qs.toString();
    return this.get<{
      plan: WorkoutPlan | null;
      coachPlan?: WorkoutPlan | null;
      personalPlan?: WorkoutPlan | null;
      activeSource?: 'trainer' | 'self' | null;
      todayLog: WorkoutLog | null;
      todayLogs?: WorkoutLog[];
      date: string;
      overloadSuggestions?: Record<string, OverloadSuggestion>;
    }>(`/workouts/today${query ? `?${query}` : ''}`);
  };
  createMyExercise = (data: Record<string, unknown>) =>
    this.post<Exercise>('/workouts/me/exercises', data);
  getMyWorkoutPlans = () => this.get<WorkoutPlan[]>('/workouts/me/plans');
  getMyWorkoutPlan = (id: string) => this.get<WorkoutPlan>(`/workouts/me/plans/${id}`);
  createMyWorkoutPlan = (plan: Record<string, unknown>) =>
    this.post<WorkoutPlan>('/workouts/me/plans', plan);
  updateMyWorkoutPlan = (id: string, plan: Record<string, unknown>) =>
    this.put<WorkoutPlan>(`/workouts/me/plans/${id}`, plan);
  deleteMyWorkoutPlan = (id: string) => this.delete<unknown>(`/workouts/me/plans/${id}`);
  activateMyWorkoutPlan = (id: string) =>
    this.patch<WorkoutPlan>(`/workouts/me/plans/${id}/activate`, {});
  getWorkoutPrograms = (params?: { category?: string; level?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.level) qs.set('level', params.level);
    if (params?.q) qs.set('q', params.q);
    const query = qs.toString();
    return this.get<WorkoutPlan[]>(`/workouts/programs${query ? `?${query}` : ''}`);
  };
  cloneWorkoutProgram = (programId: string) =>
    this.post<WorkoutPlan>(`/workouts/programs/${programId}/clone`, {});
  getGuidedClasses = (params?: { category?: string; level?: string; isLive?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.level) qs.set('level', params.level);
    if (params?.isLive !== undefined) qs.set('isLive', String(params.isLive));
    const query = qs.toString();
    return this.get<GuidedClass[]>(`/workouts/classes${query ? `?${query}` : ''}`);
  };
  getMyWorkoutLogs = (limit?: number) =>
    this.get<WorkoutLog[]>(`/workouts/me/logs${limit ? `?limit=${limit}` : ''}`);
  createWorkoutPlan = (plan: Record<string, unknown>) =>
    this.post<WorkoutPlan>('/workouts/plans', plan);
  updateWorkoutPlan = (id: string, plan: Record<string, unknown>) =>
    this.put<WorkoutPlan>(`/workouts/plans/${id}`, plan);
  logWorkout = (logData: Record<string, unknown>) =>
    this.post<WorkoutLog>('/workouts/logs', logData);

  // Diets
  getFoods = (params?: { q?: string; preference?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.preference) qs.set('preference', params.preference);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return this.get<FoodItem[]>(`/diets/foods${query ? `?${query}` : ''}`);
  };
  createFood = (data: Record<string, unknown>) =>
    this.post<FoodItem>('/diets/foods', data);
  getDietPlans = (params?: { isTemplate?: boolean; clientId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.isTemplate !== undefined) qs.set('isTemplate', String(params.isTemplate));
    if (params?.clientId) qs.set('clientId', params.clientId);
    const query = qs.toString();
    return this.get<DietPlan[]>(`/diets/plans${query ? `?${query}` : ''}`);
  };
  getDietPlan = (id: string) => this.get<DietPlan>(`/diets/plans/${id}`);
  assignDietPlan = (planId: string, clientId: string, startDate?: string) =>
    this.post<DietPlan>(`/diets/plans/${planId}/assign`, {
      clientId,
      ...(startDate ? { startDate } : {}),
    }) as Promise<ApiResponse<DietPlan> & { warnings?: string[] }>;
  duplicateDietPlan = (planId: string) =>
    this.post<DietPlan>(`/diets/plans/${planId}/duplicate`, {});
  checkDietCompatibility = (planId: string, clientId: string) =>
    this.get<{ warnings: string[] }>(
      `/diets/plans/${planId}/compatibility?clientId=${encodeURIComponent(clientId)}`
    );
  deleteDietPlan = (planId: string) => this.delete<unknown>(`/diets/plans/${planId}`);
  getTodayDiet = (date?: string, source?: 'trainer' | 'self') => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (source) qs.set('source', source);
    const query = qs.toString();
    return this.get<{
      plan: DietPlan | null;
      activeDayOfWeek?: number;
      activeDayName?: string;
      coachPlan?: DietPlan | null;
      personalPlan?: DietPlan | null;
      activeSource?: 'trainer' | 'self' | null;
      todayLogs: MealLog[];
      totalWaterMl: number;
      dailyTotals?: {
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        micronutrients: Micronutrients;
      };
      date: string;
    }>(`/diets/today${query ? `?${query}` : ''}`);
  };
  createMyFood = (data: Record<string, unknown>) =>
    this.post<FoodItem>('/diets/me/foods', data);
  lookupFoodByBarcode = (barcode: string) =>
    this.get<FoodItem>(`/diets/foods/barcode/${encodeURIComponent(barcode)}`);
  getMyDietPlans = () => this.get<DietPlan[]>('/diets/me/plans');
  getMyDietPlan = (id: string) => this.get<DietPlan>(`/diets/me/plans/${id}`);
  createMyDietPlan = (plan: Record<string, unknown>) =>
    this.post<DietPlan>('/diets/me/plans', plan);
  updateMyDietPlan = (id: string, plan: Record<string, unknown>) =>
    this.put<DietPlan>(`/diets/me/plans/${id}`, plan);
  deleteMyDietPlan = (id: string) => this.delete<unknown>(`/diets/me/plans/${id}`);
  activateMyDietPlan = (id: string) =>
    this.patch<DietPlan>(`/diets/me/plans/${id}/activate`, {});
  getDietPrograms = () => this.get<DietPlan[]>('/diets/programs');
  cloneDietProgram = (programId: string) =>
    this.post<DietPlan>(`/diets/programs/${programId}/clone`, {});
  logFoodItem = (data: Record<string, unknown>) =>
    this.post<MealLog>('/diets/logs/items', data);
  updateLoggedFoodItem = (mealLogId: string, itemId: string, portionMultiplier: number) =>
    this.patch<MealLog>(`/diets/logs/${mealLogId}/items/${itemId}`, { portionMultiplier });
  removeLoggedFoodItem = (mealLogId: string, itemId: string) =>
    this.delete<MealLog>(`/diets/logs/${mealLogId}/items/${itemId}`);
  setDailyWater = (date: string, deltaMl?: number, waterMl?: number) =>
    this.post<{ date: string; totalWaterMl: number }>('/diets/water', {
      date,
      ...(deltaMl !== undefined ? { deltaMl } : {}),
      ...(waterMl !== undefined ? { waterMl } : {}),
    });
  getRecipes = (params?: { q?: string; preference?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.preference) qs.set('preference', params.preference);
    const query = qs.toString();
    return this.get<Recipe[]>(`/diets/recipes${query ? `?${query}` : ''}`);
  };
  createMyRecipe = (data: Record<string, unknown>) =>
    this.post<Recipe>('/diets/me/recipes', data);
  deleteMyRecipe = (id: string) => this.delete<unknown>(`/diets/me/recipes/${id}`);
  createDietPlan = (plan: Record<string, unknown>) =>
    this.post<DietPlan>('/diets/plans', plan);
  updateDietPlan = (id: string, plan: Record<string, unknown>) =>
    this.put<DietPlan>(`/diets/plans/${id}`, plan);
  logMeal = (logData: Record<string, unknown>) =>
    this.post<MealLog>('/diets/logs', logData);
  clearMealStatus = (date: string, mealType: string) =>
    this.delete<{ cleared: boolean }>(`/diets/logs/${encodeURIComponent(date)}/${encodeURIComponent(mealType)}`);

  // Progress
  getMyProgress = () =>
    this.get<{ entries: ProgressEntry[]; checkIns: CheckIn[] }>('/progress/me');
  logProgress = (progressData: Record<string, unknown>) =>
    this.post<ProgressEntry>('/progress', progressData);
  getClientProgress = (clientId: string) =>
    this.get<{ entries: ProgressEntry[]; checkIns: CheckIn[] }>(`/progress/client/${clientId}`);
  submitCheckIn = (data: Record<string, unknown>) =>
    this.post<CheckIn>('/progress/check-in', data);
  submitCheckInFeedback = (checkInId: string, trainerFeedback: string) =>
    this.patch<CheckIn>(`/progress/check-ins/${checkInId}/feedback`, { trainerFeedback });
  getActivityLogs = (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const query = qs.toString();
    return this.get<ActivityLog[]>(`/progress/activity${query ? `?${query}` : ''}`);
  };
  upsertActivityLog = (date: string, data: Record<string, unknown>) =>
    this.put<ActivityLog>(`/progress/activity/${date}`, data);
  getPersonalRecords = () => this.get<PersonalRecord[]>('/progress/prs');
  getProgressPhotoSignature = () =>
    this.post<{
      signature: string;
      timestamp: number;
      cloudName: string;
      apiKey: string;
      folder: string;
      uploadUrl: string;
      maxFileSizeBytes: number;
    }>('/progress/photos/cloudinary-signature', {});

  // Goals & Streaks
  getMyGoals = () => this.get<ClientGoal>('/goals/me');
  updateMyGoals = (data: Record<string, unknown>) =>
    this.put<ClientGoal>('/goals/me', data);
  getMyStreaks = () => this.get<StreakSummary>('/goals/streaks');

  // Chat & Realtime Messaging
  getConversations = () => this.get<Conversation[]>('/chat/conversations');
  ensureConversation = (otherUserId: string) =>
    this.post<Conversation>('/chat/conversations', { otherUserId });
  getMessages = (conversationId: string, opts?: { before?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (opts?.before) qs.set('before', opts.before);
    if (opts?.limit) qs.set('limit', String(opts.limit));
    const query = qs.toString();
    return this.get<{ items: Message[]; hasMore: boolean; nextCursor: string | null }>(
      `/chat/conversations/${conversationId}/messages${query ? `?${query}` : ''}`
    );
  };
  sendChatMessage = (conversationId: string, payload: Record<string, unknown>) =>
    this.post<Message>(`/chat/conversations/${conversationId}/messages`, payload);
  sendMessage = (conversationId: string, text: string, attachmentUrl?: string) =>
    this.post<Message>(`/chat/conversations/${conversationId}/messages`, {
      messageType: 'text',
      text,
      attachmentUrl,
    });
  markConversationRead = (conversationId: string) =>
    this.post<{ conversationId: string; readCount: number; readAt: string }>(
      `/chat/conversations/${conversationId}/read`,
      {}
    );
  deleteChatMessage = (messageId: string) =>
    this.delete<Message>(`/chat/messages/${messageId}`);
  getChatRealtimeToken = () =>
    this.post<ChatRealtimeTokenResponse>('/chat/realtime-token', {});
  getChatMediaSignature = (conversationId: string, kind: 'image' | 'video' | 'voice') =>
    this.post<{
      signature: string;
      timestamp: number;
      cloudName: string;
      apiKey: string;
      folder: string;
      uploadUrl: string;
      resourceType: 'image' | 'video';
      maxFileSizeBytes: number;
    }>('/chat/media/signature', { conversationId, kind });
  fetchChatLinkPreview = (url: string) =>
    this.post<ChatLinkPreview | null>('/chat/link-preview', { url });
  getUnreadMessagesCount = () =>
    this.get<{ unreadCount: number }>('/chat/unread-count');

  // ---------------- Admin Module ----------------
  getAdminOverview = () =>
    this.get<{
      stats: {
        totalUsers: number;
        totalAdmins: number;
        totalTrainers: number;
        trainerProfilesCount: number;
        totalClients: number;
        coachedClients: number;
        soloClients: number;
        totalMissingImages: number;
        cloudinaryConfigured: boolean;
      };
      mediaCoverage: {
        key: string;
        label: string;
        href: string;
        total: number;
        withImage: number;
        withVideo: number;
        missingImage: number;
      }[];
      recentUsers: any[];
    }>('/admin/overview');

  getAdminUsers = (params?: { q?: string; role?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.role) qs.set('role', params.role);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return this.get<any[]>(`/admin/users${query ? `?${query}` : ''}`);
  };
  updateAdminUserRole = (userId: string, role: string) =>
    this.patch<any>(`/admin/users/${userId}/role`, { role });

  getAdminTrainers = (q?: string) =>
    this.get<any[]>(`/admin/trainers${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  getAdminTrainerClients = (trainerId: string) =>
    this.get<{ trainer: any; clients: any[] }>(`/admin/trainers/${trainerId}/clients`);
  getAdminClients = (params?: { q?: string; type?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.type) qs.set('type', params.type);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return this.get<any[]>(`/admin/clients${query ? `?${query}` : ''}`);
  };

  getAdminMediaSignature = (
    resourceType: 'image' | 'video',
    category: 'food' | 'diet' | 'exercise' | 'recipe' | 'class' | 'workout' | 'general'
  ) =>
    this.post<{
      signature: string;
      timestamp: number;
      cloudName: string;
      apiKey: string;
      folder: string;
      uploadUrl: string;
      resourceType: 'image' | 'video';
      maxFileSizeBytes: number;
    }>('/admin/media/cloudinary-signature', { resourceType, category });

  getAdminFoods = (params?: { q?: string; preference?: string; media?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.preference) qs.set('preference', params.preference);
    if (params?.media) qs.set('media', params.media);
    const query = qs.toString();
    return this.get<any[]>(`/admin/foods${query ? `?${query}` : ''}`);
  };
  createAdminFood = (data: Record<string, unknown>) => this.post<any>('/admin/foods', data);
  updateAdminFood = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/foods/${id}`, data);
  deleteAdminFood = (id: string) => this.delete<unknown>(`/admin/foods/${id}`);

  getAdminExercises = (params?: { q?: string; muscleGroup?: string; media?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.muscleGroup) qs.set('muscleGroup', params.muscleGroup);
    if (params?.media) qs.set('media', params.media);
    const query = qs.toString();
    return this.get<any[]>(`/admin/exercises${query ? `?${query}` : ''}`);
  };
  createAdminExercise = (data: Record<string, unknown>) =>
    this.post<any>('/admin/exercises', data);
  updateAdminExercise = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/exercises/${id}`, data);
  deleteAdminExercise = (id: string) => this.delete<unknown>(`/admin/exercises/${id}`);

  getAdminRecipes = (q?: string) =>
    this.get<any[]>(`/admin/recipes${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  createAdminRecipe = (data: Record<string, unknown>) => this.post<any>('/admin/recipes', data);
  updateAdminRecipe = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/recipes/${id}`, data);
  deleteAdminRecipe = (id: string) => this.delete<unknown>(`/admin/recipes/${id}`);

  getAdminDietPlans = (q?: string) =>
    this.get<any[]>(`/admin/diet-plans${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  createAdminDietPlan = (data: Record<string, unknown>) =>
    this.post<any>('/admin/diet-plans', data);
  updateAdminDietPlan = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/diet-plans/${id}`, data);
  deleteAdminDietPlan = (id: string) => this.delete<unknown>(`/admin/diet-plans/${id}`);

  getAdminWorkoutPlans = (q?: string) =>
    this.get<any[]>(`/admin/workout-plans${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  createAdminWorkoutPlan = (data: Record<string, unknown>) =>
    this.post<any>('/admin/workout-plans', data);
  updateAdminWorkoutPlan = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/workout-plans/${id}`, data);
  deleteAdminWorkoutPlan = (id: string) => this.delete<unknown>(`/admin/workout-plans/${id}`);

  getAdminClasses = (q?: string) =>
    this.get<any[]>(`/admin/classes${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  createAdminClass = (data: Record<string, unknown>) => this.post<any>('/admin/classes', data);
  updateAdminClass = (id: string, data: Record<string, unknown>) =>
    this.patch<any>(`/admin/classes/${id}`, data);
  deleteAdminClass = (id: string) => this.delete<unknown>(`/admin/classes/${id}`);
}
