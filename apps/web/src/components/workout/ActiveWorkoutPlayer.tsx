'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Gauge,
  Hand,
  Info,
  MessageSquare,
  MoreHorizontal,
  MoreVertical,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { OverloadSuggestion, WorkoutMediaItem } from '@fitpro/shared-types';
import { CircuitExerciseList } from '@/components/workout/CircuitExerciseList';
import {
  ExerciseDraft,
  formatElapsed,
  getExerciseThumbUrl,
  getTargetSummary,
} from '@/components/workout/workout-visuals';
import { ExercisePickerModal, PickerExercise } from '@/components/plans/ExercisePickerModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type PlayerStage = 'intro' | 'active' | 'finish';

interface ActiveWorkoutPlayerProps {
  planName: string;
  dayName: string;
  exercises: ExerciseDraft[];
  overloadSuggestions: Record<string, OverloadSuggestion>;
  exerciseLibrary: PickerExercise[];
  initialStage?: 'intro' | 'active';
  initialExerciseIdx?: number;
  feeling: number;
  workoutNote: string;
  submitting: boolean;
  onFeelingChange: (n: number) => void;
  onNoteChange: (val: string) => void;
  onToggleSet: (exIdx: number, setIdx: number) => void;
  onUpdateSetField: (
    exIdx: number,
    setIdx: number,
    field: 'actualWeightKg' | 'actualReps',
    value: string
  ) => void;
  onSwapExercise: (exIdx: number, replacement: PickerExercise) => void;
  onApplyLevel: (exIdx: number, setsCount: number, targetReps: number, label: string) => void;
  onExerciseCreated: (created: PickerExercise) => void;
  onOpenVideo: (video: WorkoutMediaItem) => void;
  onOpenSkip: () => void;
  onFinish: () => void;
  onBack: () => void;
}

