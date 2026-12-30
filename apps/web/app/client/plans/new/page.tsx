'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Dumbbell, Sparkles, Utensils } from 'lucide-react';
import { WorkoutPlanEditor } from '@/components/plans/WorkoutPlanEditor';
import { DietPlanEditor } from '@/components/plans/DietPlanEditor';
import { VisualMealGenerator } from '@/components/plans/VisualMealGenerator';
import { VisualWorkoutCreator } from '@/components/workout/VisualWorkoutCreator';
import { cn } from '@/lib/utils';

function ClientNewPlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'workout' ? 'workout' : 'diet';
  const [activeTab, setActiveTab] = useState<'workout' | 'diet'>(initialTab);
  const [dietMode, setDietMode] = useState<'visual' | 'manual'>('visual');
  const [workoutMode, setWorkoutMode] = useState<'visual' | 'manual'>('manual');

  if (activeTab === 'workout' && workoutMode === 'visual') {
    return (
      <VisualWorkoutCreator
        onBack={() => router.push('/client/workout')}
        onCreated={() => router.push('/client/workout')}
        onSwitchToManual={() => setWorkoutMode('manual')}
      />
    );
  }

  if (activeTab === 'diet' && dietMode === 'visual') {
    return (
      <VisualMealGenerator
        onBack={() => router.push('/client/diet')}
        onGenerated={() => router.push('/client/diet')}
        onSwitchToManual={() => setDietMode('manual')}
      />
    );
  }

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Header matching Workout / Meal Plan client aesthetic */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/client/plans"
            title="Back to My Plans"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl dark:text-foreground">
              {activeTab === 'workout' ? 'Create workout plan' : 'Create meal plan'}
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm dark:text-muted-foreground">
              {activeTab === 'workout'
                ? 'Customize every day, exercise, set, target, and rest interval.'
                : 'Build your own daily meal plan. Your trainer-assigned plan (if any) stays untouched.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            activeTab === 'workout' ? setWorkoutMode('visual') : setDietMode('visual')
          }
          title={
            activeTab === 'workout'
              ? 'Switch to quick routine generator & optional starter programs'
              : 'Switch to visual recipe carousel meal generator'
          }
          className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:w-auto dark:border-border dark:bg-card dark:text-foreground"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#4ea854]" />
          {activeTab === 'workout' ? 'Quick Generator / Starters' : 'Use Visual Meal Generator'}
        </button>
      </div>

      {/* Rounded Pill Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('workout')}
          className={cn(
            'inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:min-h-0',
            activeTab === 'workout'
              ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
              : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
          )}
        >
          <Dumbbell className="h-3.5 w-3.5" />
          Workout Plan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('diet')}
          className={cn(
            'inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:min-h-0',
            activeTab === 'diet'
              ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
              : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
          )}
        >
          <Utensils className="h-3.5 w-3.5" />
          Diet Plan (IFCT)
        </button>
      </div>

      {activeTab === 'workout' ? (
        <WorkoutPlanEditor mode="self" />
      ) : (
        <DietPlanEditor mode="self" />
      )}
    </div>
  );
}

export default function ClientNewPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[26px] bg-white p-8 text-sm text-slate-500 shadow-sm dark:bg-card dark:text-muted-foreground">
          Loading builder...
        </div>
      }
    >
      <ClientNewPlanContent />
    </Suspense>
  );
}
