'use client';

import React from 'react';
import { Info, MoreHorizontal, Repeat, TrendingUp } from 'lucide-react';
import type { OverloadSuggestion } from '@fitpro/shared-types';
import {
  ExerciseDraft,
  getExerciseThumbUrl,
  getTargetSummary,
} from '@/components/workout/workout-visuals';
import { cn } from '@/lib/utils';

interface CircuitExerciseListProps {
  exercises: ExerciseDraft[];
  overloadSuggestions?: Record<string, OverloadSuggestion>;
  headerLabel?: string;
  rounds?: number;
  showLoopArrow?: boolean;
  activeIndex?: number;
  onSelectExercise?: (index: number) => void;
  onMoreClick?: (index: number) => void;
}

export function CircuitExerciseList({
  exercises,
  overloadSuggestions = {},
  headerLabel,
  rounds = 2,
  showLoopArrow = false,
  activeIndex,
  onSelectExercise,
  onMoreClick,
}: CircuitExerciseListProps) {
  if (exercises.length === 0) {
    return (
      <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-muted/40 dark:text-muted-foreground">
        No exercises added to this day yet.
      </div>
    );
  }

  const label =
    headerLabel ||
    (showLoopArrow ? `Circuit · ${rounds} rounds` : `${exercises.length} exercises`);

  return (
    <div className="space-y-3">
      {/* Header badge */}
      <div className="flex items-center gap-1.5 px-1">
        {showLoopArrow ? (
          <Repeat className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
        ) : null}
        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{label}</span>
        {showLoopArrow && (
          <span
            title="Cycle through each exercise in order, then loop back to #1 until all rounds are complete."
            className="inline-flex text-slate-400"
          >
            <Info className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Loop Diagram Wrapper */}
      <div
        className={cn(
          'relative rounded-2xl',
          showLoopArrow
            ? 'border border-blue-200/80 bg-white px-2.5 py-3 pr-7 sm:px-3.5 sm:pr-9 dark:border-blue-500/30 dark:bg-card'
            : 'bg-white dark:bg-card'
        )}
      >
        {/* Right-side return arrow for circuits/supersets */}
        {showLoopArrow && exercises.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 right-2 top-5 flex flex-col items-center justify-center sm:right-3"
          >
            <div className="h-full w-px bg-blue-300 dark:bg-blue-500/50" />
            <span className="absolute rounded bg-white px-1 py-0.5 text-[10px] font-bold text-blue-600 tabular-nums dark:bg-card dark:text-blue-400">
              ×{rounds}
            </span>
            <span className="absolute -top-1 text-[10px] leading-none text-blue-400">▲</span>
          </div>
        )}

        <div className="space-y-0">
          {exercises.map((ex, idx) => {
            const thumb = getExerciseThumbUrl(ex.name, ex.muscleGroup, ex.videos);
            const overloadTip = overloadSuggestions[ex.exerciseId];
            const isLast = idx === exercises.length - 1;
            const isCurrent = activeIndex === idx;
            const completedCount = ex.sets.filter((s) => s.isCompleted).length;
            const allDone = ex.sets.length > 0 && completedCount === ex.sets.length;

            return (
              <div key={`${ex.exerciseId}-${idx}`} className="relative flex items-center gap-3">
                {/* Left Numbered Blue Circle + Connector Rail */}
                <div className="relative flex flex-col items-center self-stretch py-3">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 top-1/2 w-px bg-blue-200 dark:bg-blue-500/40"
                    />
                  )}
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1/2 top-0 w-px bg-blue-200 dark:bg-blue-500/40"
                    />
                  )}
                  <span
                    className={cn(
                      'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors',
                      allDone
                        ? 'bg-[#4ea854] text-white'
                        : isCurrent
                          ? 'bg-blue-700 text-white ring-4 ring-blue-100 dark:ring-blue-500/20'
                          : 'bg-blue-600 text-white'
                    )}
                  >
                    {idx + 1}
                  </span>
                </div>

                {/* Exercise Row */}
                <div
                  className={cn(
                    'flex min-w-0 flex-1 items-center justify-between gap-2.5 py-2.5 pr-1',
                    !isLast && 'border-b border-slate-100 dark:border-border'
                  )}
                >
                  <button
                    type="button"
                    title={`Open ${ex.name} — view form, demo & log sets`}
                    onClick={() => onSelectExercise?.(idx)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left transition-colors hover:bg-slate-50 dark:hover:bg-muted/40"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={ex.name}
                      className="h-12 w-20 shrink-0 rounded-lg bg-slate-100 object-cover shadow-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-foreground">
                          {ex.name}
                        </span>
                        {ex.supersetGroup && (
                          <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                            {ex.supersetGroup}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-muted-foreground tabular-nums">
                        {getTargetSummary(ex)}
                      </p>
                      {overloadTip && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#3e9447] dark:text-emerald-400">
                          <TrendingUp className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{overloadTip.reason}</span>
                        </p>
                      )}
                    </div>
                  </button>

                  {onMoreClick && (
                    <button
                      type="button"
                      title={`Options for ${ex.name}`}
                      onClick={() => onMoreClick(idx)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-muted dark:hover:text-foreground"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
