'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { WorkoutPlanEditor } from '@/components/plans/WorkoutPlanEditor';
import { DietPlanEditor } from '@/components/plans/DietPlanEditor';
import { cn } from '@/lib/utils';

export default function NewPlanPage() {
  const [tab, setTab] = useState<'workout' | 'diet'>('workout');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/plans"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Plans
          </Link>

          <div className="inline-flex items-center rounded-lg border bg-card p-1">
            <button
              type="button"
              onClick={() => setTab('workout')}
              className={cn(
                'rounded-md px-4 py-1.5 text-xs font-semibold transition-colors',
                tab === 'workout'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Workout
            </button>
            <button
              type="button"
              onClick={() => setTab('diet')}
              className={cn(
                'rounded-md px-4 py-1.5 text-xs font-semibold transition-colors',
                tab === 'diet'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Diet
            </button>
          </div>
        </div>
      </div>

      {tab === 'workout' ? <WorkoutPlanEditor /> : <DietPlanEditor />}
    </div>
  );
}
