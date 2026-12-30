'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Archive,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Lock,
  MessageSquare,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Tag,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import { ClientStatus, FoodPreference, MealStatus, WorkoutLogStatus } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { AssignClientTemplateDialog } from '@/components/plans/AssignClientTemplateDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { WeightTrendChart } from '@/components/dashboard/WeightTrendChart';
import { cn } from '@/lib/utils';

type TabKey = 'overview' | 'workout' | 'diet' | 'progress' | 'checkins' | 'health';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'workout', label: 'Workout' },
  { key: 'diet', label: 'Diet' },
  { key: 'progress', label: 'Progress' },
  { key: 'checkins', label: 'Check-ins' },
  { key: 'health', label: 'Health profile' },
];

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const api = useApiClient();
  const todayDate = new Date().toISOString().slice(0, 10);

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<any>(null);
  const [workoutPlans, setWorkoutPlans] = useState<any[]>([]);
  const [dietPlans, setDietPlans] = useState<any[]>([]);
  const [progressEntries, setProgressEntries] = useState<any[]>([]);
  const [checkIns, setCheckIns] = useState<any[]>([]);
  const [activity, setActivity] = useState<any>(null);
  const [exerciseMap, setExerciseMap] = useState<Record<string, string>>({});
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);

  // Edit Health Profile modal state
  const [editOpen, setEditOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editTargetWeight, setEditTargetWeight] = useState('');
  const [editGoal, setEditGoal] = useState('');
  const [editFoodPref, setEditFoodPref] = useState<FoodPreference>(FoodPreference.VEG);
  const [editLifestyle, setEditLifestyle] = useState('');
  const [editConditions, setEditConditions] = useState('');
  const [editAllergies, setEditAllergies] = useState('');

  // Private Trainer Notes, Tags, and Transfer state
  const [trainerNotes, setTrainerNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState('');
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.allSettled([
      api.getClient(params.id),
      api.getWorkoutPlans({ clientId: params.id }),
      api.getDietPlans({ clientId: params.id }),
      api.getClientProgress(params.id),
      api.getClientActivity(params.id, todayDate),
      api.getExercises({ limit: 100 }),
    ])
      .then(([clientRes, workoutsRes, dietsRes, progressRes, activityRes, exercisesRes]) => {
        if (cancelled) return;
        if (clientRes.status === 'fulfilled') {
          const c = clientRes.value.data as any;
          setClient(c);
          if (c) {
            setEditName(c.userId?.name || '');
            setEditPhone(c.userId?.phone || '');
            setEditAge(c.age ? String(c.age) : '');
            setEditHeight(c.heightCm ? String(c.heightCm) : '');
            setEditWeight(c.currentWeightKg ? String(c.currentWeightKg) : '');
            setEditTargetWeight(c.targetWeightKg ? String(c.targetWeightKg) : '');
            setEditGoal(c.goal || '');
            if (c.foodPreference) setEditFoodPref(c.foodPreference);
            setEditLifestyle(c.lifestyle || '');
            setEditConditions((c.conditions || []).join(', '));
            setEditAllergies((c.allergies || []).join(', '));
            setTrainerNotes(c.trainerNotes || '');
          }
        }
        if (workoutsRes.status === 'fulfilled') setWorkoutPlans(workoutsRes.value.data || []);
        if (dietsRes.status === 'fulfilled') setDietPlans(dietsRes.value.data || []);
        if (progressRes.status === 'fulfilled') {
          setProgressEntries(progressRes.value.data?.entries || []);
          const loadedCheckIns = progressRes.value.data?.checkIns || [];
          setCheckIns(loadedCheckIns);
          if (loadedCheckIns[0]?.trainerFeedback) {
            setFeedbackDraft(loadedCheckIns[0].trainerFeedback);
          }
        }
        if (activityRes.status === 'fulfilled') {
          setActivity(activityRes.value.data || null);
        }
        if (exercisesRes.status === 'fulfilled') {
          const map: Record<string, string> = {};
          for (const ex of exercisesRes.value.data || []) {
            const id = String((ex as any)._id || (ex as any).id || '');
            if (id && (ex as any).name) map[id] = String((ex as any).name);
          }
          setExerciseMap(map);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [api, params.id, todayDate]);

  const clientName = client?.userId?.name || `Client (${params.id.slice(0, 8)})`;
  const initials = clientName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeWorkout =
    workoutPlans.find((p: any) => p.isActive !== false) || workoutPlans[0];
  const pastWorkouts = workoutPlans.filter((p: any) => p !== activeWorkout);
  const activeDiet =
    dietPlans.find((p: any) => p.isActive !== false) || dietPlans[0];
  const pastDiets = dietPlans.filter((p: any) => p !== activeDiet);

  const refreshPlans = async () => {
    try {
      const [wRes, dRes] = await Promise.all([
        api.getWorkoutPlans({ isTemplate: false, clientId: params.id }),
        api.getDietPlans({ isTemplate: false, clientId: params.id }),
      ]);
      setWorkoutPlans(wRes.data || []);
      setDietPlans(dRes.data || []);
    } catch {
      // ignore background refresh error
    }
  };
  const latestCheckIn = checkIns[0];
  const latestWeight = progressEntries[0]?.weightKg ?? client?.currentWeightKg;

  const handleSaveFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!latestCheckIn?._id || !feedbackDraft.trim()) return;
    setSavingFeedback(true);
    try {
      const res = await api.submitCheckInFeedback(latestCheckIn._id, feedbackDraft.trim());
      setCheckIns((prev) =>
        prev.map((c, idx) =>
          idx === 0 ? { ...c, trainerFeedback: res.data?.trainerFeedback || feedbackDraft.trim() } : c
        )
      );
      toast.success(`Feedback shared with ${clientName}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not save check-in feedback');
    } finally {
      setSavingFeedback(false);
    }
  };

  const handleStatusChange = async (nextStatus: ClientStatus) => {
    try {
      const res = await api.updateClient(params.id, { status: nextStatus });
      if (res.data) setClient(res.data);
      toast.success(`Client marked ${nextStatus}`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not update client status');
    }
  };

  const handleSaveHealthProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateClient(params.id, {
        ...(editName.trim() ? { name: editName.trim() } : {}),
        ...(editPhone.trim() ? { phone: editPhone.trim() } : {}),
        ...(editAge ? { age: Number(editAge) } : {}),
        ...(editHeight ? { heightCm: Number(editHeight) } : {}),
        ...(editWeight ? { currentWeightKg: Number(editWeight) } : {}),
        ...(editTargetWeight ? { targetWeightKg: Number(editTargetWeight) } : {}),
        ...(editGoal.trim() ? { goal: editGoal.trim() } : {}),
        foodPreference: editFoodPref,
        ...(editLifestyle.trim() ? { lifestyle: editLifestyle.trim() } : {}),
        conditions: editConditions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        allergies: editAllergies
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      if (res.data) setClient(res.data);
      setEditOpen(false);
      toast.success('Client details updated');
    } catch (err: any) {
      toast.error(err?.message || 'Could not update client details');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveTrainerNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNotes(true);
    try {
      const res = await api.updateClient(params.id, { trainerNotes });
      if (res.data) setClient(res.data);
      toast.success('Private trainer notes saved');
    } catch (err: any) {
      toast.error(err?.message || 'Could not save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const newTag = tagInput.trim();
    if (!newTag) return;
    const currentTags: string[] = client?.tags || [];
    if (currentTags.includes(newTag)) {
      setTagInput('');
      return;
    }
    const nextTags = [...currentTags, newTag];
    try {
      const res = await api.updateClient(params.id, { tags: nextTags });
      if (res.data) setClient(res.data);
      setTagInput('');
      toast.success(`Tag "${newTag}" added`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not add tag');
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    const nextTags = (client?.tags || []).filter((t: string) => t !== tagToRemove);
    try {
      const res = await api.updateClient(params.id, { tags: nextTags });
      if (res.data) setClient(res.data);
      toast.success(`Tag "${tagToRemove}" removed`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not remove tag');
    }
  };

  const handleTransferClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget.trim()) return;
    setTransferring(true);
    try {
      await api.transferClient(params.id, transferTarget.trim());
      setTransferOpen(false);
      toast.success('Client transferred successfully');
      router.push('/clients');
    } catch (err: any) {
      toast.error(err.message || 'Could not transfer client');
    } finally {
      setTransferring(false);
    }
  };

  const summary = activity?.todaySummary || {
    workoutsThisWeek: 0,
    mealsLoggedCount: 0,
    totalMealsInPlan: activeDiet?.meals?.length || 0,
    caloriesConsumed: 0,
    targetCalories: 0,
    proteinConsumed: 0,
    carbsConsumed: 0,
    fatConsumed: 0,
    waterMlLogged: 0,
    waterGoalMl: activeDiet?.waterGoalMl || 2500,
  };
  const todayWorkoutLog = activity?.todayWorkoutLog;
  const todayMealLogs: any[] = activity?.todayMealLogs || [];
  const workoutLogs: any[] = activity?.workoutLogs || [];
  const mealLogs: any[] = activity?.mealLogs || [];

  const checkInRows = latestCheckIn
    ? [
        { label: 'Energy', value: `${latestCheckIn.energyLevel} / 5`, strong: true },
        { label: 'Sleep', value: `${latestCheckIn.sleepQuality} / 5`, strong: true },
        { label: 'Stress', value: `${latestCheckIn.stressLevel} / 5`, strong: true },
        { label: 'Hunger', value: `${latestCheckIn.hungerLevel} / 5`, strong: true },
        { label: 'Adherence', value: `${latestCheckIn.planAdherenceSelfScore} / 5`, strong: true },
        { label: 'Note', value: latestCheckIn.notes || 'No notes', strong: false },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-accent text-base font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            {loading ? (
              <Skeleton className="h-7 w-40" />
            ) : (
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-foreground">
                {clientName}
              </h1>
            )}
            <p className="text-sm text-muted-foreground">
              {client?.goal
                ? `Goal: ${client.goal} • ${(client.foodPreference || '').replace('_', ' ')}`
                : 'Health profile pending'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {client?.status === ClientStatus.PAUSED ? (
            <Badge variant="warning">Paused</Badge>
          ) : client?.status === ClientStatus.ARCHIVED ? (
            <Badge variant="secondary">Archived</Badge>
          ) : (
            <Badge variant="success">Active</Badge>
          )}

          {client?.status === ClientStatus.PAUSED || client?.status === ClientStatus.ARCHIVED ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange(ClientStatus.ACTIVE)}
            >
              <PlayCircle className="h-4 w-4 text-success" />
              Activate
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange(ClientStatus.PAUSED)}
            >
              <PauseCircle className="h-4 w-4 text-warning" />
              Pause
            </Button>
          )}

          {client?.status !== ClientStatus.ARCHIVED && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange(ClientStatus.ARCHIVED)}
            >
              <Archive className="h-4 w-4" />
              Archive
            </Button>
          )}

          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit details
          </Button>
          {client?.userId && (() => {
            const rawUserId =
              typeof client.userId === 'object'
                ? (client.userId as any)?._id || (client.userId as any)?.id
                : (client.user as any)?._id || client.user?.id || client.userId;
            return rawUserId ? (
              <Button asChild variant="default" size="sm">
                <Link href={`/messages?client=${encodeURIComponent(String(rawUserId))}`}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  Message
                </Link>
              </Button>
            ) : null;
          })()}
          <Button variant="outline" size="sm" onClick={() => setTransferOpen(true)}>
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Transfer
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/plans">Assign / Edit plan</Link>
          </Button>
        </div>
      </div>

      {/* Underline Tab Navigation */}
      <div className="border-b">
        <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label="Client sections">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'border-primary font-semibold text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 xl:grid-cols-4">
            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Current weight</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[28px]">
                {latestWeight ? `${latestWeight} kg` : '—'}
              </div>
              <div className="mt-1 text-xs font-medium text-success">
                {client?.targetWeightKg ? `Target ${client.targetWeightKg} kg` : 'No target set'}
              </div>
            </div>

            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Workouts this week</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[28px]">
                {summary.workoutsThisWeek}
              </div>
              <div className="mt-1 truncate text-xs text-muted-foreground">
                {activeWorkout ? activeWorkout.name : 'No workout plan'}
              </div>
            </div>

            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Meals logged today</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[28px]">
                {summary.mealsLoggedCount}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  of {summary.totalMealsInPlan}
                </span>
              </div>
              <Progress
                value={
                  summary.totalMealsInPlan > 0
                    ? (summary.mealsLoggedCount / summary.totalMealsInPlan) * 100
                    : 0
                }
                className="mt-2.5 h-1.5"
              />
            </div>

            <div className="bg-card px-5 py-4">
              <div className="text-xs font-medium text-muted-foreground">Calories today</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[28px]">
                {summary.caloriesConsumed}
              </div>
              <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                Target {summary.targetCalories} kcal · {summary.waterMlLogged} ml water
              </div>
            </div>
          </div>

          {/* Today's Client Activity & Intake */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-lg font-semibold">Today&apos;s client activity</CardTitle>
                <CardDescription>
                  Live workout status, meal check-offs, substitutions, and water intake for {todayDate}
                </CardDescription>
              </div>
              <Badge variant="outline" className="gap-1.5 tabular-nums">
                <Droplets className="h-3.5 w-3.5 text-primary" />
                {summary.waterMlLogged} / {summary.waterGoalMl} ml
              </Badge>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Today's Workout Log */}
              <div className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Dumbbell className="h-4 w-4 text-primary" />
                    Today&apos;s Workout
                  </span>
                  {todayWorkoutLog ? (
                    todayWorkoutLog.status === WorkoutLogStatus.SKIPPED ? (
                      <Badge variant="destructive">Skipped</Badge>
                    ) : (
                      <Badge variant="success">Completed</Badge>
                    )
                  ) : (
                    <Badge variant="secondary">Not logged yet</Badge>
                  )}
                </div>
                {todayWorkoutLog?.skipReason && (
                  <p className="text-xs font-medium text-destructive">
                    Skip reason: {todayWorkoutLog.skipReason}
                  </p>
                )}
                {todayWorkoutLog?.notes && (
                  <p className="text-xs text-muted-foreground">Client note: {todayWorkoutLog.notes}</p>
                )}
                {!todayWorkoutLog && (
                  <p className="text-xs text-muted-foreground">
                    Client hasn&apos;t logged today&apos;s session yet.
                  </p>
                )}
              </div>

              {/* Today's Meal Logs & Macros */}
              <div className="rounded-lg border p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Utensils className="h-4 w-4 text-primary" />
                    Today&apos;s Intake
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {summary.proteinConsumed}P / {summary.carbsConsumed}C / {summary.fatConsumed}F
                  </span>
                </div>

                {todayMealLogs.filter((l) => l.mealType !== 'water').length === 0 ? (
                  <p className="text-xs text-muted-foreground">No meals logged today yet.</p>
                ) : (
                  <div className="space-y-2">
                    {todayMealLogs
                      .filter((l) => l.mealType !== 'water')
                      .map((log, i) => {
                        const loggedItems: any[] = Array.isArray(log.items) ? log.items : [];
                        const isOffPlanOnly =
                          log.plannedCompleted === false && loggedItems.length > 0;
                        return (
                          <div key={i} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-semibold capitalize">{log.mealType}</span>
                                {log.substituteDescription && (
                                  <span className="ml-1.5 text-warning">
                                    (Ate: {log.substituteDescription})
                                  </span>
                                )}
                              </div>
                              {isOffPlanOnly ? (
                                <Badge variant="outline">Logged items</Badge>
                              ) : log.status === MealStatus.EATEN ? (
                                <Badge variant="success" className="gap-1">
                                  <Check className="h-3 w-3" /> Eaten
                                </Badge>
                              ) : log.status === MealStatus.CHANGED ? (
                                <Badge variant="warning" className="gap-1">
                                  <RefreshCw className="h-3 w-3" /> Changed
                                </Badge>
                              ) : log.status === MealStatus.SKIPPED ? (
                                <Badge variant="destructive" className="gap-1">
                                  <X className="h-3 w-3" /> Skipped
                                </Badge>
                              ) : null}
                            </div>
                            {loggedItems.length > 0 && (
                              <div className="ml-2 space-y-0.5 border-l pl-2 text-[11px] text-muted-foreground">
                                {loggedItems.map((it, idx) => (
                                  <div key={it._id || idx} className="flex justify-between gap-2">
                                    <span className="truncate">
                                      + {it.name} ×{it.portionMultiplier || 1}
                                    </span>
                                    <span className="shrink-0 tabular-nums">
                                      {Math.round(
                                        (Number(it.calories) || 0) *
                                          (Number(it.portionMultiplier) || 1)
                                      )}{' '}
                                      kcal
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <WeightTrendChart
                entries={progressEntries}
                targetWeightKg={client?.targetWeightKg}
              />
            </div>

            <Card className="lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold">Latest check-in</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {checkInRows.length === 0 ? (
                  <p className="py-6 text-sm text-muted-foreground">
                    No weekly check-in submitted yet.
                  </p>
                ) : (
                  checkInRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 py-3 first:pt-2 last:pb-1 text-sm"
                    >
                      <span className="text-muted-foreground">{row.label}</span>
                      <span
                        className={cn(
                          'text-right tabular-nums',
                          row.strong ? 'font-semibold text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Workout Tab */}
      {activeTab === 'workout' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-primary" />
                  {activeWorkout ? activeWorkout.name : 'No workout plan assigned yet'}
                  {activeWorkout && <Badge variant="success">Active</Badge>}
                </CardTitle>
                <CardDescription>
                  {activeWorkout
                    ? `${activeWorkout.days?.length || 0} training day(s)${
                        activeWorkout.startDate
                          ? ` • Starts ${new Date(activeWorkout.startDate).toLocaleDateString()}`
                          : ''
                      }${activeWorkout.durationWeeks ? ` • ${activeWorkout.durationWeeks} wk` : ''}`
                    : 'Assign a workout template from Plans to get this client started.'}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeWorkout && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/plans/${activeWorkout._id || activeWorkout.id}/edit?type=workout`}>
                      Edit Workout
                    </Link>
                  </Button>
                )}
                <AssignClientTemplateDialog
                  clientId={params.id}
                  clientName={clientName}
                  planType="workout"
                  trigger={
                    <Button variant={activeWorkout ? 'outline' : 'default'} size="sm">
                      {activeWorkout ? 'Assign / Switch Plan' : 'Assign Workout'}
                    </Button>
                  }
                  onAssigned={refreshPlans}
                />
              </div>
            </CardHeader>
            {activeWorkout && (
              <CardContent className="p-0">
                {(() => {
                  const WEEKDAY_LABELS: Record<number, string> = {
                    1: 'Mon',
                    2: 'Tue',
                    3: 'Wed',
                    4: 'Thu',
                    5: 'Fri',
                    6: 'Sat',
                    7: 'Sun',
                  };
                  const days: any[] = activeWorkout.days || [];
                  const isSingleDay = days.length === 1;
                  return (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Day</TableHead>
                          <TableHead>Exercise</TableHead>
                          <TableHead>Superset</TableHead>
                          <TableHead className="text-right">Sets × Target</TableHead>
                          <TableHead className="text-right">Target wt</TableHead>
                          <TableHead className="text-right">Rest</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {days.flatMap((day: any, i: number) => {
                          const weekdayLabel = isSingleDay
                            ? 'Daily'
                            : WEEKDAY_LABELS[Number(day.dayOfWeek)] || `Day ${i + 1}`;
                          const exercises: any[] = day.exercises || [];

                          if (day.isRestDay || exercises.length === 0) {
                            return (
                              <TableRow key={`d-${i}`}>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-foreground">{day.dayName}</span>
                                    <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-normal">
                                      {weekdayLabel}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell colSpan={5} className="text-xs text-muted-foreground">
                                  {day.isRestDay ? 'Rest & recovery day' : 'No exercises configured'}
                                </TableCell>
                              </TableRow>
                            );
                          }

                          return exercises.map((ex: any, j: number) => {
                            const rawId =
                              typeof ex.exerciseId === 'object'
                                ? String(ex.exerciseId?._id || ex.exerciseId?.id || '')
                                : String(ex.exerciseId || '');
                            const exName =
                              (typeof ex.exerciseId === 'object' && ex.exerciseId?.name) ||
                              ex.exercise?.name ||
                              ex.name ||
                              exerciseMap[rawId] ||
                              `Exercise ${j + 1}`;
                            const sets: any[] = Array.isArray(ex.sets) ? ex.sets : [];
                            const firstSet = sets[0];
                            const targetLabel =
                              firstSet?.targetLabel ||
                              (firstSet?.targetReps !== undefined
                                ? `${firstSet.targetReps}${ex.exerciseType === 'time' ? 's' : ex.exerciseType === 'distance' ? 'm' : ' reps'}`
                                : '—');
                            const targetWeight =
                              firstSet?.targetWeightKg !== undefined &&
                              Number(firstSet.targetWeightKg) > 0
                                ? `${firstSet.targetWeightKg} kg`
                                : '—';
                            const rest = Number(ex.restSeconds) > 0 ? `${ex.restSeconds}s` : '—';
                            return (
                              <TableRow key={`d-${i}-e-${j}`}>
                                <TableCell>
                                  {j === 0 ? (
                                    <div className="flex items-center gap-2">
                                      <span className="font-medium text-foreground">{day.dayName}</span>
                                      <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-normal">
                                        {weekdayLabel}
                                      </Badge>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-muted-foreground/50">↳</span>
                                  )}
                                </TableCell>
                                <TableCell className="font-medium text-foreground">{exName}</TableCell>
                                <TableCell>
                                  {ex.supersetGroup ? (
                                    <Badge variant="outline" className="px-1.5 py-0 text-[10px] font-medium">
                                      SS-{ex.supersetGroup}
                                    </Badge>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                                  {sets.length > 0 ? `${sets.length} × ${targetLabel}` : '—'}
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                                  {targetWeight}
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                                  {rest}
                                </TableCell>
                              </TableRow>
                            );
                          });
                        })}
                      </TableBody>
                    </Table>
                  );
                })()}
              </CardContent>
            )}
          </Card>

          {activity?.clientPersonalWorkout && (
            <Card className="overflow-hidden border-dashed">
              <CardHeader className="border-b pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      {activity.clientPersonalWorkout.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {activity.clientPersonalWorkout.days?.length || 0} day(s)
                      {activity.clientPersonalWorkout.category
                        ? ` · ${String(activity.clientPersonalWorkout.category).toUpperCase()}`
                        : ''}
                      {' '}· Self-created by client (read-only)
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-[11px] font-normal">
                    Client Personal Plan
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Day</TableHead>
                      <TableHead className="text-right">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(activity.clientPersonalWorkout.days || []).map((day: any, i: number) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium text-foreground">{day.dayName}</TableCell>
                        <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                          {day.isRestDay ? 'Rest day' : `${day.exercises?.length || 0} exercise(s)`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {pastWorkouts.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="border-b pb-3">
                <CardTitle className="text-sm font-semibold">Past workout plans</CardTitle>
                <CardDescription className="text-xs">
                  Previously assigned workout plans for this client
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plan name</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pastWorkouts.map((plan: any) => (
                      <TableRow key={plan._id || plan.id}>
                        <TableCell className="font-medium text-foreground">{plan.name}</TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">
                          {plan.days?.length || 0} day(s)
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                          {plan.startDate ? new Date(plan.startDate).toLocaleDateString() : '—'}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                            Past
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link href={`/plans/${plan._id || plan.id}/edit?type=workout`}>Edit</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Workout Log History</CardTitle>
              <CardDescription>Actual sets, weights, reps, notes, and skip reasons logged by the client</CardDescription>
            </CardHeader>
            <CardContent className="divide-y">
              {workoutLogs.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">No workouts logged yet.</p>
              ) : (
                workoutLogs.map((log) => (
                  <div key={log._id} className="space-y-2 py-4 first:pt-2 last:pb-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold tabular-nums">{log.date}</span>
                      {log.status === WorkoutLogStatus.SKIPPED ? (
                        <Badge variant="destructive">Skipped</Badge>
                      ) : (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </Badge>
                      )}
                    </div>
                    {log.skipReason && (
                      <p className="text-xs font-medium text-destructive">Reason: {log.skipReason}</p>
                    )}
                    {log.notes && (
                      <p className="text-xs text-muted-foreground">Note: {log.notes}</p>
                    )}
                    {log.exercises?.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                        {log.exercises.map((ex: any, idx: number) => (
                          <div key={idx} className="rounded border bg-background/60 p-2 text-xs">
                            <div className="font-semibold text-foreground">{ex.exerciseName}</div>
                            <div className="mt-1 tabular-nums text-muted-foreground">
                              {(ex.sets || [])
                                .map(
                                  (s: any) =>
                                    `${s.actualWeightKg ?? '-'}kg × ${s.actualReps ?? s.targetReps}`
                                )
                                .join(' | ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Diet Tab */}
      {activeTab === 'diet' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-primary" />
                  {activeDiet ? activeDiet.name : 'No diet plan assigned yet'}
                  {activeDiet && <Badge variant="success">Active</Badge>}
                </CardTitle>
                <CardDescription>
                  {activeDiet
                    ? `${activeDiet.meals?.length || 0} meal(s) • ${activeDiet.waterGoalMl || 2500} ml water goal${
                        activeDiet.startDate
                          ? ` • Starts ${new Date(activeDiet.startDate).toLocaleDateString()}`
                          : ''
                      }`
                    : 'Assign an IFCT diet template to get this client started.'}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {activeDiet && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/plans/${activeDiet._id || activeDiet.id}/edit?type=diet`}>
                      Edit Diet
                    </Link>
                  </Button>
                )}
                <AssignClientTemplateDialog
                  clientId={params.id}
                  clientName={clientName}
                  planType="diet"
                  trigger={
                    <Button variant={activeDiet ? 'outline' : 'default'} size="sm">
                      {activeDiet ? 'Assign / Switch Diet' : 'Assign Diet'}
                    </Button>
                  }
                  onAssigned={refreshPlans}
                />
              </div>
            </CardHeader>
          </Card>

          {pastDiets.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-border/70">
                <CardTitle>Past Diet Plans</CardTitle>
                <CardDescription>Previously assigned diet plans for this client</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Plan name</TableHead>
                      <TableHead>Meals</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pastDiets.map((plan: any) => (
                      <TableRow key={plan._id || plan.id}>
                        <TableCell className="font-medium text-foreground">{plan.name}</TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {plan.meals?.length || 0} meal(s)
                        </TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {plan.startDate
                            ? new Date(plan.startDate).toLocaleDateString()
                            : '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">Past</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/plans/${plan._id || plan.id}/edit?type=diet`}>Edit</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border/70">
              <CardTitle>Meal &amp; Hydration Logs</CardTitle>
              <CardDescription>Recent Eaten, Changed (with substitutions), and Skipped meals</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {mealLogs.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-muted-foreground">
                  No meals logged yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[116px]">Date</TableHead>
                      <TableHead className="w-[110px]">Meal</TableHead>
                      <TableHead>Details / Substitutions</TableHead>
                      <TableHead className="w-[110px] text-right">Water</TableHead>
                      <TableHead className="w-[130px] text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mealLogs.map((log) => {
                      const loggedItems: any[] = Array.isArray(log.items) ? log.items : [];
                      const isOffPlanOnly =
                        log.plannedCompleted === false && loggedItems.length > 0;
                      const hasDetails = Boolean(log.substituteDescription) || loggedItems.length > 0;
                      return (
                        <TableRow key={log._id}>
                          <TableCell className="align-top font-medium tabular-nums text-foreground">
                            {log.date}
                          </TableCell>
                          <TableCell className="align-top capitalize text-foreground">
                            {log.mealType}
                          </TableCell>
                          <TableCell className="align-top">
                            {!hasDetails ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              <div className="space-y-1">
                                {log.substituteDescription && (
                                  <p className="text-xs font-medium text-warning">
                                    Substituted: {log.substituteDescription}
                                  </p>
                                )}
                                {loggedItems.length > 0 && (
                                  <div className="space-y-0.5 text-xs text-muted-foreground">
                                    {loggedItems.map((it, idx) => (
                                      <div
                                        key={it._id || idx}
                                        className="flex items-center justify-between gap-3"
                                      >
                                        <span className="truncate">
                                          {it.name} ×{it.portionMultiplier || 1}
                                        </span>
                                        <span className="shrink-0 tabular-nums">
                                          {Math.round(
                                            (Number(it.calories) || 0) *
                                              (Number(it.portionMultiplier) || 1)
                                          )}{' '}
                                          kcal
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="align-top text-right tabular-nums text-xs">
                            {log.waterMlLogged > 0 ? (
                              <span className="font-medium text-primary">
                                +{log.waterMlLogged} ml
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="align-top text-right">
                            <div className="inline-flex justify-end">
                              {isOffPlanOnly ? (
                                <Badge variant="outline">Logged items</Badge>
                              ) : log.status === MealStatus.EATEN ? (
                                <Badge variant="success" className="gap-1">
                                  <Check className="h-3 w-3" /> Eaten
                                </Badge>
                              ) : log.status === MealStatus.CHANGED ? (
                                <Badge variant="warning" className="gap-1">
                                  <RefreshCw className="h-3 w-3" /> Changed
                                </Badge>
                              ) : log.status === MealStatus.SKIPPED ? (
                                <Badge variant="destructive" className="gap-1">
                                  <X className="h-3 w-3" /> Skipped
                                </Badge>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Progress Tab */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          <WeightTrendChart
            entries={progressEntries}
            targetWeightKg={client?.targetWeightKg}
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Private Progress Photos
              </CardTitle>
              <CardDescription>Visible only to you and the client</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Signed R2/S3 progress photo comparisons will load here.
            </CardContent>
          </Card>
        </div>
      )}

      {/* Check-ins Tab */}
      {activeTab === 'checkins' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Latest check-in</CardTitle>
              <CardDescription>
                {latestCheckIn ? `Week of ${latestCheckIn.weekOf}` : 'No check-ins yet'}
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y">
              {checkInRows.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  No weekly check-in submitted yet.
                </p>
              ) : (
                checkInRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-3 first:pt-2 last:pb-1 text-sm"
                  >
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className={row.strong ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                      {row.value}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {latestCheckIn && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Coach feedback</CardTitle>
                <CardDescription>
                  Leave remarks on this check-in. Visible to the client on their Progress page.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveFeedback} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="trainer-feedback">Your remarks</Label>
                    <Textarea
                      id="trainer-feedback"
                      placeholder="e.g., Great adherence this week! Let's add 100 kcal on training days."
                      value={feedbackDraft}
                      onChange={(e) => setFeedbackDraft(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={savingFeedback}>
                    {savingFeedback ? 'Saving...' : 'Save Feedback'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Health Profile Tab */}
      {activeTab === 'health' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Baseline Health Intake</CardTitle>
              <CardDescription>
                Age, height, weight, goal, injuries, food preference, and allergies
              </CardDescription>
            </div>

            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Details
            </Button>
          </CardHeader>

          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Age</div>
              <div className="mt-1 font-semibold tabular-nums">
                {client?.age ? `${client.age} yrs` : '—'}
              </div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Height</div>
              <div className="mt-1 font-semibold tabular-nums">
                {client?.heightCm ? `${client.heightCm} cm` : '—'}
              </div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Weight (Current / Target)</div>
              <div className="mt-1 font-semibold tabular-nums">
                {latestWeight ? `${latestWeight} kg` : '—'} /{' '}
                {client?.targetWeightKg ? `${client.targetWeightKg} kg` : '—'}
              </div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Goal</div>
              <div className="mt-1 font-semibold">{client?.goal || 'Not set'}</div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Food Preference</div>
              <div className="mt-1 font-semibold capitalize">
                {(client?.foodPreference || 'Not set').replace('_', ' ')}
              </div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Lifestyle</div>
              <div className="mt-1 font-semibold">{client?.lifestyle || 'Not specified'}</div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Injuries / Conditions</div>
              <div className="mt-1 font-semibold">
                {client?.conditions?.length ? client.conditions.join(', ') : 'None reported'}
              </div>
            </div>

            <div className="rounded-lg border p-3.5">
              <div className="text-xs text-muted-foreground">Allergies</div>
              <div className="mt-1 font-semibold">
                {client?.allergies?.length ? client.allergies.join(', ') : 'None reported'}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tags / Groups & Private Trainer Notes (always accessible for Trainer) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Tag className="h-4 w-4 text-primary" />
              Tags &amp; Groups
            </CardTitle>
            <CardDescription>
              Organize clients by goal or batch (e.g., weight loss, batch A)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(client?.tags || []).length === 0 ? (
                <span className="text-xs text-muted-foreground">No tags assigned yet.</span>
              ) : (
                (client?.tags || []).map((t: string) => (
                  <Badge key={t} variant="secondary" className="gap-1 pr-1.5">
                    {t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="rounded-sm p-0.5 hover:bg-muted"
                      aria-label={`Remove ${t}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))
              )}
            </div>
            <form onSubmit={handleAddTag} className="flex gap-2">
              <Input
                placeholder="Add tag (e.g., batch A)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-primary" />
                Private Trainer Notes
              </CardTitle>
              <CardDescription>Never visible to the client</CardDescription>
            </div>
            <Badge variant="outline">Private</Badge>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveTrainerNotes} className="space-y-3">
              <Textarea
                rows={3}
                placeholder="Coaching observations, injury precautions, travel dates..."
                value={trainerNotes}
                onChange={(e) => setTrainerNotes(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={savingNotes}>
                {savingNotes ? 'Saving...' : 'Save Private Notes'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Global Edit Client Details Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Client Details</DialogTitle>
            <DialogDescription>
              Update client contact info, metrics, goal, injuries, food preference, or allergies.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveHealthProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Client Name</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-age">Age</Label>
                <Input
                  id="edit-age"
                  type="number"
                  min="10"
                  max="110"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-height">Height (cm)</Label>
                <Input
                  id="edit-height"
                  type="number"
                  value={editHeight}
                  onChange={(e) => setEditHeight(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-weight">Weight (kg)</Label>
                <Input
                  id="edit-weight"
                  type="number"
                  step="0.1"
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-target">Target (kg)</Label>
                <Input
                  id="edit-target"
                  type="number"
                  step="0.1"
                  value={editTargetWeight}
                  onChange={(e) => setEditTargetWeight(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-goal">Goal</Label>
                <Input
                  id="edit-goal"
                  value={editGoal}
                  onChange={(e) => setEditGoal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Food Preference</Label>
                <Select
                  value={editFoodPref}
                  onValueChange={(v) => setEditFoodPref(v as FoodPreference)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={FoodPreference.VEG}>Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.NON_VEG}>Non-Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.EGGETARIAN}>Eggetarian</SelectItem>
                    <SelectItem value={FoodPreference.VEGAN}>Vegan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-lifestyle">Lifestyle</Label>
              <Input
                id="edit-lifestyle"
                value={editLifestyle}
                onChange={(e) => setEditLifestyle(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-conditions">Injuries / Conditions</Label>
                <Textarea
                  id="edit-conditions"
                  placeholder="Comma separated"
                  value={editConditions}
                  onChange={(e) => setEditConditions(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-allergies">Allergies</Label>
                <Textarea
                  id="edit-allergies"
                  placeholder="Comma separated"
                  value={editAllergies}
                  onChange={(e) => setEditAllergies(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Transfer Client Modal */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Client to Another Trainer</DialogTitle>
            <DialogDescription>
              Enter the receiving Upward trainer&apos;s email or phone number. Their profile and active plans will transfer immediately.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleTransferClient} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="transfer-target">Target Trainer Email or Phone</Label>
              <Input
                id="transfer-target"
                placeholder="coach2@fitpro.com or +91 98765 43210"
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={transferring}>
                {transferring ? 'Transferring...' : 'Confirm Transfer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
