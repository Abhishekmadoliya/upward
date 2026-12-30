'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ClipboardCheck,
  Clock,
  Film,
  Pencil,
  Play,
} from 'lucide-react';
import type { OverloadSuggestion, WorkoutMediaItem } from '@fitpro/shared-types';
import { CircuitExerciseList } from '@/components/workout/CircuitExerciseList';
import {
  ExerciseDraft,
  estimateSessionMinutesRange,
} from '@/components/workout/workout-visuals';

interface WorkoutOverviewViewProps {
  plan: any;
  day: any;
  dateLabel: string;
  exercises: ExerciseDraft[];
  overloadSuggestions?: Record<string, OverloadSuggestion>;
  isPersonalPlan: boolean;
  onBack: () => void;
  onStart: (startAtExerciseIdx?: number, skipIntro?: boolean) => void;
  onQuickMarkDone: () => void;
  onOpenVideo: (video: WorkoutMediaItem) => void;
  onExerciseMore: (idx: number) => void;
}

export function WorkoutOverviewView({
  plan,
  day,
  dateLabel,
  exercises,
  overloadSuggestions = {},
  isPersonalPlan,
  onBack,
  onStart,
  onQuickMarkDone,
  onOpenVideo,
  onExerciseMore,
}: WorkoutOverviewViewProps) {
  const estMins = estimateSessionMinutesRange(day);
  const planVideos: WorkoutMediaItem[] = Array.isArray(plan?.videos)
    ? plan.videos.filter((v: WorkoutMediaItem) => v.status === 'ready')
    : [];

  // Group into supersets or treat the whole session as a clean numbered flow
  const groupedSections = useMemo(() => {
    const hasSupersets = exercises.some((e) => Boolean(e.supersetGroup));
    if (!hasSupersets) {
      return [
        {
          key: 'all',
          label: exercises.length > 1 ? `Circuit · ${exercises[0]?.sets?.length || 2} rounds` : 'Main exercise',
          showLoop: exercises.length > 1,
          rounds: Math.max(1, exercises[0]?.sets?.length || 2),
          items: exercises.map((ex, originalIdx) => ({ ex, originalIdx })),
        },
      ];
    }
    const groups: {
      key: string;
      label: string;
      showLoop: boolean;
      rounds: number;
      items: { ex: ExerciseDraft; originalIdx: number }[];
    }[] = [];
    exercises.forEach((ex, originalIdx) => {
      const grp = ex.supersetGroup || `single-${originalIdx}`;
      const existing = groups.find((g) => g.key === grp);
      if (existing && ex.supersetGroup) {
        existing.items.push({ ex, originalIdx });
      } else {
        groups.push({
          key: grp,
          label: ex.supersetGroup
            ? `Superset ${ex.supersetGroup} · ${ex.sets.length || 3} rounds`
            : 'Straight set',
          showLoop: Boolean(ex.supersetGroup),
          rounds: Math.max(1, ex.sets.length || 3),
          items: [{ ex, originalIdx }],
        });
      }
    });
    return groups;
  }, [exercises]);

  const planId = plan?._id || plan?.id;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          title="Back to Workout Plan schedule"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
          Workout overview
        </h1>
      </div>

      {/* Vivid Blue Hero Banner */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#1e6ae1] to-[#11429a] text-white shadow-[0_14px_32px_-12px_rgba(30,106,225,0.45)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/workout-active-hero.jpg"
          alt={day?.dayName || 'Workout session'}
          className="absolute inset-0 h-full w-full object-cover object-right opacity-95"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1e6ae1]/95 via-[#1857c0]/75 to-transparent" />
        <div className="relative flex min-h-[12rem] flex-col justify-end p-5 sm:min-h-[13rem] sm:p-7">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
            {dateLabel}
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {day?.dayName || plan?.name || 'Today’s Workout'}
          </h2>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-blue-100 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {estMins} mins · {exercises.length} exercise{exercises.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Pill Action Row: Start | Log it | Edit */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
        <button
          type="button"
          title="Start the guided workout player with timer and set tracking"
          onClick={() => onStart(0, false)}
          className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#4ea854] px-6 text-sm font-bold text-white shadow-[0_10px_22px_-8px_rgba(78,168,84,0.6)] transition-all hover:bg-[#429248] sm:min-w-[140px] sm:px-7"
        >
          <Play className="h-4 w-4 fill-white" />
          Start
        </button>
        <button
          type="button"
          title="Mark this session complete right away or adjust quick session log"
          onClick={onQuickMarkDone}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
        >
          <ClipboardCheck className="h-4 w-4 text-slate-600 dark:text-muted-foreground" />
          Log it
        </button>
        {isPersonalPlan && planId ? (
          <Link
            href={`/client/plans/${planId}/edit?type=workout`}
            title="Edit exercises, sets, reps, rest intervals, or videos in this personal routine"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
          >
            <Pencil className="h-4 w-4 text-slate-600 dark:text-muted-foreground" />
            Edit
          </Link>
        ) : (
          <Link
            href="/client/plans/new?tab=workout"
            title="Create your own customizable personal workout plan"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
          >
            <Pencil className="h-4 w-4 text-slate-600 dark:text-muted-foreground" />
            Customize Copy
          </Link>
        )}
      </div>

      {/* Coach Walkthrough Videos (if present) */}
      {planVideos.length > 0 && (
        <div className="rounded-[24px] bg-white p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-muted-foreground">
            <Film className="h-3.5 w-3.5 text-blue-600" />
            Coach Walkthrough Videos
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {planVideos.map((v) => (
              <button
                key={v.id}
                type="button"
                title={`Watch ${v.title || 'Coach Walkthrough'}`}
                onClick={() => onOpenVideo(v)}
                className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2 text-left transition-colors hover:bg-slate-100 dark:border-border dark:bg-muted/30"
              >
                <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                  {v.thumbnailUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={v.thumbnailUrl}
                      alt={v.title || 'Video thumbnail'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Film className="h-4 w-4 text-slate-500" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/35 group-hover:bg-black/50">
                    <Play className="h-4 w-4 fill-white text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900 dark:text-foreground">
                    {v.title || 'Coaching Video'}
                  </div>
                  <div className="text-[11px] text-slate-500">Tap to play</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Exercises List Card */}
      <div className="space-y-5 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
        <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
          Exercises
        </h3>
        {groupedSections.map((section) => (
          <CircuitExerciseList
            key={section.key}
            headerLabel={section.label}
            rounds={section.rounds}
            showLoopArrow={section.showLoop}
            exercises={section.items.map((x) => x.ex)}
            overloadSuggestions={overloadSuggestions}
            onSelectExercise={(localIdx) =>
              onStart(section.items[localIdx].originalIdx, true)
            }
            onMoreClick={(localIdx) =>
              onExerciseMore(section.items[localIdx].originalIdx)
            }
          />
        ))}
      </div>
    </div>
  );
}
