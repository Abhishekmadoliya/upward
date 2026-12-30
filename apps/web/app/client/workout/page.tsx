'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  Dumbbell,
  Pencil,
  Play,
  Plus,
} from 'lucide-react';
import { WorkoutCategory, WorkoutLogSource, WorkoutLogStatus } from '@fitpro/constants';
import type { OverloadSuggestion, WorkoutMediaItem } from '@fitpro/shared-types';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { ExercisePickerModal, PickerExercise } from '@/components/plans/ExercisePickerModal';
import { parseYouTubeVideo } from '@/components/plans/VideoMediaManager';
import { WorkoutOverviewView } from '@/components/workout/WorkoutOverviewView';
import { ActiveWorkoutPlayer } from '@/components/workout/ActiveWorkoutPlayer';
import {
  ExerciseDraft,
  estimateSessionMinutesRange,
  formatDateISO,
  getWeekDates,
  getWeeksInPlan,
  getWorkoutHeroImage,
  mapWeekdayToPlanDayIndex,
} from '@/components/workout/workout-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type ScreenView = 'hub' | 'overview' | 'player' | 'quick';

function resolveExerciseVideos(ex: any): WorkoutMediaItem[] {
  if (Array.isArray(ex.videos) && ex.videos.length > 0) {
    return ex.videos.filter((v: WorkoutMediaItem) => v.status === 'ready');
  }
  if (ex.exercise?.media && ex.exercise.media.status === 'ready') {
    return [ex.exercise.media];
  }
  if (ex.exercise?.videoUrl) {
    const yt = parseYouTubeVideo(ex.exercise.videoUrl);
    if (yt) {
      return [
        {
          id: `yt-${yt.videoId}`,
          provider: 'youtube',
          url: yt.url,
          embedUrl: yt.embedUrl,
          thumbnailUrl: yt.thumbnailUrl,
          title: `${ex.exercise?.name || 'Exercise'} Demo`,
          status: 'ready',
        },
      ];
    }
    return [
      {
        id: `vid-${ex.exerciseId}`,
        provider: 'cloudinary',
        url: ex.exercise.videoUrl,
        title: `${ex.exercise?.name || 'Exercise'} Demo`,
        status: 'ready',
      },
    ];
  }
  return [];
}

function buildDraftsForDay(day: any, existingLog: any): ExerciseDraft[] {
  return (day?.exercises || []).map((ex: any) => {
    const loggedEx = existingLog?.exercises?.find(
      (le: any) => String(le.exerciseId) === String(ex.exerciseId)
    );
    const exType: 'reps' | 'time' | 'distance' = ex.exerciseType || 'reps';
    return {
      exerciseId: String(ex.exerciseId),
      name: ex.exercise?.name || 'Exercise',
      exerciseType: exType,
      muscleGroup: ex.exercise?.muscleGroup,
      equipment: ex.exercise?.equipment,
      supersetGroup: ex.supersetGroup || null,
      restSeconds: ex.restSeconds || 60,
      notes: ex.notes,
      videoUrl: ex.exercise?.videoUrl,
      videos: resolveExerciseVideos(ex),
      instructions: ex.exercise?.instructions,
      sets: (ex.sets || []).map((s: any, idx: number) => {
        const loggedSet = loggedEx?.sets?.[idx];
        return {
          setNumber: s.setNumber || idx + 1,
          targetReps: s.targetReps || 10,
          targetLabel: s.targetLabel,
          actualWeightKg: String(loggedSet?.actualWeightKg ?? s.targetWeightKg ?? ''),
          actualReps: String(loggedSet?.actualReps ?? s.targetReps ?? ''),
          isCompleted: Boolean(loggedSet?.isCompleted),
        };
      }),
    };
  });
}

function SleepZzIcon({ className }: { className?: string }) {
  return (
    <span className={cn('font-extrabold tracking-tighter text-slate-400 select-none', className)}>
      z<sup className="text-[8px]">z</sup>
    </span>
  );
}