export function ActiveWorkoutPlayer({
  planName,
  dayName,
  exercises,
  overloadSuggestions,
  exerciseLibrary,
  initialStage = 'intro',
  initialExerciseIdx = 0,
  feeling,
  workoutNote,
  submitting,
  onFeelingChange,
  onNoteChange,
  onToggleSet,
  onUpdateSetField,
  onSwapExercise,
  onApplyLevel,
  onExerciseCreated,
  onOpenVideo,
  onOpenSkip,
  onFinish,
  onBack,
}: ActiveWorkoutPlayerProps) {
  const [stage, setStage] = useState<PlayerStage>(initialStage);
  const [activeIdx, setActiveIdx] = useState(
    Math.min(Math.max(0, initialExerciseIdx), Math.max(0, exercises.length - 1))
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [rightMode, setRightMode] = useState<'calibrate' | 'log' | 'levels'>('log');
  const [menuOpen, setMenuOpen] = useState(false);
  const [swapPickerOpen, setSwapPickerOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  // Rest Timer
  const [restLeft, setRestLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!restRunning || restLeft <= 0) {
      if (restLeft === 0) setRestRunning(false);
      return;
    }
    const t = setInterval(() => setRestLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [restRunning, restLeft]);

  const currentEx = exercises[activeIdx];
  const totalSetsDone = exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.isCompleted).length,
    0
  );
  const totalSetsAll = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  const startRest = (sec: number) => {
    setRestLeft(sec);
    setRestRunning(true);
  };

  const handleSetCompleteToggle = (setIdx: number) => {
    const wasDone = currentEx?.sets[setIdx]?.isCompleted;
    onToggleSet(activeIdx, setIdx);
    if (!wasDone && currentEx) {
      startRest(currentEx.restSeconds || 60);
    }
  };

  const rounds = Math.max(1, exercises[0]?.sets?.length || 2);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Minimal Sticky Workout Player Header */}
      <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur dark:border-border dark:bg-card/95">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            title="Back to Workout Overview"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900 dark:text-foreground">
              Workout
            </span>
            <span
              title="Total elapsed workout time"
              className="text-sm font-semibold text-slate-500 tabular-nums dark:text-muted-foreground"
            >
              {formatElapsed(elapsedSec)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 tabular-nums sm:inline-flex dark:bg-muted dark:text-muted-foreground">
            {totalSetsDone}/{totalSetsAll} sets
          </span>
          <div className="relative">
            <button
              type="button"
              title="Workout session options"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-11 z-40 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-border dark:bg-card">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStage('intro');
                  }}
                  className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-foreground dark:hover:bg-muted"
                >
                  View circuit overview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    startRest(60);
                  }}
                  className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-foreground dark:hover:bg-muted"
                >
                  Start 60s rest timer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStage('finish');
                  }}
                  className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#3e9447] hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                >
                  Finish &amp; rate workout
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSkip();
                  }}
                  className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  Skip today&apos;s workout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SCREEN 3: Pre-Circuit / Next Up Briefing */}
      {stage === 'intro' && (
        <div className="mx-auto max-w-2xl space-y-4 pt-2">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            {exercises.length > 1 ? 'Next up: a circuit' : `Next up: ${dayName}`}
          </h2>

          <div className="rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <CircuitExerciseList
              exercises={exercises}
              overloadSuggestions={overloadSuggestions}
              headerLabel={
                exercises.length > 1 ? `Circuit · ${rounds} rounds` : planName
              }
              rounds={rounds}
              showLoopArrow={exercises.length > 1}
              onSelectExercise={(idx) => {
                setActiveIdx(idx);
                setStage('active');
              }}
            />
          </div>

          <div className="rounded-2xl bg-slate-100/90 p-4 text-sm dark:bg-muted/50">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-foreground">
              <Info className="h-3.5 w-3.5 text-blue-600" />
              How a circuit works
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-muted-foreground">
              A circuit involves moving through a group of exercises in order, resting between
              rounds, and looping back to #1 until all rounds are finished. You can log each set,
              calibrate difficulty, or swap any exercise anytime.
            </p>
          </div>

          <button
            type="button"
            title="Begin the guided exercise player"
            onClick={() => {
              setActiveIdx(0);
              setStage('active');
            }}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#4ea854] px-8 text-sm font-bold text-white shadow-[0_12px_24px_-8px_rgba(78,168,84,0.65)] transition-all hover:bg-[#429248]"
          >
            <Play className="h-4 w-4 fill-white" />
            {exercises.length > 1 ? 'Start the circuit' : 'Start workout'}
          </button>
        </div>
      )}

      {/* SCREEN 4: Active Split Exercise Player */}
      {stage === 'active' && currentEx && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Column: Hero Exercise Media + Selector Strip */}
          <div className="space-y-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[26px] bg-slate-900 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.2)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getExerciseThumbUrl(currentEx.name, currentEx.muscleGroup, currentEx.videos)}
                alt={currentEx.name}
                className="aspect-[16/10] w-full object-cover"
              />
              {currentEx.videos.length > 0 && (
                <button
                  type="button"
                  title="Watch exercise demonstration video"
                  onClick={() => onOpenVideo(currentEx.videos[0])}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 text-white transition-colors hover:bg-black/40"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
                    <Play className="h-6 w-6 fill-slate-900 pl-0.5" />
                  </span>
                  <span className="mt-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                    Watch demo video
                  </span>
                </button>
              )}
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                {currentEx.muscleGroup && (
                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold capitalize text-white backdrop-blur-sm">
                    {currentEx.muscleGroup.replace('_', ' ')}
                  </span>
                )}
                {currentEx.equipment && (
                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold capitalize text-white backdrop-blur-sm">
                    {currentEx.equipment.replace('_', ' ')}
                  </span>
                )}
              </div>
            </div>

            {/* Exercise Step Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {exercises.map((ex, idx) => {
                const done = ex.sets.length > 0 && ex.sets.every((s) => s.isCompleted);
                const active = idx === activeIdx;
                return (
                  <button
                    key={`${ex.exerciseId}-${idx}`}
                    type="button"
                    title={`Jump to #${idx + 1}: ${ex.name}`}
                    onClick={() => {
                      setActiveIdx(idx);
                      setRightMode('log');
                    }}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all',
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : done
                          ? 'bg-emerald-50 text-[#2e7d32] dark:bg-emerald-500/15 dark:text-emerald-400'
                          : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground'
                    )}
                  >
                    <span className="tabular-nums">{idx + 1}</span>
                    <span className="max-w-[120px] truncate">{ex.name}</span>
                    {done && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>

            {/* Form Cues & Coach Notes */}
            {(currentEx.notes || currentEx.instructions) && (
              <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-card">
                <button
                  type="button"
                  onClick={() => setShowInstructions((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-xs font-bold text-slate-800 dark:text-foreground"
                >
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                    Coach Notes &amp; Form Cues
                  </span>
                  <span className="text-slate-400">{showInstructions ? 'Hide' : 'Show'}</span>
                </button>
                {showInstructions && (
                  <div className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-muted-foreground">
                    {currentEx.notes && (
                      <p className="rounded-xl bg-blue-50 px-3 py-2 text-blue-900 dark:bg-blue-500/10 dark:text-blue-200">
                        <strong className="font-semibold">Note: </strong>
                        {currentEx.notes}
                      </p>
                    )}
                    {currentEx.instructions && <p>{currentEx.instructions}</p>}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Active Exercise Control Card (matches Screen 4!) */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[26px] bg-white p-4 shadow-[0_12px_28px_-12px_rgba(15,23,42,0.12)] sm:p-5 dark:bg-card">
              {/* Top Pill Header */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                  <Dumbbell className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{currentEx.name}</span>
                </span>
                <button
                  type="button"
                  title={
                    rightMode === 'calibrate'
                      ? 'Switch back to set logging'
                      : 'Open progression calibration & swap options'
                  }
                  onClick={() =>
                    setRightMode((m) => (m === 'calibrate' ? 'log' : 'calibrate'))
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 sm:h-8 sm:w-8 dark:hover:bg-muted"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              {/* CALIBRATION / PROGRESSION VIEW (Exact Match to Screenshot 4!) */}
              {rightMode === 'calibrate' && (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-500/15">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-foreground">
                        New exercise progression
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-muted-foreground">
                        Let&apos;s calibrate it for you
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-border">
                    <button
                      type="button"
                      title="Log your max clean reps or weight on Set 1 to establish your baseline"
                      onClick={() => setRightMode('log')}
                      className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-muted/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15">
                        <Gauge className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                          Take a strength test
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-muted-foreground">
                          Log a quick baseline set to track your progression
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      title="Manually choose difficulty sets and target reps"
                      onClick={() => setRightMode('levels')}
                      className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-muted/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15">
                        <Hand className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                          Pick a level
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-muted-foreground">
                          Choose an appropriate volume &amp; target range
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      title="Replace this movement with another exercise from the library"
                      onClick={() => setSwapPickerOpen(true)}
                      className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-muted/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15">
                        <ArrowLeftRight className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                          Swap exercise
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-muted-foreground">
                          Find a different exercise targeting similar muscles
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  </div>
                </div>
              )}

              {/* PICK A LEVEL VIEW */}
              {rightMode === 'levels' && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-foreground">
                      Choose difficulty level
                    </h3>
                    <button
                      type="button"
                      onClick={() => setRightMode('calibrate')}
                      className="text-xs font-semibold text-blue-600"
                    >
                      Back
                    </button>
                  </div>
                  {[
                    { name: 'Starter', desc: 'Light form practice', sets: 2, reps: 8, label: '8 reps' },
                    { name: 'Standard', desc: 'Balanced hypertrophy', sets: 3, reps: 10, label: '10 reps' },
                    { name: 'Challenge', desc: 'Higher working volume', sets: 4, reps: 12, label: '12 reps' },
                  ].map((lvl) => (
                    <button
                      key={lvl.name}
                      type="button"
                      onClick={() => {
                        onApplyLevel(activeIdx, lvl.sets, lvl.reps, lvl.label);
                        setRightMode('log');
                      }}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-200 p-3 text-left transition-colors hover:border-blue-500 hover:bg-blue-50/40 dark:border-border dark:hover:bg-muted/40"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                          {lvl.name}
                        </div>
                        <div className="text-[11px] text-slate-500">{lvl.desc}</div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-700 dark:bg-muted dark:text-foreground">
                        {lvl.sets} × {lvl.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* ACTIVE SET LOGGING VIEW */}
              {rightMode === 'log' && (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-muted-foreground tabular-nums">
                        Target: {getTargetSummary(currentEx)}
                      </p>
                      {overloadSuggestions[currentEx.exerciseId] && (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2e7d32] dark:bg-emerald-500/15 dark:text-emerald-400">
                          <TrendingUp className="h-3 w-3 shrink-0" />
                          {overloadSuggestions[currentEx.exerciseId].reason}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      title="Calibrate progression, pick level, or swap exercise"
                      onClick={() => setRightMode('calibrate')}
                      className="min-h-[36px] shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 sm:min-h-0 sm:px-2.5 sm:py-1 dark:border-border dark:text-muted-foreground"
                    >
                      Calibrate / Swap
                    </button>
                  </div>

                  {/* Sets Header */}
                  <div className="grid grid-cols-[36px_1fr_1fr_40px] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:grid-cols-12">
                    <span className="sm:col-span-2">Set</span>
                    <span className="sm:col-span-4">Weight (kg)</span>
                    <span className="sm:col-span-4">
                      {currentEx.exerciseType === 'time'
                        ? 'Sec'
                        : currentEx.exerciseType === 'distance'
                          ? 'Meters'
                          : 'Reps'}
                    </span>
                    <span className="text-right sm:col-span-2">Done</span>
                  </div>

                  <div className="space-y-2">
                    {currentEx.sets.map((s, setIdx) => (
                      <div
                        key={s.setNumber}
                        className={cn(
                          'grid grid-cols-[36px_1fr_1fr_40px] items-center gap-2 rounded-2xl border p-2 transition-colors sm:grid-cols-12',
                          s.isCompleted
                            ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                            : 'border-slate-100 bg-slate-50/60 dark:border-border dark:bg-muted/30'
                        )}
                      >
                        <span className="pl-1 text-xs font-bold tabular-nums text-slate-700 sm:col-span-2 dark:text-foreground">
                          #{s.setNumber}
                        </span>
                        <Input
                          className="h-10 min-w-0 rounded-xl bg-white px-2.5 text-base tabular-nums sm:col-span-4 sm:h-9 sm:px-3 sm:text-xs dark:bg-card"
                          placeholder="kg"
                          title="Weight lifted in kg (leave blank for bodyweight)"
                          value={s.actualWeightKg}
                          onChange={(e) =>
                            onUpdateSetField(activeIdx, setIdx, 'actualWeightKg', e.target.value)
                          }
                        />
                        <Input
                          className="h-10 min-w-0 rounded-xl bg-white px-2.5 text-base tabular-nums sm:col-span-4 sm:h-9 sm:px-3 sm:text-xs dark:bg-card"
                          placeholder={s.targetLabel || String(s.targetReps)}
                          title="Actual reps, seconds, or meters completed"
                          value={s.actualReps}
                          onChange={(e) =>
                            onUpdateSetField(activeIdx, setIdx, 'actualReps', e.target.value)
                          }
                        />
                        <div className="flex justify-end sm:col-span-2">
                          <button
                            type="button"
                            title={s.isCompleted ? 'Mark set incomplete' : 'Complete set & start rest timer'}
                            onClick={() => handleSetCompleteToggle(setIdx)}
                            className={cn(
                              'flex h-10 w-10 items-center justify-center rounded-full border transition-all sm:h-8 sm:w-8',
                              s.isCompleted
                                ? 'border-[#4ea854] bg-[#4ea854] text-white'
                                : 'border-slate-300 bg-white text-slate-400 hover:border-[#4ea854] dark:border-border dark:bg-card'
                            )}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Inline Rest Timer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-100/90 px-3 py-2.5 dark:bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-foreground">
                        {formatElapsed(restLeft)}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">rest</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={() => startRest(60)}
                        className="min-h-[36px] rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm sm:min-h-0 sm:px-2.5 sm:text-[10px] dark:bg-card dark:text-foreground"
                      >
                        60s
                      </button>
                      <button
                        type="button"
                        onClick={() => startRest(90)}
                        className="min-h-[36px] rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm sm:min-h-0 sm:px-2.5 sm:text-[10px] dark:bg-card dark:text-foreground"
                      >
                        90s
                      </button>
                      <button
                        type="button"
                        disabled={restLeft === 0}
                        onClick={() => setRestRunning((r) => !r)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm disabled:opacity-40 sm:h-7 sm:w-7 dark:bg-card dark:text-foreground"
                        title={restRunning ? 'Pause rest timer' : 'Resume rest timer'}
                      >
                        {restRunning ? <Pause className="h-3.5 w-3.5 sm:h-3 sm:w-3" /> : <Play className="h-3.5 w-3.5 sm:h-3 sm:w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestRunning(false);
                          setRestLeft(0);
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm sm:h-7 sm:w-7 dark:bg-card"
                        title="Reset rest timer"
                      >
                        <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Prev / Next / Finish Controls */}
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={activeIdx === 0}
                      onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                      className="rounded-full"
                    >
                      Prev
                    </Button>
                    {activeIdx < exercises.length - 1 ? (
                      <Button
                        type="button"
                        onClick={() => setActiveIdx((i) => Math.min(exercises.length - 1, i + 1))}
                        className="flex-1 rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
                      >
                        Next exercise
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => setStage('finish')}
                        className="flex-1 rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
                      >
                        Finish &amp; Rate
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FINISH & RATE STAGE */}
      {stage === 'finish' && (
        <div className="mx-auto max-w-xl space-y-5 rounded-[26px] bg-white p-6 shadow-[0_12px_28px_-12px_rgba(15,23,42,0.12)] dark:bg-card">
          <div className="text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
              <Check className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-foreground">
              Finish &amp; rate workout
            </h2>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {totalSetsDone}/{totalSetsAll} sets completed · {formatElapsed(elapsedSec)} elapsed
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold">How did it feel? (1 = Very Hard, 5 = Great)</Label>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onFeelingChange(n)}
                  className={cn(
                    'h-11 rounded-2xl border text-sm font-bold tabular-nums transition-all',
                    feeling === n
                      ? 'border-[#4ea854] bg-[#4ea854] text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-border dark:bg-muted dark:text-foreground'
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="player-note" className="text-xs font-bold">
              Session note (optional)
            </Label>
            <Textarea
              id="player-note"
              rows={3}
              placeholder="e.g., Increased squat weight, felt energetic on final circuit..."
              value={workoutNote}
              onChange={(e) => onNoteChange(e.target.value)}
              className="rounded-2xl"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage('active')}
              className="rounded-full"
            >
              Back
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={onFinish}
              className="flex-1 rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
            >
              {submitting ? 'Saving workout...' : 'Finish & Log Workout'}
            </Button>
          </div>
        </div>
      )}

      {/* Swap Exercise Modal */}
      <ExercisePickerModal
        open={swapPickerOpen}
        onOpenChange={setSwapPickerOpen}
        exercises={exerciseLibrary}
        mode="self"
        onExerciseCreated={onExerciseCreated}
        onAddExercises={(picked) => {
          if (picked[0]) {
            onSwapExercise(activeIdx, picked[0]);
            setRightMode('log');
          }
        }}
      />
    </div>
  );
}
