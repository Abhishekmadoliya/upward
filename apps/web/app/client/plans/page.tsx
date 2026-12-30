'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  Droplets,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type TabKey = 'my-workouts' | 'my-diets' | 'programs' | 'diet-programs';

function sumMealsKcal(meals: any[]): number {
  return (meals || []).reduce(
    (s: number, m: any) =>
      s +
      (m.items || []).reduce(
        (acc: number, it: any) => acc + (Number(it.cachedCalories) || 0),
        0
      ),
    0
  );
}

function getDietStats(plan: any) {
  const days = Array.isArray(plan?.days) ? plan.days : [];
  if (days.length > 0) {
    const avg = Math.round(
      days.reduce((s: number, d: any) => s + sumMealsKcal(d.meals || []), 0) / days.length
    );
    return { isWeekly: true, dayCount: days.length, kcal: avg || plan.targetCalories || 0 };
  }
  return {
    isWeekly: false,
    dayCount: 1,
    kcal: Math.round(sumMealsKcal(plan?.meals || [])) || plan.targetCalories || 0,
  };
}

export default function ClientPlansPage() {
  const api = useApiClient();
  const [activeTab, setActiveTab] = useState<TabKey>('my-workouts');
  const [loading, setLoading] = useState(true);
  const [myWorkouts, setMyWorkouts] = useState<any[]>([]);
  const [myDiets, setMyDiets] = useState<any[]>([]);
  const [workoutPrograms, setWorkoutPrograms] = useState<any[]>([]);
  const [dietPrograms, setDietPrograms] = useState<any[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
    type: 'workout' | 'diet';
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mw, md, wp, dp] = await Promise.allSettled([
        api.getMyWorkoutPlans(),
        api.getMyDietPlans(),
        api.getWorkoutPrograms(),
        api.getDietPrograms(),
      ]);
      if (mw.status === 'fulfilled') setMyWorkouts(mw.value.data || []);
      if (md.status === 'fulfilled') setMyDiets(md.value.data || []);
      if (wp.status === 'fulfilled') setWorkoutPrograms(wp.value.data || []);
      if (dp.status === 'fulfilled') setDietPrograms(dp.value.data || []);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleActivate = async (id: string, type: 'workout' | 'diet') => {
    try {
      if (type === 'workout') await api.activateMyWorkoutPlan(id);
      else await api.activateMyDietPlan(id);
      toast.success(`Personal ${type} plan set as active`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message || 'Could not activate plan');
    }
  };

  const handleCloneProgram = async (id: string, name: string, type: 'workout' | 'diet') => {
    try {
      if (type === 'workout') await api.cloneWorkoutProgram(id);
      else await api.cloneDietProgram(id);
      toast.success(`"${name}" added to your personal plans & activated`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message || 'Could not clone starter program');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'workout') await api.deleteMyWorkoutPlan(deleteTarget.id);
      else await api.deleteMyDietPlan(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message || 'Could not delete plan');
    } finally {
      setDeleting(false);
    }
  };

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'my-workouts', label: 'My Workouts', count: myWorkouts.length },
    { key: 'my-diets', label: 'My Diets', count: myDiets.length },
    { key: 'programs', label: 'Starter Workouts', count: workoutPrograms.length },
    { key: 'diet-programs', label: 'Starter Diets', count: dietPrograms.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Personal routines &amp; ready-made starter templates
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Plans
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-full"
            title="Generate or build a daily/weekly personal meal plan"
          >
            <Link href="/client/plans/new?tab=diet">
              <Utensils className="h-3.5 w-3.5 text-[#4ea854]" />
              New meal plan
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]"
            title="Pick a starter routine or create a custom workout plan"
          >
            <Link href="/client/plans/new?tab=workout">
              <Plus className="h-4 w-4" />
              New workout
            </Link>
          </Button>
        </div>
      </div>

      {/* Scrollable Pill Tab Bar */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:min-h-0',
              activeTab === t.key
                ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
            )}
          >
            <span>{t.label}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                activeTab === t.key
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground'
              )}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-60 w-full rounded-[24px]" />
          ))}
        </div>
      ) : activeTab === 'my-workouts' ? (
        myWorkouts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[26px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Dumbbell className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-foreground">
              No personal workout plans yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Build a custom weekly routine or start a ready-made program in one tap.
            </p>
            <Button asChild size="sm" className="mt-5 rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]">
              <Link href="/client/plans/new?tab=workout">Build workout plan</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {myWorkouts.map((plan) => {
              const id = plan._id || plan.id;
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:bg-card"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-gradient-to-r from-[#1e6ae1] to-[#11429a]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/workout-active-hero.jpg"
                      alt={plan.name}
                      className="h-full w-full object-cover object-right opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#1e6ae1]/95 via-[#1857c0]/70 to-transparent" />
                    <div className="absolute inset-0 flex flex-col justify-between p-4 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-sm',
                            plan.isActive ? 'bg-[#4ea854] text-white' : 'bg-white/20 text-white'
                          )}
                        >
                          {plan.isActive ? 'Active' : 'Saved'}
                        </span>
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tabular-nums backdrop-blur-sm">
                          {plan.days?.length || 0} day(s)
                        </span>
                      </div>
                      <h3 className="line-clamp-1 text-base font-extrabold">{plan.name}</h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <p className="line-clamp-2 text-xs text-slate-500 dark:text-muted-foreground">
                      {plan.description || plan.goal || 'Personal workout routine'}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-border">
                      <div className="flex items-center gap-1.5 sm:gap-1">
                        <Button asChild variant="ghost" size="icon" className="h-10 w-10 rounded-full sm:h-8 sm:w-8" title="Edit plan">
                          <Link href={`/client/plans/${id}/edit?type=workout`}>
                            <Pencil className="h-4 w-4 text-slate-600 dark:text-muted-foreground" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 rounded-full sm:h-8 sm:w-8"
                          title="Delete plan"
                          onClick={() => setDeleteTarget({ id, name: plan.name, type: 'workout' })}
                        >
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                      {!plan.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => handleActivate(id, 'workout')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#4ea854]" />
                          Set Active
                        </Button>
                      ) : (
                        <Button asChild size="sm" className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]">
                          <Link href="/client/workout">
                            <Play className="h-3 w-3 fill-white" /> Open
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'my-diets' ? (
        myDiets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[26px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
              <Utensils className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-foreground">
              No personal meal plans yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Generate a 7-day plan visually or build your own custom schedule manually.
            </p>
            <Button asChild size="sm" className="mt-5 rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]">
              <Link href="/client/plans/new?tab=diet">Create meal plan</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {myDiets.map((plan) => {
              const id = plan._id || plan.id;
              const stats = getDietStats(plan);
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:bg-card"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/meal-lunch.jpg"
                      alt={plan.name}
                      className="h-full w-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-transparent" />
                    <div className="absolute inset-0 flex flex-col justify-between p-4 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                            plan.isActive ? 'bg-[#4ea854] text-white' : 'bg-white/25 text-white backdrop-blur-sm'
                          )}
                        >
                          {plan.isActive ? 'Active' : 'Saved'}
                        </span>
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-bold tabular-nums backdrop-blur-sm">
                          {stats.isWeekly ? `Weekly · ${stats.dayCount}d` : `${plan.meals?.length || 0} meals`}
                        </span>
                      </div>
                      <h3 className="line-clamp-1 text-base font-extrabold">{plan.name}</h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold tabular-nums">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-muted dark:text-foreground">
                        {stats.kcal} kcal{stats.isWeekly ? '/d' : ''}
                      </span>
                      {plan.targetProteinG && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[#2e7d32] dark:bg-emerald-500/15 dark:text-emerald-300">
                          {plan.targetProteinG}g P
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                        <Droplets className="h-3 w-3" /> {plan.waterGoalMl || 2500}ml
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-border">
                      <div className="flex items-center gap-1.5 sm:gap-1">
                        <Button asChild variant="ghost" size="icon" className="h-10 w-10 rounded-full sm:h-8 sm:w-8" title="Edit plan">
                          <Link href={`/client/plans/${id}/edit?type=diet`}>
                            <Pencil className="h-4 w-4 text-slate-600 dark:text-muted-foreground" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 rounded-full sm:h-8 sm:w-8"
                          title="Delete plan"
                          onClick={() => setDeleteTarget({ id, name: plan.name, type: 'diet' })}
                        >
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                      {!plan.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => handleActivate(id, 'diet')}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#4ea854]" />
                          Set Active
                        </Button>
                      ) : (
                        <Button asChild size="sm" className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]">
                          <Link href="/client/diet">Open</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'programs' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {workoutPrograms.map((prog) => {
            const id = prog._id || prog.id;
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
                  <div className="relative flex min-h-[8rem] flex-col justify-end p-4 text-white">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold capitalize backdrop-blur-sm">
                        <Sparkles className="h-2.5 w-2.5" /> {prog.category || 'strength'}
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold capitalize backdrop-blur-sm">
                        {prog.level || 'beginner'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold">{prog.name}</h3>
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold tabular-nums text-slate-600 dark:text-muted-foreground">
                      {prog.days?.length || 0} days · {prog.durationWeeks || 6} weeks
                    </p>
                    <p className="line-clamp-2 text-xs text-slate-500 dark:text-muted-foreground">
                      {prog.description || prog.goal}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="w-full rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
                    onClick={() => handleCloneProgram(id, prog.name, 'workout')}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Use this program
                  </Button>
                </div>
              </div>
            );
          })}
          {workoutPrograms.length === 0 && (
            <p className="text-sm text-slate-500">No starter workout programs available yet.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {dietPrograms.map((prog) => {
            const id = prog._id || prog.id;
            return (
              <div
                key={id}
                className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:bg-card"
              >
                <div className="relative overflow-hidden bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/meal-dinner.jpg"
                    alt={prog.name}
                    className="absolute inset-0 h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent" />
                  <div className="relative flex min-h-[8rem] flex-col justify-end p-4 text-white">
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold tabular-nums">
                      <span className="rounded-full bg-[#4ea854] px-2.5 py-0.5">
                        {prog.targetCalories || 1800} kcal
                      </span>
                      {prog.targetProteinG && (
                        <span className="rounded-full bg-white/25 px-2.5 py-0.5 backdrop-blur-sm">
                          {prog.targetProteinG}g P
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-lg font-extrabold">{prog.name}</h3>
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <p className="text-xs text-slate-500 dark:text-muted-foreground">
                    {prog.meals?.length || 0} meals · Water goal: {prog.waterGoalMl || 2500} ml/day
                  </p>
                  <Button
                    size="sm"
                    className="w-full rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
                    onClick={() => handleCloneProgram(id, prog.name, 'diet')}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Use this diet plan
                  </Button>
                </div>
              </div>
            );
          })}
          {dietPrograms.length === 0 && (
            <p className="text-sm text-slate-500">No starter diet plans available yet.</p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete personal ${deleteTarget?.type || ''} plan`}
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
