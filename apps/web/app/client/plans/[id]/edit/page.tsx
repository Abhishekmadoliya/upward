'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { WorkoutPlanEditor } from '@/components/plans/WorkoutPlanEditor';
import { DietPlanEditor } from '@/components/plans/DietPlanEditor';
import { Skeleton } from '@/components/ui/skeleton';

function ClientEditPlanContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const api = useApiClient();
  const planType = searchParams.get('type') === 'diet' ? 'diet' : 'workout';

  const [loading, setLoading] = useState(true);
  const [loadedPlan, setLoadedPlan] = useState<any>(null);
  const [planTitle, setPlanTitle] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const req =
      planType === 'workout'
        ? api.getMyWorkoutPlan(params.id)
        : api.getMyDietPlan(params.id);

    req
      .then((res) => {
        if (!active) return;
        setLoadedPlan(res.data);
        setPlanTitle((res.data as any)?.name || '');
      })
      .catch((err: any) => {
        if (active) toast.error(err.message || 'Could not load personal plan');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api, params.id, planType]);

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={planType === 'workout' ? '/client/workout' : '/client/plans'}
            title={planType === 'workout' ? 'Back to Workout Plan' : 'Back to My Plans'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="line-clamp-2 break-words text-xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl dark:text-foreground">
              {planTitle ? `Edit: ${planTitle}` : 'Edit personal plan'}
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm dark:text-muted-foreground">
              {planType === 'workout'
                ? 'Customize your training days, exercises, sets, targets, and notes.'
                : 'Update meals, food portions, and personal daily targets.'}
            </p>
          </div>
        </div>

        <Link
          href="/client/plans"
          className="inline-flex h-10 shrink-0 items-center self-start rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:bg-slate-50 sm:h-9 sm:self-auto dark:border-border dark:bg-card dark:text-muted-foreground"
        >
          All My Plans
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-[26px]" />
          <Skeleton className="h-72 w-full rounded-[26px]" />
        </div>
      ) : planType === 'workout' ? (
        <WorkoutPlanEditor
          mode="self"
          planId={params.id}
          initialPlan={loadedPlan}
          onPlanNameLoaded={setPlanTitle}
        />
      ) : (
        <DietPlanEditor
          mode="self"
          planId={params.id}
          initialPlan={loadedPlan}
          onPlanNameLoaded={setPlanTitle}
        />
      )}
    </div>
  );
}

export default function ClientEditPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-[26px]" />
          <Skeleton className="h-72 w-full rounded-[26px]" />
        </div>
      }
    >
      <ClientEditPlanContent />
    </Suspense>
  );
}
