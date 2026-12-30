'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { WorkoutPlanEditor } from '@/components/plans/WorkoutPlanEditor';
import { DietPlanEditor } from '@/components/plans/DietPlanEditor';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditPlanPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const api = useApiClient();
  const planType = searchParams.get('type') === 'diet' ? 'diet' : 'workout';

  const [loading, setLoading] = useState(true);
  const [loadedPlan, setLoadedPlan] = useState<any>(null);
  const [planTitle, setPlanTitle] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const request =
      planType === 'workout'
        ? api.getWorkoutPlan(params.id)
        : api.getDietPlan(params.id);

    request
      .then((res) => {
        if (cancelled) return;
        const plan = res.data as any;
        setLoadedPlan(plan);
        setPlanTitle(plan?.name || '');
      })
      .catch((err: any) => {
        if (!cancelled) toast.error(err.message || `Could not load ${planType} plan`);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [api, params.id, planType]);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-xs text-muted-foreground">
        <Link href="/plans">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Plans
        </Link>
      </Button>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : planType === 'workout' ? (
        <WorkoutPlanEditor
          planId={params.id}
          initialPlan={loadedPlan}
          onPlanNameLoaded={setPlanTitle}
        />
      ) : (
        <DietPlanEditor
          planId={params.id}
          initialPlan={loadedPlan}
          onPlanNameLoaded={setPlanTitle}
        />
      )}
    </div>
  );
}
