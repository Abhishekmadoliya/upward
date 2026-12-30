'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Clock,
  Dumbbell,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import {
  estimateSessionMinutesRange,
  getExerciseThumbUrl,
} from '@/components/workout/workout-visuals';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface VisualWorkoutCreatorProps {
  onBack?: () => void;
  onCreated?: () => void;
  onSwitchToManual?: () => void;
}

const WEEKDAY_SCHEDULES: Record<number, number[]> = {
  1: [1],
  2: [2, 5],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
};

const GOAL_OPTIONS = [
  'Strength & Muscle',
  'Fat Loss & Conditioning',
  'Full Body Tone',
  'Mobility & Yoga',
];

export function VisualWorkoutCreator({
  onBack,
  onCreated,
  onSwitchToManual,
}: VisualWorkoutCreatorProps) {
  const api = useApiClient();
  const [loading, setLoading] = useState(true);
  const [programs, setPrograms] = useState<any[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // Quick routine generator state
  const [daysPerWeek, setDaysPerWeek] = useState<number>(3);
  const [goal, setGoal] = useState<string>('Strength & Muscle');
  const [selectedExIds, setSelectedExIds] = useState<string[]>([]);
  const [muscleFilter, setMuscleFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([api.getWorkoutPrograms(), api.getExercises({ limit: 100 })])
      .then(([progRes, exRes]) => {
        if (!active) return;
        if (progRes.status === 'fulfilled') setPrograms(progRes.value.data || []);
        if (exRes.status === 'fulfilled') setExercises(exRes.value.data || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  const muscleOptions = useMemo(() => {
    const set = new Set<string>();
    exercises.forEach((ex) => {
      if (ex.muscleGroup) set.add(String(ex.muscleGroup));
    });
    return ['all', ...Array.from(set)];
  }, [exercises]);

  const filteredExercises = useMemo(() => {
    if (muscleFilter === 'all') return exercises;
    return exercises.filter((ex) => String(ex.muscleGroup) === muscleFilter);
  }, [exercises, muscleFilter]);

  const toggleExercise = (id: string) => {
    setSelectedExIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 12) {
        toast.info('Pick up to 12 favorite movements for your starter routine.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleUseStarter = async (prog: any) => {
    const id = prog._id || prog.id;
    if (!id) return;
    setCloningId(id);
    try {
      await api.cloneWorkoutProgram(id);
      toast.success(`"${prog.name}" is now your active workout routine!`);
      onCreated?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not start starter routine');
    } finally {
      setCloningId(null);
    }
  };

  const handleGenerateRoutine = async () => {
    if (exercises.length === 0) {
      toast.error('No exercises available yet.');
      return;
    }
    setGenerating(true);
    try {
      const picked = exercises.filter((e) => selectedExIds.includes(String(e._id || e.id)));
      const pool = picked.length >= 3 ? picked : [...picked, ...exercises.filter((e) => !selectedExIds.includes(String(e._id || e.id)))].slice(0, Math.max(6, daysPerWeek * 3));
      const schedule = WEEKDAY_SCHEDULES[daysPerWeek] || [1, 3, 5];
      const labels = ['Circuit A', 'Circuit B', 'Circuit C', 'Upper Power', 'Lower Power', 'Conditioning'];

      const days = schedule.map((dow, dayIdx) => {
        const chunkSize = Math.max(3, Math.min(5, Math.ceil(pool.length / Math.min(schedule.length, 3))));
        const start = (dayIdx * 2) % pool.length;
        const chosen: any[] = [];
        for (let k = 0; k < Math.min(chunkSize, pool.length); k++) {
          chosen.push(pool[(start + k) % pool.length]);
        }
        return {
          dayOfWeek: dow,
          dayName: `Full Body ${labels[dayIdx] || `Day ${dayIdx + 1}`}`,
          isRestDay: false,
          exercises: chosen.map((ex) => ({
            exerciseId: String(ex._id || ex.id),
            exerciseType: String(ex.name).toLowerCase().includes('plank') ? 'time' : 'reps',
            restSeconds: 60,
            sets: [1, 2, 3].map((sn) => ({
              setNumber: sn,
              targetReps: String(ex.name).toLowerCase().includes('plank') ? 30 : 10,
              targetLabel: String(ex.name).toLowerCase().includes('plank') ? '0:30' : '10 reps',
            })),
          })),
        };
      });

      await api.createMyWorkoutPlan({
        name: `${daysPerWeek}-Day ${goal}`,
        description: `Custom ${daysPerWeek}-day weekly routine built around your favorite movements.`,
        goal,
        level: 'intermediate',
        durationWeeks: 6,
        isTemplate: false,
        days,
      });

      toast.success('Your custom workout routine is ready!');
      onCreated?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not generate workout routine');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="relative space-y-6 pb-36 md:space-y-8 md:pb-24">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between sm:contents">
          {onBack ? (
            <button
              type="button"
              title="Back to Workout Plan"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 sm:order-1 dark:border-border dark:bg-card dark:text-foreground"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="hidden w-10 sm:order-1 sm:block" />
          )}

          {onSwitchToManual ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              title="Open the detailed workout plan builder with supersets, videos, and exact rest intervals"
              onClick={onSwitchToManual}
              className="rounded-full sm:order-3"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Manual</span>
            </Button>
          ) : (
            <div className="hidden w-10 sm:order-3 sm:block" />
          )}
        </div>

        <div className="text-center sm:order-2 sm:flex-1">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-foreground">
            Create your workout routine
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-muted-foreground">
            Generate a 1–6 day plan around your chosen exercises, or switch to Manual for full per-day control
          </p>
        </div>
      </div>

      {/* Section 1: Quick Custom Routine Builder */}
      <section className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-foreground">
            Generate your own routine
          </h2>
          <p className="text-xs text-slate-500 dark:text-muted-foreground">
            Choose your schedule and tap favorite exercises — we&apos;ll arrange your weekly circuits automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-foreground">Days per week</p>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <button
                  key={d}
                  type="button"
                  title={d === 1 ? 'Single-day routine (repeats daily)' : `Train ${d} days per week`}
                  onClick={() => setDaysPerWeek(d)}
                  className={cn(
                    'h-9 min-w-[44px] rounded-full px-3 text-xs font-bold tabular-nums transition-colors',
                    daysPerWeek === d
                      ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-foreground">Primary goal</p>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                    goal === g
                      ? 'bg-emerald-100 text-[#2e7d32] dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Muscle Filter & Horizontal Exercise Cards */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700 dark:text-foreground">
              Optional: Pick favorite exercises ({selectedExIds.length}/12)
            </p>
            <select
              title="Filter exercises by muscle group"
              value={muscleFilter}
              onChange={(e) => setMuscleFilter(e.target.value)}
              className="h-10 rounded-full border border-slate-200 bg-white px-3 text-base font-medium capitalize text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4ea854] sm:h-8 sm:text-xs dark:border-border dark:bg-card dark:text-foreground"
            >
              {muscleOptions.map((mg) => (
                <option key={mg} value={mg}>
                  {mg === 'all' ? 'All muscles' : mg.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="-mx-2 flex gap-3 overflow-x-auto px-2 pb-2">
            {filteredExercises.slice(0, 18).map((ex) => {
              const id = String(ex._id || ex.id);
              const selected = selectedExIds.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  title={`${ex.name} (${ex.muscleGroup || 'General'} · ${ex.equipment || 'Bodyweight'}). Click to ${selected ? 'remove' : 'include'}.`}
                  onClick={() => toggleExercise(id)}
                  className={cn(
                    'group relative flex w-[156px] shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 dark:bg-card',
                    selected
                      ? 'ring-2 ring-[#4ea854] ring-offset-2'
                      : 'ring-1 ring-slate-200 dark:ring-border'
                  )}
                >
                  <div className="relative h-24 w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getExerciseThumbUrl(ex.name, ex.muscleGroup, ex.media ? [ex.media] : [])}
                      alt={ex.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {selected && (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#4ea854] text-white shadow">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-foreground">
                      {ex.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] capitalize text-slate-500">
                      {String(ex.muscleGroup || 'full body').replace('_', ' ')} · {ex.equipment || 'Bodyweight'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Optional Ready-Made Starter Templates */}
      <section className="space-y-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#4ea854]" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-foreground">
              Optional starter templates
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-muted-foreground">
            Prefer a pre-built program? Copy any template as your personal plan and edit it anytime.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-48 w-full rounded-[24px]" />
            <Skeleton className="h-48 w-full rounded-[24px]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {programs.map((prog) => {
              const id = prog._id || prog.id;
              const trainingDays = (prog.days || []).filter((d: any) => !d.isRestDay);
              const estMins = estimateSessionMinutesRange(trainingDays[0]);
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:bg-card"
                >
                  <div className="relative overflow-hidden bg-gradient-to-r from-[#1e6ae1] to-[#11429a]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/workout-active-hero.jpg"
                      alt={prog.name}
                      className="absolute inset-0 h-full w-full object-cover object-right opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#1e6ae1]/95 via-[#1857c0]/70 to-transparent" />
                    <div className="relative flex min-h-[9rem] flex-col justify-end p-4 text-white">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm">
                          {prog.category || 'Strength'}
                        </span>
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold capitalize backdrop-blur-sm">
                          {prog.level || 'Beginner'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-extrabold leading-tight">{prog.name}</h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 tabular-nums dark:text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Dumbbell className="h-3.5 w-3.5 text-blue-600" />
                          {trainingDays.length} days / week
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-blue-600" />
                          {estMins} min / day
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-slate-500 dark:text-muted-foreground">
                        {prog.description || prog.goal}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cloningId === id}
                      onClick={() => handleUseStarter(prog)}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#4ea854] text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#429248] disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      {cloningId === id ? 'Activating...' : 'Start this routine'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Floating Bottom Emerald Generate Pill */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-20 flex justify-center px-4 md:bottom-6">
        <button
          type="button"
          disabled={generating || loading}
          onClick={handleGenerateRoutine}
          title="Generate and activate your custom workout routine"
          className="inline-flex h-12 w-full max-w-[320px] items-center justify-center gap-2 rounded-full bg-[#4ea854] px-5 text-xs font-bold text-white shadow-[0_12px_28px_-8px_rgba(78,168,84,0.65)] transition-all hover:scale-[1.02] hover:bg-[#429248] disabled:opacity-60 sm:w-auto sm:min-w-[240px] sm:px-8 sm:text-sm"
        >
          <Dumbbell className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {generating
              ? 'Creating routine...'
              : selectedExIds.length > 0
                ? `Create routine (${selectedExIds.length} picked)`
                : `Create ${daysPerWeek}-day routine`}
          </span>
        </button>
      </div>
    </div>
  );
}