export default function ClientWorkoutPage() {
  const api = useApiClient();
  const todayObj = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => formatDateISO(todayObj), [todayObj]);

  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ScreenView>('hub');
  const [weekOffset, setWeekOffset] = useState<-1 | 0 | 1>(0);

  const [plan, setPlan] = useState<any>(null);
  const [coachPlan, setCoachPlan] = useState<any>(null);
  const [personalPlan, setPersonalPlan] = useState<any>(null);
  const [activeSource, setActiveSource] = useState<'trainer' | 'self' | null>(null);
  const [source, setSource] = useState<'trainer' | 'self' | undefined>(undefined);
  const [todayLog, setTodayLog] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [overloadSuggestions, setOverloadSuggestions] = useState<
    Record<string, OverloadSuggestion>
  >({});
  const [exerciseLibrary, setExerciseLibrary] = useState<PickerExercise[]>([]);

  // Active day selection & player state
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);
  const [selectedDateLabel, setSelectedDateLabel] = useState<string>('TODAY');
  const [exerciseDrafts, setExerciseDrafts] = useState<ExerciseDraft[]>([]);
  const [playerInitStage, setPlayerInitStage] = useState<'intro' | 'active'>('intro');
  const [playerInitIdx, setPlayerInitIdx] = useState<number>(0);
  const [feeling, setFeeling] = useState(4);
  const [workoutNote, setWorkoutNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Quick log state
  const [quickTitle, setQuickTitle] = useState('Quick Workout');
  const [quickCategory, setQuickCategory] = useState<WorkoutCategory>(WorkoutCategory.STRENGTH);
  const [quickDuration, setQuickDuration] = useState('35');
  const [quickCalories, setQuickCalories] = useState('220');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickExercises, setQuickExercises] = useState<
    { exerciseId: string; name: string; weightKg: string; reps: string; sets: string }[]
  >([]);
  const [quickPickerOpen, setQuickPickerOpen] = useState(false);

  // Dialogs
  const [skipDialogOpen, setSkipDialogOpen] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const [activeVideo, setActiveVideo] = useState<WorkoutMediaItem | null>(null);
  const [infoExIdx, setInfoExIdx] = useState<number | null>(null);

  const loadWorkout = useCallback(async () => {
    setLoading(true);
    try {
      const [res, exRes, logsRes] = await Promise.allSettled([
        api.getTodayWorkout(todayISO, source),
        api.getExercises({ limit: 100 }),
        api.getMyWorkoutLogs(45),
      ]);

      if (res.status === 'fulfilled' && res.value.data) {
        const data = res.value.data;
        setPlan(data.plan || null);
        setCoachPlan(data.coachPlan || null);
        setPersonalPlan(data.personalPlan || null);
        setActiveSource(data.activeSource || null);
        setOverloadSuggestions(data.overloadSuggestions || {});
        setTodayLog(data.todayLog || null);
        if (data.todayLog?.notes) setWorkoutNote(data.todayLog.notes);

        const defaultIdx = mapWeekdayToPlanDayIndex(data.plan, new Date()) ?? 0;
        setSelectedDayIdx(defaultIdx);
        const day = data.plan?.days?.[defaultIdx];
        setExerciseDrafts(buildDraftsForDay(day, data.todayLog));
      } else {
        setPlan(null);
      }

      if (exRes.status === 'fulfilled') {
        setExerciseLibrary((exRes.value.data as unknown as PickerExercise[]) || []);
      }
      if (logsRes.status === 'fulfilled') {
        setRecentLogs(logsRes.value.data || []);
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not load workout plan');
    } finally {
      setLoading(false);
    }
  }, [api, todayISO, source]);

  useEffect(() => {
    loadWorkout();
  }, [loadWorkout]);

  const logsByDate = useMemo(() => {
    const map = new Map<string, any>();
    const activePlanId = String(plan?._id || plan?.id || '');
    const getLogPlanId = (lg: any) =>
      String(lg?.planId?._id || lg?.planId?.id || lg?.planId || '');
    if (!activePlanId) return map;
    for (const lg of recentLogs) {
      if (getLogPlanId(lg) !== activePlanId) continue;
      const d = String(lg.date || '').slice(0, 10);
      if (d && !map.has(d)) map.set(d, lg);
    }
    if (todayLog && getLogPlanId(todayLog) === activePlanId) {
      map.set(todayISO, todayLog);
    }
    return map;
  }, [recentLogs, todayLog, todayISO, plan]);

  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);

  const weekSchedule = useMemo(() => {
    return weekDates.map((d) => {
      const iso = formatDateISO(d);
      const dayIdx = mapWeekdayToPlanDayIndex(plan, d);
      const planDay = dayIdx !== null ? plan?.days?.[dayIdx] : null;
      const isRest = !planDay || Boolean(planDay.isRestDay);
      const log = logsByDate.get(iso) || null;
      const isToday = iso === todayISO;
      const isPast = iso < todayISO;
      return { date: d, iso, dayIdx, planDay, isRest, log, isToday, isPast };
    });
  }, [weekDates, plan, logsByDate, todayISO]);

  const scheduledWorkoutsThisWeek = weekSchedule.filter((s) => !s.isRest);
  const completedThisWeek = scheduledWorkoutsThisWeek.filter(
    (s) => s.log?.status === WorkoutLogStatus.COMPLETED
  ).length;

  const todayEntry = useMemo(() => {
    const idx = mapWeekdayToPlanDayIndex(plan, todayObj);
    const planDay = idx !== null ? plan?.days?.[idx] : null;
    return {
      idx,
      planDay,
      isRest: !planDay || Boolean(planDay.isRestDay),
      log: logsByDate.get(todayISO) || null,
    };
  }, [plan, todayObj, logsByDate, todayISO]);

  const trainingDays = useMemo(
    () => (plan?.days || []).filter((d: any) => !d.isRestDay),
    [plan]
  );

  const avgMinutesRange = useMemo(
    () => (trainingDays.length > 0 ? estimateSessionMinutesRange(trainingDays[0]) : '0'),
    [trainingDays]
  );

  const openDayOverview = (date: Date, dayIdx: number) => {
    const iso = formatDateISO(date);
    const label =
      iso === todayISO
        ? 'TODAY'
        : date
            .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
            .toUpperCase();
    const day = plan?.days?.[dayIdx];
    setSelectedDayIdx(dayIdx);
    setSelectedDateISO(iso);
    setSelectedDateLabel(label);
    setExerciseDrafts(buildDraftsForDay(day, iso === todayISO ? todayLog : logsByDate.get(iso)));
    setView('overview');
  };

  const toggleSet = (exIdx: number, setIdx: number) => {
    setExerciseDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) =>
                j === setIdx ? { ...s, isCompleted: !s.isCompleted } : s
              ),
            }
      )
    );
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'actualWeightKg' | 'actualReps',
    value: string
  ) => {
    setExerciseDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s)),
            }
      )
    );
  };

  const handleSwapExercise = (exIdx: number, replacement: PickerExercise) => {
    const exId = String(replacement._id || replacement.id || replacement.name);
    setExerciseDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              exerciseId: exId,
              name: replacement.name,
              muscleGroup: replacement.muscleGroup,
              equipment: replacement.equipment,
              instructions: replacement.instructions,
              videos: resolveExerciseVideos({ exercise: replacement }),
            }
      )
    );
    toast.success(`Swapped for "${replacement.name}" for this session`);
  };

  const handleApplyLevel = (exIdx: number, setsCount: number, targetReps: number, label: string) => {
    setExerciseDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: Array.from({ length: setsCount }, (_, idx) => ({
                setNumber: idx + 1,
                targetReps,
                targetLabel: label,
                actualWeightKg: ex.sets[idx]?.actualWeightKg || '',
                actualReps: String(targetReps),
                isCompleted: false,
              })),
            }
      )
    );
    toast.success(`Updated target to ${setsCount} × ${label}`);
  };

  const handleFinishWorkout = async (overrideDrafts?: ExerciseDraft[]) => {
    if (!plan?._id && !plan?.id) return;
    const draftsToSave = overrideDrafts ?? exerciseDrafts;
    setSubmitting(true);
    try {
      await api.logWorkout({
        planId: plan._id || plan.id,
        date: selectedDateISO,
        status: WorkoutLogStatus.COMPLETED,
        source: WorkoutLogSource.PLAN,
        exercises: draftsToSave.map((ex) => ({
          exerciseId: ex.exerciseId,
          exerciseName: ex.name,
          sets: ex.sets.map((s) => ({
            setNumber: s.setNumber,
            targetReps: s.targetReps,
            ...(s.actualWeightKg ? { actualWeightKg: Number(s.actualWeightKg) } : {}),
            ...(s.actualReps ? { actualReps: Number(s.actualReps) } : {}),
            isCompleted: s.isCompleted,
          })),
        })),
        notes: `Felt ${feeling}/5${workoutNote.trim() ? ` — ${workoutNote.trim()}` : ''}`,
      });
      toast.success('Workout logged! Streaks and personal records updated.');
      setView('hub');
      await loadWorkout();
    } catch (err: any) {
      toast.error(err.message || 'Could not save workout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipWorkout = async () => {
    if (!plan?._id && !plan?.id) return;
    setSubmitting(true);
    try {
      await api.logWorkout({
        planId: plan._id || plan.id,
        date: selectedDateISO,
        status: WorkoutLogStatus.SKIPPED,
        exercises: [],
        skipReason: skipReason.trim() || 'Skipped',
      });
      toast.success('Workout marked as skipped.');
      setSkipDialogOpen(false);
      setSkipReason('');
      setView('hub');
      await loadWorkout();
    } catch (err: any) {
      toast.error(err.message || 'Could not skip workout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.logWorkout({
        date: todayISO,
        status: WorkoutLogStatus.COMPLETED,
        source: WorkoutLogSource.QUICK,
        title: quickTitle.trim() || 'Quick Workout',
        category: quickCategory,
        durationMinutes: Math.max(1, Number(quickDuration) || 30),
        caloriesBurned: Math.max(0, Number(quickCalories) || 0),
        exercises: quickExercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          exerciseName: ex.name,
          sets: Array.from({ length: Math.max(1, Number(ex.sets) || 1) }, (_, idx) => ({
            setNumber: idx + 1,
            targetReps: Number(ex.reps) || 10,
            actualReps: Number(ex.reps) || 10,
            ...(ex.weightKg ? { actualWeightKg: Number(ex.weightKg) } : {}),
            isCompleted: true,
          })),
        })),
        ...(quickNotes.trim() ? { notes: quickNotes.trim() } : {}),
      });
      toast.success(`Logged "${quickTitle.trim() || 'Quick Workout'}" (+${quickDuration} min)`);
      setQuickNotes('');
      setQuickExercises([]);
      setView('hub');
      await loadWorkout();
    } catch (err: any) {
      toast.error(err.message || 'Could not save quick workout');
    } finally {
      setSubmitting(false);
    }
  };

  const isPersonalPlan = activeSource === 'self';
  const planId = plan?._id || plan?.id;
  const activeDay = plan?.days?.[selectedDayIdx];
  const infoEx = infoExIdx !== null ? exerciseDrafts[infoExIdx] : null;

  // Render Screen 2: Workout Overview
  if (view === 'overview' && plan && activeDay) {
    return (
      <>
        <WorkoutOverviewView
          plan={plan}
          day={activeDay}
          dateLabel={selectedDateLabel}
          exercises={exerciseDrafts}
          overloadSuggestions={overloadSuggestions}
          isPersonalPlan={isPersonalPlan}
          onBack={() => setView('hub')}
          onStart={(idx = 0, skipIntro = false) => {
            setPlayerInitIdx(idx);
            setPlayerInitStage(skipIntro ? 'active' : 'intro');
            setView('player');
          }}
          onQuickMarkDone={() => {
            const completed = exerciseDrafts.map((ex) => ({
              ...ex,
              sets: ex.sets.map((s) => ({ ...s, isCompleted: true })),
            }));
            setExerciseDrafts(completed);
            void handleFinishWorkout(completed);
          }}
          onOpenVideo={setActiveVideo}
          onExerciseMore={(idx) => setInfoExIdx(idx)}
        />
        {renderModals()}
      </>
    );
  }

  // Render Screens 3 & 4: Guided Active Player
  if (view === 'player' && plan && activeDay) {
    return (
      <>
        <ActiveWorkoutPlayer
          planName={plan.name || 'Workout'}
          dayName={activeDay.dayName || 'Today’s Workout'}
          exercises={exerciseDrafts}
          overloadSuggestions={overloadSuggestions}
          exerciseLibrary={exerciseLibrary}
          initialStage={playerInitStage}
          initialExerciseIdx={playerInitIdx}
          feeling={feeling}
          workoutNote={workoutNote}
          submitting={submitting}
          onFeelingChange={setFeeling}
          onNoteChange={setWorkoutNote}
          onToggleSet={toggleSet}
          onUpdateSetField={updateSetField}
          onSwapExercise={handleSwapExercise}
          onApplyLevel={handleApplyLevel}
          onExerciseCreated={(created) => setExerciseLibrary((prev) => [created, ...prev])}
          onOpenVideo={setActiveVideo}
          onOpenSkip={() => setSkipDialogOpen(true)}
          onFinish={() => void handleFinishWorkout()}
          onBack={() => setView('overview')}
        />
        {renderModals()}
      </>
    );
  }

  // Render Quick Ad-Hoc Workout Logger
  if (view === 'quick') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            title="Back to Workout Plan"
            onClick={() => setView('hub')}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-foreground">
            Quick Workout Log
          </h1>
        </div>

        <form
          onSubmit={handleQuickLogSubmit}
          className="space-y-4 rounded-[26px] bg-white p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold">Session Title</Label>
              <Input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="e.g., Evening Jog or Upper Body"
                className="rounded-xl"
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">Category</Label>
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value as WorkoutCategory)}
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {Object.values(WorkoutCategory).map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Minutes</Label>
                <Input
                  type="number"
                  min="1"
                  value={quickDuration}
                  onChange={(e) => setQuickDuration(e.target.value)}
                  className="rounded-xl tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Calories</Label>
                <Input
                  type="number"
                  min="0"
                  value={quickCalories}
                  onChange={(e) => setQuickCalories(e.target.value)}
                  className="rounded-xl tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-bold">Exercises (optional)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[38px] rounded-full sm:min-h-0"
                onClick={() => setQuickPickerOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Add Exercise
              </Button>
            </div>
            {quickExercises.map((ex, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 items-center gap-2 rounded-xl border bg-slate-50 p-2.5 sm:p-2 dark:bg-muted/30"
              >
                <div className="col-span-12 truncate text-xs font-semibold sm:col-span-5">{ex.name}</div>
                <Input
                  className="col-span-4 h-10 rounded-lg bg-white text-sm tabular-nums sm:col-span-2 sm:h-8 sm:text-xs dark:bg-card"
                  placeholder="Sets"
                  value={ex.sets}
                  onChange={(e) =>
                    setQuickExercises((p) =>
                      p.map((it, i) => (i === idx ? { ...it, sets: e.target.value } : it))
                    )
                  }
                />
                <Input
                  className="col-span-4 h-10 rounded-lg bg-white text-sm tabular-nums sm:col-span-2 sm:h-8 sm:text-xs dark:bg-card"
                  placeholder="Reps"
                  value={ex.reps}
                  onChange={(e) =>
                    setQuickExercises((p) =>
                      p.map((it, i) => (i === idx ? { ...it, reps: e.target.value } : it))
                    )
                  }
                />
                <Input
                  className="col-span-4 h-10 rounded-lg bg-white text-sm tabular-nums sm:col-span-3 sm:h-8 sm:text-xs dark:bg-card"
                  placeholder="kg"
                  value={ex.weightKg}
                  onChange={(e) =>
                    setQuickExercises((p) =>
                      p.map((it, i) => (i === idx ? { ...it, weightKg: e.target.value } : it))
                    )
                  }
                />
              </div>
            ))}
          </div>

          <Textarea
            rows={2}
            placeholder="Session notes (optional)..."
            value={quickNotes}
            onChange={(e) => setQuickNotes(e.target.value)}
            className="rounded-xl"
          />
          <Button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
          >
            {submitting ? 'Saving...' : 'Save Quick Workout'}
          </Button>
        </form>

        <ExercisePickerModal
          open={quickPickerOpen}
          onOpenChange={setQuickPickerOpen}
          exercises={exerciseLibrary}
          mode="self"
          onExerciseCreated={(created) => setExerciseLibrary((prev) => [created, ...prev])}
          onAddExercises={(selected) =>
            setQuickExercises((prev) => [
              ...prev,
              ...selected.map((s) => ({
                exerciseId: String(s._id || s.id || s.name),
                name: s.name,
                sets: '3',
                reps: '10',
                weightKg: '',
              })),
            ])
          }
        />
      </div>
    );
  }

  function renderModals() {
    return (
      <>
        {/* Skip Workout Modal */}
        <Dialog open={skipDialogOpen} onOpenChange={setSkipDialogOpen}>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>Skip Workout</DialogTitle>
              <DialogDescription>
                Add a short reason so your weekly history stays accurate.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              placeholder="e.g., Soreness, travelling, low sleep..."
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              className="rounded-xl"
            />
            <DialogFooter>
              <Button variant="outline" className="rounded-full" onClick={() => setSkipDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="rounded-full"
                onClick={handleSkipWorkout}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Mark Skipped'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Exercise Info / Video Modal */}
        <Dialog open={infoExIdx !== null} onOpenChange={(o) => !o && setInfoExIdx(null)}>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>{infoEx?.name}</DialogTitle>
              <DialogDescription className="capitalize">
                {infoEx?.muscleGroup?.replace('_', ' ')} · {infoEx?.equipment || 'Bodyweight'}
              </DialogDescription>
            </DialogHeader>
            {infoEx && (
              <div className="space-y-3 text-sm">
                {infoEx.notes && (
                  <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900 dark:bg-blue-500/10 dark:text-blue-200">
                    <strong>Coach note: </strong>
                    {infoEx.notes}
                  </p>
                )}
                {infoEx.instructions && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {infoEx.instructions}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  {infoEx.videos.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        setActiveVideo(infoEx.videos[0]);
                        setInfoExIdx(null);
                      }}
                    >
                      <Play className="h-3.5 w-3.5" /> Watch Demo
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="rounded-full bg-[#4ea854] hover:bg-[#429248]"
                    onClick={() => {
                      const idx = infoExIdx ?? 0;
                      setInfoExIdx(null);
                      setPlayerInitIdx(idx);
                      setPlayerInitStage('active');
                      setView('player');
                    }}
                  >
                    Open in player
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Video Player Modal */}
        <Dialog open={Boolean(activeVideo)} onOpenChange={(o) => !o && setActiveVideo(null)}>
          <DialogContent className="max-w-2xl rounded-3xl">
            <DialogHeader>
              <DialogTitle>{activeVideo?.title || 'Exercise Demo'}</DialogTitle>
              <DialogDescription>
                {activeVideo?.provider === 'youtube' ? 'YouTube Demo Video' : 'Coaching Video'}
              </DialogDescription>
            </DialogHeader>
            {activeVideo && (
              <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
                {activeVideo.provider === 'youtube' && activeVideo.embedUrl ? (
                  <iframe
                    src={activeVideo.embedUrl}
                    title={activeVideo.title || 'Workout video'}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={activeVideo.url}
                    poster={activeVideo.thumbnailUrl}
                    controls
                    playsInline
                    className="h-full w-full"
                  />
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // SCREEN 1: Workout Plan Hub
  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Workout plan
          </h1>
          {(coachPlan || personalPlan) && (
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs dark:border-border dark:bg-card">
              {coachPlan && (
                <button
                  type="button"
                  title="View your coach-assigned workout routine"
                  onClick={() => setSource('trainer')}
                  className={cn(
                    'min-h-[36px] rounded-full px-3.5 py-1.5 font-semibold transition-colors sm:min-h-0 sm:px-3 sm:py-1',
                    activeSource === 'trainer'
                      ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                      : 'text-slate-600 dark:text-muted-foreground'
                  )}
                >
                  Coach
                </button>
              )}
              {personalPlan && (
                <button
                  type="button"
                  title="View and edit your personal workout routine"
                  onClick={() => setSource('self')}
                  className={cn(
                    'min-h-[36px] rounded-full px-3.5 py-1.5 font-semibold transition-colors sm:min-h-0 sm:px-3 sm:py-1',
                    activeSource === 'self'
                      ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                      : 'text-slate-600 dark:text-muted-foreground'
                  )}
                >
                  My Plan
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            title="Log a quick ad-hoc workout (walk, run, yoga, gym) without modifying your routine"
            onClick={() => setView('quick')}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Plus className="h-3.5 w-3.5 text-[#4ea854]" />
            Quick log
          </button>
          <Link
            href={
              isPersonalPlan && planId
                ? `/client/plans/${planId}/edit?type=workout`
                : '/client/plans/new?tab=workout'
            }
            title={
              isPersonalPlan
                ? 'Edit exercises, sets, reps, and days in your active routine'
                : 'Build a personal customizable workout routine'
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5 text-[#4ea854]" />
            Edit routine
          </Link>
          <Link
            href="/client/plans/new?tab=workout"
            title="Browse starter Strength, HIIT, Yoga & Cardio programs or generate a new routine"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#4ea854]" />
            Pick new routine
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-60 w-full rounded-[26px]" />
            <Skeleton className="h-44 w-full rounded-[26px]" />
          </div>
          <Skeleton className="h-96 w-full rounded-[26px] lg:col-span-6" />
        </div>
      ) : !plan ? (
        <div className="flex flex-col items-center justify-center rounded-[28px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Dumbbell className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-foreground">
            No workout routine active yet
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-muted-foreground">
            Start a ready-made Strength, HIIT, Yoga, or Cardio program in one click, or generate a
            weekly routine built around your favorite movements.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/client/plans/new?tab=workout"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#4ea854] px-7 text-sm font-bold text-white shadow-sm hover:bg-[#429248]"
            >
              <Play className="h-4 w-4 fill-white" />
              Pick a routine
            </Link>
            <button
              type="button"
              onClick={() => setView('quick')}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 px-6 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground"
            >
              Log quick workout
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Today Hero Card + Routine Summary Card */}
          <div className="space-y-5 lg:col-span-6">
            {/* TODAY Hero Banner */}
            <div className="relative overflow-hidden rounded-[26px] shadow-[0_12px_28px_-12px_rgba(15,23,42,0.2)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getWorkoutHeroImage(todayEntry.isRest)}
                alt={todayEntry.isRest ? 'Rest day recovery stretch' : todayEntry.planDay?.dayName}
                className="absolute inset-0 h-full w-full object-cover object-right"
              />
              <div
                className={cn(
                  'absolute inset-0',
                  todayEntry.isRest
                    ? 'bg-gradient-to-r from-[#58657a]/90 via-[#58657a]/50 to-transparent'
                    : 'bg-gradient-to-r from-[#1e6ae1]/95 via-[#1857c0]/65 to-transparent'
                )}
              />
              <div className="relative flex min-h-[14rem] flex-col justify-end p-5 text-white sm:min-h-[16rem] sm:p-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                  TODAY
                </span>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {todayEntry.isRest ? 'Rest day' : todayEntry.planDay?.dayName}
                </h2>
                {!todayEntry.isRest && todayEntry.idx !== null && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = todayEntry.idx ?? 0;
                        setSelectedDayIdx(idx);
                        setSelectedDateISO(todayISO);
                        setSelectedDateLabel('TODAY');
                        setExerciseDrafts(buildDraftsForDay(todayEntry.planDay, todayLog));
                        setPlayerInitIdx(0);
                        setPlayerInitStage('intro');
                        setView('player');
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#4ea854] px-5 text-xs font-bold text-white shadow hover:bg-[#429248]"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      {todayEntry.log?.status === WorkoutLogStatus.COMPLETED
                        ? 'Review / Redo'
                        : 'Start workout'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDayOverview(todayObj, todayEntry.idx ?? 0)}
                      className="inline-flex h-10 items-center rounded-full bg-white/20 px-4 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/30"
                    >
                      Overview
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Routine Summary Card */}
            <div className="space-y-4 rounded-[26px] bg-white p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                {plan.name}
              </h3>

              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-3 text-center sm:px-3 sm:py-3.5 dark:bg-muted/40">
                  <div className="text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl dark:text-foreground">
                    {trainingDays.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">days / week</div>
                </div>
                <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-3 text-center sm:px-3 sm:py-3.5 dark:bg-muted/40">
                  <div className="whitespace-nowrap text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl dark:text-foreground">
                    {avgMinutesRange}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">min / day</div>
                </div>
                <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-3 text-center sm:px-3 sm:py-3.5 dark:bg-muted/40">
                  <div className="text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl dark:text-foreground">
                    {getWeeksInPlan(plan)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">weeks in</div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                {plan.description ||
                  plan.goal ||
                  'Consistent sessions build lasting strength and endurance. Tap any scheduled day to preview exercises or start.'}
              </p>
            </div>
          </div>

          {/* Right Column: Schedule Card */}
          <div className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 lg:col-span-6 dark:bg-card">
            {/* Schedule Header + Week Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                Schedule
              </h3>
              <div className="inline-flex w-full justify-between rounded-full bg-slate-100 p-0.5 text-[11px] font-semibold sm:w-auto sm:justify-start dark:bg-muted">
                {([
                  { key: -1, label: 'Last week' },
                  { key: 0, label: 'This week' },
                  { key: 1, label: 'Next week' },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setWeekOffset(tab.key)}
                    className={cn(
                      'flex-1 whitespace-nowrap rounded-full px-2 py-2 text-center transition-all sm:flex-none sm:px-3 sm:py-1',
                      weekOffset === tab.key
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground'
                        : 'text-slate-500 hover:text-slate-800 dark:text-muted-foreground'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Weekly Progress Strip */}
            <div className="flex flex-col gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between dark:bg-muted/40">
              <span className="text-slate-600 dark:text-muted-foreground">
                <strong className="font-bold text-slate-900 tabular-nums dark:text-foreground">
                  {completedThisWeek} of {scheduledWorkoutsThisWeek.length}
                </strong>{' '}
                workouts done{' '}
                {weekOffset === -1 ? 'last week' : weekOffset === 1 ? 'next week' : 'this week'}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {scheduledWorkoutsThisWeek.map((s) => (
                  <span
                    key={s.iso}
                    className={cn(
                      'h-1.5 w-3.5 rounded-full transition-colors sm:w-4',
                      s.log?.status === WorkoutLogStatus.COMPLETED
                        ? 'bg-[#4ea854]'
                        : s.log?.status === WorkoutLogStatus.SKIPPED
                          ? 'bg-rose-300'
                          : 'bg-slate-200 dark:bg-muted'
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Vertical 7-Day Schedule List */}
            <div className="space-y-1">
              {weekSchedule.map((entry) => {
                const weekdayShort = entry.date
                  .toLocaleDateString('en-US', { weekday: 'short' })
                  .toUpperCase();
                const dayNum = entry.date.getDate();
                const status = entry.log?.status;

                return (
                  <div
                    key={entry.iso}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors',
                      entry.isToday
                        ? 'bg-emerald-50/90 dark:bg-emerald-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-muted/40'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex w-9 shrink-0 flex-col items-center leading-tight">
                        <span
                          className={cn(
                            'text-[10px] font-bold uppercase tracking-wider',
                            entry.isToday ? 'text-[#2e7d32] dark:text-emerald-400' : 'text-slate-400'
                          )}
                        >
                          {weekdayShort}
                        </span>
                        <span
                          className={cn(
                            'text-base font-extrabold tabular-nums',
                            entry.isToday ? 'text-[#2e7d32] dark:text-emerald-400' : 'text-slate-800 dark:text-foreground'
                          )}
                        >
                          {dayNum}
                        </span>
                      </div>

                      {entry.isRest ? (
                        <span className="text-sm font-medium text-slate-500 dark:text-muted-foreground">
                          Rest day
                        </span>
                      ) : (
                        <button
                          type="button"
                          title={`Open overview for ${entry.planDay?.dayName}`}
                          onClick={() => openDayOverview(entry.date, entry.dayIdx ?? 0)}
                          className="inline-flex min-h-[36px] items-center truncate text-left text-sm font-bold text-slate-900 hover:text-blue-600 sm:min-h-0 dark:text-foreground"
                        >
                          {entry.planDay?.dayName}
                        </button>
                      )}
                    </div>

                    <div className="shrink-0">
                      {entry.isRest ? (
                        <SleepZzIcon className="pr-1 text-sm" />
                      ) : status === WorkoutLogStatus.COMPLETED ? (
                        <button
                          type="button"
                          onClick={() => openDayOverview(entry.date, entry.dayIdx ?? 0)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-[#2e7d32] sm:min-h-0 sm:px-2.5 sm:py-0.5 dark:bg-emerald-500/20 dark:text-emerald-300"
                        >
                          <Check className="h-3 w-3" /> Done
                        </button>
                      ) : status === WorkoutLogStatus.SKIPPED ? (
                        <button
                          type="button"
                          onClick={() => openDayOverview(entry.date, entry.dayIdx ?? 0)}
                          className="inline-flex min-h-[36px] items-center px-1 text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-slate-800 sm:min-h-0"
                        >
                          Skipped
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openDayOverview(entry.date, entry.dayIdx ?? 0)}
                          className="inline-flex min-h-[36px] items-center px-1 text-xs font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-600 sm:min-h-0 dark:text-muted-foreground"
                        >
                          {entry.isToday ? 'Start' : 'Preview'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {renderModals()}
    </div>
  );
}
