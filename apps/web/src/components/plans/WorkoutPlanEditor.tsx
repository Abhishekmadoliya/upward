'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Dumbbell,
  Eye,
  Minus,
  Moon,
  MoreHorizontal,
  Plus,
  Save,
  Search,
  StickyNote,
  Trash2,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { WorkoutCategory } from '@fitpro/constants';
import type { WorkoutMediaItem } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { ExercisePickerModal, PickerExercise } from '@/components/plans/ExercisePickerModal';
import { AssignPlanDialog } from '@/components/plans/AssignPlanDialog';
import { VideoMediaManager } from '@/components/plans/VideoMediaManager';
import { getExerciseThumbUrl } from '@/components/workout/workout-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

type ExerciseType = 'reps' | 'time' | 'distance';

interface EditorExerciseRow {
  exerciseId: string;
  name: string;
  muscleGroup?: string;
  equipment?: string;
  exerciseType: ExerciseType;
  supersetGroup?: string | null;
  sets: number;
  targetLabel: string;
  targetWeightKg?: string;
  restSeconds: number;
  notes: string;
  showNote?: boolean;
  videos: WorkoutMediaItem[];
  showVideos?: boolean;
}

interface EditorDay {
  dayOfWeek: number;
  dayName: string;
  isRestDay: boolean;
  exercises: EditorExerciseRow[];
}

interface WorkoutPlanEditorProps {
  planId?: string;
  initialPlan?: any;
  onPlanNameLoaded?: (name: string) => void;
  mode?: 'trainer' | 'self';
}

function formatRest(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

function parseNumericReps(label: string): number {
  const match = label.match(/\d+/);
  return match ? Math.max(1, parseInt(match[0], 10)) : 10;
}

const WEEKDAY_SHORT: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
};

const WEEKDAY_FULL: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

const LIBRARY_MUSCLE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'chest', label: 'Chest' },
  { key: 'back', label: 'Back' },
  { key: 'legs', label: 'Legs' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'biceps', label: 'Biceps' },
  { key: 'triceps', label: 'Triceps' },
  { key: 'core', label: 'Core' },
  { key: 'cardio', label: 'Cardio' },
] as const;

export function WorkoutPlanEditor({
  planId,
  initialPlan,
  onPlanNameLoaded,
  mode = 'trainer',
}: WorkoutPlanEditorProps) {
  const api = useApiClient();
  const isSelf = mode === 'self';

  const [savedPlanId, setSavedPlanId] = useState<string | undefined>(planId);
  const [name, setName] = useState(initialPlan?.name || '');
  const [description, setDescription] = useState(initialPlan?.description || '');
  const [goal, setGoal] = useState(initialPlan?.goal || 'Hypertrophy & Strength');
  const [category, setCategory] = useState<WorkoutCategory>(
    (initialPlan?.category as WorkoutCategory) || WorkoutCategory.STRENGTH
  );
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    initialPlan?.level || 'intermediate'
  );
  const [durationWeeks, setDurationWeeks] = useState(String(initialPlan?.durationWeeks || 8));
  const [planVideos, setPlanVideos] = useState<WorkoutMediaItem[]>(initialPlan?.videos || []);

  const [days, setDays] = useState<EditorDay[]>([
    {
      dayOfWeek: 1,
      dayName: 'Day 1 — Push',
      isRestDay: false,
      exercises: [],
    },
  ]);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'editor' | 'schedule'>('editor');

  const [exerciseLibrary, setExerciseLibrary] = useState<PickerExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [videosOpen, setVideosOpen] = useState(false);
  const [libQuery, setLibQuery] = useState('');
  const [libMuscle, setLibMuscle] = useState<string>('all');
  const [expandedRowIdx, setExpandedRowIdx] = useState<number | null>(null);
  const [editingDayTitle, setEditingDayTitle] = useState(false);

  const [lastDeleted, setLastDeleted] = useState<{
    dayIdx: number;
    rowIdx: number;
    row: EditorExerciseRow;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [savedMode, setSavedMode] = useState<'created' | 'updated'>('created');

  useEffect(() => {
    api
      .getExercises({ limit: 100 })
      .then((res) => {
        const list = (res.data as unknown as PickerExercise[]) || [];
        setExerciseLibrary(list);

        if (initialPlan) {
          setName(initialPlan.name || '');
          setDescription(initialPlan.description || '');
          setGoal(initialPlan.goal || 'Hypertrophy & Strength');
          if (initialPlan.category) setCategory(initialPlan.category as WorkoutCategory);
          if (initialPlan.level) setLevel(initialPlan.level);
          if (initialPlan.durationWeeks) setDurationWeeks(String(initialPlan.durationWeeks));
          onPlanNameLoaded?.(initialPlan.name || '');

          const exMap = new Map(list.map((e) => [String(e._id || e.id), e]));
          const mappedDays: EditorDay[] = (initialPlan.days || []).map((d: any, idx: number) => ({
            dayOfWeek: d.dayOfWeek || idx + 1,
            dayName: d.dayName || `Day ${idx + 1}`,
            isRestDay: Boolean(d.isRestDay),
            exercises: (d.exercises || []).map((ex: any) => {
              const found = exMap.get(String(ex.exerciseId));
              const firstSet = ex.sets?.[0];
              const targetLabel =
                firstSet?.targetLabel || String(firstSet?.targetReps || 10);
              return {
                exerciseId: String(ex.exerciseId),
                name: found?.name || ex.exercise?.name || 'Exercise',
                muscleGroup: found?.muscleGroup,
                equipment: found?.equipment,
                exerciseType: ex.exerciseType || 'reps',
                supersetGroup: ex.supersetGroup || null,
                sets: ex.sets?.length || 3,
                targetLabel,
                targetWeightKg:
                  firstSet?.targetWeightKg !== undefined ? String(firstSet.targetWeightKg) : '',
                restSeconds: ex.restSeconds ?? 60,
                notes: ex.notes || '',
                showNote: Boolean(ex.notes),
                videos: Array.isArray(ex.videos) ? ex.videos : [],
                showVideos: Array.isArray(ex.videos) && ex.videos.length > 0,
              };
            }),
          }));
          if (mappedDays.length > 0) setDays(mappedDays);
          if (Array.isArray(initialPlan.videos)) setPlanVideos(initialPlan.videos);
        } else {
          // Start blank — let the user pick their own exercises (no forced default exercise)
          setDays([
            {
              dayOfWeek: 1,
              dayName: 'Day 1',
              isRestDay: false,
              exercises: [],
            },
          ]);
        }
      })
      .catch(() => {});
  }, [api, initialPlan, onPlanNameLoaded]);

  const currentDay = days[activeDayIdx] || days[0];

  const updateCurrentDay = (updater: (day: EditorDay) => EditorDay) => {
    setDirty(true);
    setDays((prev) => prev.map((d, idx) => (idx === activeDayIdx ? updater(d) : d)));
  };

  const handleAddDay = () => {
    const nextNum = days.length + 1;
    const used = new Set(days.map((d) => d.dayOfWeek));
    const nextDow = [1, 2, 3, 4, 5, 6, 7].find((n) => !used.has(n)) ?? ((days.length % 7) + 1);
    setDirty(true);
    setDays((prev) => [
      ...prev,
      {
        dayOfWeek: nextDow,
        dayName: `Day ${nextNum}`,
        isRestDay: false,
        exercises: [],
      },
    ]);
    setActiveDayIdx(days.length);
  };

  const handleCopyDay = () => {
    const src = days[activeDayIdx];
    if (!src) return;
    const used = new Set(days.map((d) => d.dayOfWeek));
    const nextDow = [1, 2, 3, 4, 5, 6, 7].find((n) => !used.has(n)) ?? ((days.length % 7) + 1);
    setDirty(true);
    setDays((prev) => [
      ...prev,
      {
        dayOfWeek: nextDow,
        dayName: `${src.dayName} (Copy)`,
        isRestDay: src.isRestDay,
        exercises: src.exercises.map((ex) => ({
          ...ex,
          videos: [...ex.videos],
        })),
      },
    ]);
    setActiveDayIdx(days.length);
    toast.success(`Copied "${src.dayName}"`);
  };

  const handleDeleteDay = () => {
    if (days.length <= 1) {
      toast.info('A workout plan must keep at least 1 day.');
      return;
    }
    const removed = days[activeDayIdx];
    setDirty(true);
    setDays((prev) => prev.filter((_, idx) => idx !== activeDayIdx));
    setActiveDayIdx((idx) => Math.max(0, idx - 1));
    toast.success(`Removed "${removed?.dayName || 'day'}"`);
  };

  const handleAddExercises = (picked: PickerExercise[]) => {
    updateCurrentDay((day) => ({
      ...day,
      isRestDay: false,
      exercises: [
        ...day.exercises,
        ...picked.map((ex) => {
          const isTime =
            ex.name.toLowerCase().includes('plank') ||
            ex.name.toLowerCase().includes('walk');
          return {
            exerciseId: String(ex._id || ex.id || ex.name),
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            equipment: ex.equipment,
            exerciseType: (isTime ? 'time' : 'reps') as ExerciseType,
            sets: 3,
            targetLabel: isTime ? '45s' : '10',
            restSeconds: 60,
            notes: '',
            videos: [],
          };
        }),
      ],
    }));
  };

  const moveRow = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= currentDay.exercises.length) return;
    updateCurrentDay((day) => {
      const next = [...day.exercises];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...day, exercises: next };
    });
  };

  const duplicateRow = (idx: number) => {
    updateCurrentDay((day) => {
      const next = [...day.exercises];
      next.splice(idx + 1, 0, { ...day.exercises[idx] });
      return { ...day, exercises: next };
    });
  };

  const deleteRow = (idx: number) => {
    const row = currentDay.exercises[idx];
    setLastDeleted({ dayIdx: activeDayIdx, rowIdx: idx, row });
    updateCurrentDay((day) => ({
      ...day,
      exercises: day.exercises.filter((_, i) => i !== idx),
    }));
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    setDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== lastDeleted.dayIdx) return d;
        const next = [...d.exercises];
        next.splice(lastDeleted.rowIdx, 0, lastDeleted.row);
        return { ...d, exercises: next };
      })
    );
    setLastDeleted(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a descriptive plan name');
      return;
    }

    setSaving(true);

    const payload = {
      name: name.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(goal.trim() ? { goal: goal.trim() } : {}),
      category,
      level,
      durationWeeks: Number(durationWeeks) || 8,
      isTemplate: savedPlanId ? undefined : mode === 'trainer',
      videos: planVideos,
      days: days.map((d, idx) => ({
        dayOfWeek: d.dayOfWeek || idx + 1,
        dayName: d.dayName.trim() || `Day ${idx + 1}`,
        isRestDay: d.isRestDay,
        exercises: d.isRestDay
          ? []
          : d.exercises.map((ex) => ({
              exerciseId: ex.exerciseId,
              exerciseType: ex.exerciseType,
              ...(ex.supersetGroup ? { supersetGroup: ex.supersetGroup } : {}),
              restSeconds: Math.max(0, Number(ex.restSeconds) || 0),
              ...(ex.notes.trim() ? { notes: ex.notes.trim() } : {}),
              ...(ex.videos.length > 0 ? { videos: ex.videos } : {}),
              sets: Array.from({ length: Math.max(1, ex.sets) }, (_, i) => ({
                setNumber: i + 1,
                targetReps: parseNumericReps(ex.targetLabel),
                targetLabel: ex.targetLabel,
                ...(ex.targetWeightKg && Number(ex.targetWeightKg) > 0
                  ? { targetWeightKg: Number(ex.targetWeightKg) }
                  : {}),
              })),
            })),
      })),
    };

    try {
      if (savedPlanId) {
        if (mode === 'self') {
          await api.updateMyWorkoutPlan(savedPlanId, payload);
        } else {
          await api.updateWorkoutPlan(savedPlanId, payload);
        }
        setSavedMode('updated');
        toast.success('Workout plan updated');
      } else {
        const res =
          mode === 'self'
            ? await api.createMyWorkoutPlan(payload)
            : await api.createWorkoutPlan(payload);
        const newId = (res.data as any)?._id || (res.data as any)?.id;
        if (newId) setSavedPlanId(newId);
        setSavedMode('created');
        toast.success(mode === 'self' ? 'Personal workout plan saved & activated' : 'Workout template saved');
      }
      setDirty(false);
      setSaveDialogOpen(true);
      onPlanNameLoaded?.(name.trim());
    } catch (err: any) {
      toast.error(err.message || 'Could not save workout plan');
    } finally {
      setSaving(false);
    }
  };

  // Live summary metrics
  const totalExercises = days.reduce((s, d) => s + (d.isRestDay ? 0 : d.exercises.length), 0);
  const totalSets = days.reduce(
    (s, d) => s + (d.isRestDay ? 0 : d.exercises.reduce((es, e) => es + e.sets, 0)),
    0
  );
  const estMinutes = Math.round(
    days.reduce(
      (s, d) =>
        s +
        (d.isRestDay
          ? 0
          : d.exercises.reduce((es, e) => es + e.sets * (40 + e.restSeconds) / 60, 0)),
      0
    )
  );

  const currentDaySets = currentDay.isRestDay
    ? 0
    : currentDay.exercises.reduce((es, e) => es + e.sets, 0);

  const trainerLibraryFiltered = exerciseLibrary.filter((ex) => {
    const matchesMuscle =
      libMuscle === 'all' || String(ex.muscleGroup || '').toLowerCase() === libMuscle;
    const q = libQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      ex.name.toLowerCase().includes(q) ||
      String(ex.muscleGroup || '').toLowerCase().includes(q) ||
      String(ex.equipment || '').toLowerCase().includes(q);
    return matchesMuscle && matchesQuery;
  });

  if (!isSelf) {
    return (
      <form onSubmit={handleSave} className="space-y-4">
        {/* Top Bar matching reference mockup */}
        <div className="flex flex-col gap-3 rounded-lg border bg-card px-5 py-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Input
              id="wp-name"
              placeholder="Name this plan"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
              className="h-11 max-w-md rounded-md border-border bg-background px-3.5 text-base font-medium placeholder:text-muted-foreground/70"
            />
            <p className="text-xs text-muted-foreground">
              {[goal, level, `${durationWeeks || 8} weeks`].filter(Boolean).join(', ')}
              {dirty ? ' · Unsaved changes' : savedPlanId ? ' · Saved' : ''}
            </p>
          </div>

          <div className="flex flex-col items-start gap-1 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-background px-3.5 text-xs font-medium"
                onClick={() => setDetailsOpen(true)}
              >
                Edit details
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-background px-3.5 text-xs font-medium"
                onClick={() => setVideosOpen(true)}
              >
                Videos{planVideos.length > 0 ? ` (${planVideos.length})` : ' (optional)'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-background px-3.5 text-xs font-medium"
                onClick={() => setPreviewOpen(true)}
              >
                Preview as client
              </Button>
              {savedPlanId && (
                <AssignPlanDialog
                  planId={savedPlanId}
                  planName={name || 'Workout Plan'}
                  planType="workout"
                />
              )}
              <Button
                type="submit"
                size="sm"
                disabled={saving || !name.trim()}
                className="h-9 px-4 text-xs font-semibold"
              >
                {saving
                  ? 'Saving...'
                  : savedPlanId
                    ? 'Save changes'
                    : 'Save template'}
              </Button>
            </div>
            {!name.trim() && (
              <span className="text-[11px] text-muted-foreground">
                Add a plan name to save
              </span>
            )}
          </div>
        </div>

        {lastDeleted && (
          <div className="flex items-center justify-between rounded-lg border bg-muted/60 px-4 py-2 text-xs">
            <span>
              Removed <strong>{lastDeleted.row.name}</strong> from {days[lastDeleted.dayIdx]?.dayName}
            </span>
            <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={handleUndoDelete}>
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </Button>
          </div>
        )}

        {/* Two-Column Workbench */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
          {/* LEFT: Day Strip + Active Day Card */}
          <div className="min-w-0 space-y-4">
            {/* Week / Day Strip Card */}
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <span className="text-xs font-semibold text-foreground">
                  Week 1 of {durationWeeks || 8}
                  <span className="ml-2 font-normal text-muted-foreground">
                    · {days.length} day{days.length === 1 ? '' : 's'}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={handleAddDay}
                  >
                    <Plus className="h-3 w-3" />
                    Add day
                  </Button>
                  <Button
                    type="button"
                    variant={viewMode === 'schedule' ? 'default' : 'outline'}
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setViewMode((m) => (m === 'schedule' ? 'editor' : 'schedule'))}
                  >
                    {viewMode === 'schedule' ? 'Day editor' : 'Weekly view'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={handleCopyDay}
                  >
                    Copy day
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
                {days.map((d, idx) => {
                  const isActive = activeDayIdx === idx;
                  const shortDay = WEEKDAY_SHORT[d.dayOfWeek] || `D${idx + 1}`;
                  const subLabel = d.isRestDay
                    ? 'Rest'
                    : d.dayName.replace(/^Day\s+\d+\s*[—\-:]?\s*/i, '').trim() ||
                      `${d.exercises.length} ex`;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveDayIdx(idx);
                        setViewMode('editor');
                        setExpandedRowIdx(null);
                      }}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors',
                        isActive
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-background text-foreground hover:bg-muted/60'
                      )}
                    >
                      <span className="text-xs font-semibold leading-tight">{shortDay}</span>
                      <span
                        className={cn(
                          'mt-0.5 max-w-full truncate text-[10px] leading-tight',
                          isActive ? 'text-primary-foreground/85' : 'text-muted-foreground'
                        )}
                      >
                        {subLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Active Day Card OR Weekly Schedule Grid */}
            <Card className="overflow-hidden">
              {viewMode === 'schedule' ? (
                <CardContent className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                  {days.map((d, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActiveDayIdx(idx);
                        setViewMode('editor');
                      }}
                      className={cn(
                        'flex flex-col gap-2 rounded-lg border p-3.5 text-left transition-colors hover:border-primary/60',
                        activeDayIdx === idx ? 'border-primary bg-primary/5' : 'bg-background'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {WEEKDAY_SHORT[d.dayOfWeek] || `D${idx + 1}`}: {d.dayName}
                        </span>
                        <Badge variant={d.isRestDay ? 'secondary' : 'outline'} className="text-[10px] tabular-nums">
                          {d.isRestDay ? 'Rest' : `${d.exercises.length} ex`}
                        </Badge>
                      </div>
                      {d.isRestDay ? (
                        <p className="text-[11px] text-muted-foreground">Recovery &amp; mobility</p>
                      ) : d.exercises.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground">No exercises yet</p>
                      ) : (
                        <ul className="space-y-1 text-[11px] text-muted-foreground">
                          {d.exercises.map((ex, eIdx) => (
                            <li key={eIdx} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                {ex.supersetGroup ? `[SS-${ex.supersetGroup}] ` : ''}
                                {ex.name}
                              </span>
                              <span className="shrink-0 tabular-nums">
                                {ex.sets}×{ex.targetLabel}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </button>
                  ))}
                </CardContent>
              ) : (
                <>
                  {/* Day Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                      {editingDayTitle ? (
                        <div className="flex items-center gap-2">
                          <Input
                            autoFocus
                            value={currentDay.dayName}
                            onChange={(e) =>
                              updateCurrentDay((d) => ({ ...d, dayName: e.target.value }))
                            }
                            onBlur={() => setEditingDayTitle(false)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                setEditingDayTitle(false);
                              }
                            }}
                            className="h-8 w-52 text-sm font-semibold"
                          />
                          <Select
                            value={String(currentDay.dayOfWeek || 1)}
                            onValueChange={(v) =>
                              updateCurrentDay((d) => ({ ...d, dayOfWeek: Number(v) }))
                            }
                          >
                            <SelectTrigger className="h-8 w-28 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">Monday</SelectItem>
                              <SelectItem value="2">Tuesday</SelectItem>
                              <SelectItem value="3">Wednesday</SelectItem>
                              <SelectItem value="4">Thursday</SelectItem>
                              <SelectItem value="5">Friday</SelectItem>
                              <SelectItem value="6">Saturday</SelectItem>
                              <SelectItem value="7">Sunday</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingDayTitle(true)}
                          className="truncate text-left text-lg font-bold tracking-tight text-foreground hover:text-primary"
                          title="Click to rename day or change weekday"
                        >
                          {WEEKDAY_FULL[currentDay.dayOfWeek] || `Day ${activeDayIdx + 1}`}:{' '}
                          {currentDay.dayName}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant={currentDay.isRestDay ? 'secondary' : 'outline'}
                        size="sm"
                        className="h-8 px-3 text-xs"
                        onClick={() =>
                          updateCurrentDay((d) => ({ ...d, isRestDay: !d.isRestDay }))
                        }
                      >
                        {currentDay.isRestDay ? 'Training day' : 'Rest day'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-xs"
                        onClick={handleCopyDay}
                      >
                        Copy day
                      </Button>
                      {days.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={handleDeleteDay}
                          title="Delete day"
                          aria-label="Delete day"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Day Exercises Body */}
                  <div className="px-5 py-2">
                    {currentDay.isRestDay ? (
                      <div className="my-4 rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                        Marked as a <strong>Rest / Recovery Day</strong>.
                      </div>
                    ) : (
                      <>
                        {currentDay.exercises.length === 0 ? (
                          <div className="my-4 rounded-lg border border-dashed py-10 text-center">
                            <p className="text-sm font-medium text-foreground">
                              No exercises added yet
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Click <strong>+</strong> in the Exercise library on the right, or use the button below.
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-border/80">
                            {currentDay.exercises.map((ex, idx) => {
                              const isExpanded = expandedRowIdx === idx;
                              return (
                                <div
                                  key={`${ex.exerciseId}-${idx}`}
                                  className={cn(
                                    'py-4',
                                    ex.supersetGroup && 'border-l-2 border-l-primary pl-3'
                                  )}
                                >
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    {/* Left: Name + Muscle subtitle */}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="truncate text-sm font-semibold text-foreground">
                                          {ex.name}
                                        </span>
                                        {ex.supersetGroup && (
                                          <Badge variant="secondary" className="text-[10px]">
                                            SS-{ex.supersetGroup}
                                          </Badge>
                                        )}
                                        {ex.videos.length > 0 && (
                                          <Badge variant="outline" className="gap-1 text-[10px]">
                                            <Video className="h-2.5 w-2.5" />
                                            {ex.videos.length}
                                          </Badge>
                                        )}
                                        {ex.notes && (
                                          <Badge variant="outline" className="gap-1 text-[10px]">
                                            <StickyNote className="h-2.5 w-2.5" />
                                            Note
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="mt-0.5 text-xs capitalize text-muted-foreground">
                                        {ex.muscleGroup
                                          ? String(ex.muscleGroup).replace('_', ' ')
                                          : 'Exercise'}
                                        {ex.equipment ? ` · ${ex.equipment}` : ''}
                                      </div>
                                    </div>

                                    {/* Right: Sets | Reps | Load (kg) | Rest (s) | More | × */}
                                    <div className="flex flex-wrap items-end gap-2">
                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-medium text-muted-foreground">
                                          Sets
                                        </label>
                                        <Input
                                          type="number"
                                          min="1"
                                          value={ex.sets}
                                          onChange={(e) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx
                                                  ? {
                                                      ...row,
                                                      sets: Math.max(1, Number(e.target.value) || 1),
                                                    }
                                                  : row
                                              ),
                                            }))
                                          }
                                          className="h-9 w-14 rounded-md px-2 text-sm tabular-nums"
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-medium text-muted-foreground">
                                          {ex.exerciseType === 'time'
                                            ? 'Time'
                                            : ex.exerciseType === 'distance'
                                              ? 'Dist'
                                              : 'Reps'}
                                        </label>
                                        <Input
                                          value={ex.targetLabel}
                                          placeholder={
                                            ex.exerciseType === 'time'
                                              ? '45s'
                                              : ex.exerciseType === 'distance'
                                                ? '500m'
                                                : '8-12'
                                          }
                                          onChange={(e) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx
                                                  ? { ...row, targetLabel: e.target.value }
                                                  : row
                                              ),
                                            }))
                                          }
                                          className="h-9 w-[72px] rounded-md px-2 text-sm tabular-nums"
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-medium text-muted-foreground">
                                          Load (kg)
                                        </label>
                                        <Input
                                          type="number"
                                          min="0"
                                          step="2.5"
                                          placeholder="—"
                                          value={ex.targetWeightKg || ''}
                                          onChange={(e) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx
                                                  ? { ...row, targetWeightKg: e.target.value }
                                                  : row
                                              ),
                                            }))
                                          }
                                          className="h-9 w-[72px] rounded-md px-2 text-sm tabular-nums"
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-medium text-muted-foreground">
                                          Rest (s)
                                        </label>
                                        <Input
                                          type="number"
                                          min="0"
                                          step="15"
                                          value={ex.restSeconds}
                                          onChange={(e) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx
                                                  ? {
                                                      ...row,
                                                      restSeconds: Math.max(
                                                        0,
                                                        Number(e.target.value) || 0
                                                      ),
                                                    }
                                                  : row
                                              ),
                                            }))
                                          }
                                          className="h-9 w-[68px] rounded-md px-2 text-sm tabular-nums"
                                        />
                                      </div>

                                      <Button
                                        type="button"
                                        variant={isExpanded ? 'secondary' : 'outline'}
                                        size="icon"
                                        className="h-9 w-9 shrink-0"
                                        title="More options (type, superset, note, videos, reorder)"
                                        onClick={() =>
                                          setExpandedRowIdx(isExpanded ? null : idx)
                                        }
                                      >
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>

                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-9 w-9 shrink-0 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                                        title="Remove exercise"
                                        aria-label="Remove exercise"
                                        onClick={() => deleteRow(idx)}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Expandable Secondary Controls (keeps primary view ultra-clean) */}
                                  {isExpanded && (
                                    <div className="mt-3 space-y-3 rounded-md border bg-muted/25 p-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-medium text-muted-foreground">Type:</span>
                                          {(['reps', 'time', 'distance'] as const).map((t) => (
                                            <button
                                              key={t}
                                              type="button"
                                              onClick={() =>
                                                updateCurrentDay((d) => ({
                                                  ...d,
                                                  exercises: d.exercises.map((row, i) =>
                                                    i === idx
                                                      ? {
                                                          ...row,
                                                          exerciseType: t,
                                                          targetLabel:
                                                            t === 'time'
                                                              ? '45s'
                                                              : t === 'distance'
                                                                ? '500m'
                                                                : '10',
                                                        }
                                                      : row
                                                  ),
                                                }))
                                              }
                                              className={cn(
                                                'rounded border px-2 py-0.5 capitalize',
                                                ex.exerciseType === t
                                                  ? 'border-primary bg-primary text-primary-foreground'
                                                  : 'bg-background text-muted-foreground hover:text-foreground'
                                              )}
                                            >
                                              {t}
                                            </button>
                                          ))}
                                          <span className="ml-2 font-medium text-muted-foreground">
                                            Superset:
                                          </span>
                                          {(['', 'A', 'B', 'C'] as const).map((grp) => (
                                            <button
                                              key={grp || 'none'}
                                              type="button"
                                              onClick={() =>
                                                updateCurrentDay((d) => ({
                                                  ...d,
                                                  exercises: d.exercises.map((row, i) =>
                                                    i === idx
                                                      ? { ...row, supersetGroup: grp || null }
                                                      : row
                                                  ),
                                                }))
                                              }
                                              className={cn(
                                                'rounded border px-2 py-0.5',
                                                (ex.supersetGroup || '') === grp
                                                  ? 'border-primary bg-primary/10 font-semibold text-primary'
                                                  : 'bg-background text-muted-foreground hover:text-foreground'
                                              )}
                                            >
                                              {grp ? `SS-${grp}` : 'None'}
                                            </button>
                                          ))}
                                        </div>

                                        <div className="flex items-center gap-1">
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2 text-xs"
                                            disabled={idx === 0}
                                            onClick={() => moveRow(idx, -1)}
                                          >
                                            <ArrowUp className="h-3 w-3" /> Up
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2 text-xs"
                                            disabled={idx === currentDay.exercises.length - 1}
                                            onClick={() => moveRow(idx, 1)}
                                          >
                                            <ArrowDown className="h-3 w-3" /> Down
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2 text-xs"
                                            onClick={() => duplicateRow(idx)}
                                          >
                                            <Copy className="h-3 w-3" /> Duplicate
                                          </Button>
                                        </div>
                                      </div>

                                      <div className="space-y-1">
                                        <Label className="text-[11px] text-muted-foreground">
                                          Coaching cue / note
                                        </Label>
                                        <Input
                                          className="h-8 bg-background text-xs"
                                          placeholder="e.g., 3s slow eccentric, stop if knee hurts"
                                          value={ex.notes}
                                          onChange={(e) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx ? { ...row, notes: e.target.value } : row
                                              ),
                                            }))
                                          }
                                        />
                                      </div>

                                      <div className="rounded-md border bg-background p-2.5">
                                        <VideoMediaManager
                                          compact
                                          allowUpload
                                          videos={ex.videos}
                                          onChange={(nextVideos) =>
                                            updateCurrentDay((d) => ({
                                              ...d,
                                              exercises: d.exercises.map((row, i) =>
                                                i === idx ? { ...row, videos: nextVideos } : row
                                              ),
                                            }))
                                          }
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="pb-4 pt-3">
                          <Button
                            type="button"
                            variant="outline"
                            className="h-10 w-full bg-background text-xs font-semibold"
                            onClick={() => setPickerOpen(true)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add exercise
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </Card>

            {/* Footer Summary Line */}
            <p className="px-1 text-xs text-muted-foreground tabular-nums">
              {currentDay.exercises.length} exercise{currentDay.exercises.length === 1 ? '' : 's'},{' '}
              {currentDaySets} set{currentDaySets === 1 ? '' : 's'} today
            </p>
          </div>

          {/* RIGHT: Sticky Exercise Library Sidebar */}
          <Card className="lg:sticky lg:top-4">
            <CardHeader className="space-y-3 pb-3">
              <CardTitle className="text-sm font-semibold">Exercise library</CardTitle>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={libQuery}
                  onChange={(e) => setLibQuery(e.target.value)}
                  placeholder="Search exercises"
                  className="h-9 bg-background pl-8 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LIBRARY_MUSCLE_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setLibMuscle(f.key)}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      libMuscle === f.key
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="max-h-[540px] divide-y divide-border/70 overflow-y-auto px-4 pb-3 pt-0">
              {trainerLibraryFiltered.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No matching exercises.
                </p>
              ) : (
                trainerLibraryFiltered.slice(0, 40).map((ex) => {
                  const id = String(ex._id || ex.id || ex.name);
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-foreground">
                          {ex.name}
                        </div>
                        <div className="truncate text-[11px] capitalize text-muted-foreground">
                          {String(ex.muscleGroup || '').replace('_', ' ')}
                          {ex.equipment ? `, ${ex.equipment}` : ''}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7 shrink-0 bg-background hover:border-primary hover:bg-primary hover:text-primary-foreground"
                        title={`Add ${ex.name} to ${currentDay.dayName}`}
                        aria-label={`Add ${ex.name}`}
                        onClick={() => handleAddExercises([ex])}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Edit Details Modal */}
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Plan details</DialogTitle>
              <DialogDescription>
                Configure goal, difficulty level, duration, category, and overview notes.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="modal-wp-goal" className="text-xs">Goal</Label>
                  <Input
                    id="modal-wp-goal"
                    value={goal}
                    onChange={(e) => {
                      setGoal(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="Hypertrophy & Strength"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Level</Label>
                  <Select
                    value={level}
                    onValueChange={(v) => {
                      setLevel(v as 'beginner' | 'intermediate' | 'advanced');
                      setDirty(true);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="modal-wp-weeks" className="text-xs">Duration (weeks)</Label>
                  <Input
                    id="modal-wp-weeks"
                    type="number"
                    min="1"
                    max="52"
                    value={durationWeeks}
                    onChange={(e) => {
                      setDurationWeeks(e.target.value);
                      setDirty(true);
                    }}
                    className="tabular-nums"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">Category</Label>
                  <Select
                    value={category}
                    onValueChange={(v) => {
                      setCategory(v as WorkoutCategory);
                      setDirty(true);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(WorkoutCategory).map((c) => (
                        <SelectItem key={c} value={c} className="uppercase">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="modal-wp-desc" className="text-xs">
                    Coach description / overview (optional)
                  </Label>
                  <Textarea
                    id="modal-wp-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="Warm up 5 mins before lifting. Focus on controlled eccentric tempo..."
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={() => setDetailsOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Plan Coaching Videos Modal */}
        <Dialog open={videosOpen} onOpenChange={setVideosOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Plan coaching videos</DialogTitle>
              <DialogDescription>
                Upload walkthroughs directly to Cloudinary or paste YouTube Unlisted URLs.
              </DialogDescription>
            </DialogHeader>
            <VideoMediaManager
              videos={planVideos}
              onChange={(next) => {
                setPlanVideos(next);
                setDirty(true);
              }}
              title="Coaching Videos"
              description="Shown on your client's workout overview."
            />
            <div className="flex justify-end">
              <Button type="button" size="sm" onClick={() => setVideosOpen(false)}>
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Searchable Exercise Picker Modal */}
        <ExercisePickerModal
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          exercises={exerciseLibrary}
          mode={mode}
          onAddExercises={handleAddExercises}
          onExerciseCreated={(created) =>
            setExerciseLibrary((prev) => [created, ...prev])
          }
        />

        {/* Preview as Client Modal */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{name || 'Workout Plan'} — Client Preview</DialogTitle>
              <DialogDescription>
                {description || `${goal} • ${level} • ${durationWeeks} weeks`}
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {days.map((d, i) => (
                <div key={i} className="space-y-2 rounded-lg border p-3">
                  <div className="font-semibold text-foreground">{d.dayName}</div>
                  {d.isRestDay ? (
                    <div className="text-xs text-muted-foreground">Rest &amp; Recovery Day</div>
                  ) : d.exercises.length === 0 ? (
                    <div className="text-xs text-muted-foreground">No exercises added</div>
                  ) : (
                    d.exercises.map((ex, j) => (
                      <div key={j} className="border-t pt-2 text-xs">
                        <div className="font-medium text-foreground">{ex.name}</div>
                        <div className="tabular-nums text-muted-foreground">
                          {ex.sets} sets × {ex.targetLabel} • {formatRest(ex.restSeconds)} rest
                        </div>
                        {ex.notes && (
                          <div className="mt-0.5 text-primary">Coach note: {ex.notes}</div>
                        )}
                        {ex.videos.length > 0 && (
                          <div className="mt-0.5 text-muted-foreground">
                            {ex.videos.length} custom video(s) attached
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Save Success Modal */}
        <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-success" />
                {savedMode === 'updated' ? 'Workout Plan Updated' : 'Workout Template Saved'}
              </DialogTitle>
              <DialogDescription>
                &ldquo;{name || 'Workout Plan'}&rdquo; is saved with {days.length} day(s) and{' '}
                {planVideos.length} plan coaching video(s). Assign it to a client now or continue
                editing.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button asChild variant="outline">
                <Link href="/plans">Back to Plans</Link>
              </Button>
              <Button type="button" variant="outline" onClick={() => setSaveDialogOpen(false)}>
                Keep Editing
              </Button>
              {savedPlanId && (
                <AssignPlanDialog
                  planId={savedPlanId}
                  planName={name || 'Workout Plan'}
                  planType="workout"
                  onAssigned={() => setSaveDialogOpen(false)}
                />
              )}
            </div>
          </DialogContent>
        </Dialog>
      </form>
    );
  }

  return (
    <form onSubmit={handleSave} className={cn('space-y-6', isSelf && 'pb-28 md:pb-10')}>
      {lastDeleted && (
        <div
          className={cn(
            'flex items-center justify-between px-4 py-2.5 text-xs',
            isSelf
              ? 'rounded-2xl border border-amber-200/80 bg-amber-50/90 text-amber-900 shadow-sm dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100'
              : 'rounded-lg border bg-muted/60'
          )}
        >
          <span>
            Removed <strong>{lastDeleted.row.name}</strong> from {days[lastDeleted.dayIdx]?.dayName}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(isSelf && 'h-8 rounded-full bg-white px-3 dark:bg-card')}
            onClick={handleUndoDelete}
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
        </div>
      )}

      {/* Plan-Level Metadata */}
      {isSelf ? (
        <section className="overflow-hidden rounded-[26px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] dark:bg-card">
          {/* Blue Gradient Live Hero Preview matching Workout Overview */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#1e6ae1] to-[#11429a]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/workout-active-hero.jpg"
              alt={name || 'Workout plan preview'}
              className="absolute inset-0 h-full w-full object-cover object-right opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1e6ae1]/95 via-[#1857c0]/75 to-transparent" />
            <div className="relative flex min-h-[8.5rem] flex-col justify-between gap-3 p-4 text-white sm:min-h-[9rem] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm">
                    {category}
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold capitalize backdrop-blur-sm">
                    {level}
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tabular-nums backdrop-blur-sm">
                    {durationWeeks || 8} wk
                  </span>
                </div>
                {dirty && (
                  <span className="rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm">
                    Unsaved changes
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h2 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">
                  {name.trim() || 'Untitled Workout Plan'}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-white/90 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell className="h-3.5 w-3.5" />
                    {days.length} {days.length === 1 ? 'day (daily)' : 'days / week'}
                  </span>
                  <span>·</span>
                  <span>{totalExercises} exercises</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    ~{estMinutes} min
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="wp-name" className="text-xs font-bold text-slate-700 dark:text-foreground">
                  Plan Name
                </Label>
                <Input
                  id="wp-name"
                  placeholder="e.g., 4-Day Push Pull Legs"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setDirty(true);
                  }}
                  className="h-10 rounded-2xl border-slate-200 bg-slate-50/70 focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="wp-goal" className="text-xs font-bold text-slate-700 dark:text-foreground">
                  Goal
                </Label>
                <Input
                  id="wp-goal"
                  placeholder="Fat Loss / Hypertrophy"
                  value={goal}
                  onChange={(e) => {
                    setGoal(e.target.value);
                    setDirty(true);
                  }}
                  className="h-10 rounded-2xl border-slate-200 bg-slate-50/70 focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">Level</Label>
                <Select
                  value={level}
                  onValueChange={(v) => {
                    setLevel(v as 'beginner' | 'intermediate' | 'advanced');
                    setDirty(true);
                  }}
                >
                  <SelectTrigger className="h-10 rounded-2xl border-slate-200 bg-slate-50/70 dark:border-border dark:bg-muted/40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="wp-weeks" className="text-xs font-bold text-slate-700 dark:text-foreground">
                  Weeks
                </Label>
                <Input
                  id="wp-weeks"
                  type="number"
                  min="1"
                  max="52"
                  value={durationWeeks}
                  onChange={(e) => {
                    setDurationWeeks(e.target.value);
                    setDirty(true);
                  }}
                  className="h-10 rounded-2xl border-slate-200 bg-slate-50/70 tabular-nums focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-8">
                <Label htmlFor="wp-desc" className="text-xs font-bold text-slate-700 dark:text-foreground">
                  Notes / Overview (optional)
                </Label>
                <Textarea
                  id="wp-desc"
                  rows={2}
                  placeholder="Warm up 5 mins before lifting. Focus on controlled eccentric tempo..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setDirty(true);
                  }}
                  className="rounded-2xl border-slate-200 bg-slate-50/70 focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-4">
                <Label className="text-xs font-bold text-slate-700 dark:text-foreground">
                  Workout Category
                </Label>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    setCategory(v as WorkoutCategory);
                    setDirty(true);
                  }}
                >
                  <SelectTrigger className="h-10 rounded-2xl border-slate-200 bg-slate-50/70 dark:border-border dark:bg-muted/40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {Object.values(WorkoutCategory).map((c) => (
                      <SelectItem key={c} value={c} className="uppercase">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Plan Details</CardTitle>
            {dirty && <Badge variant="warning">Unsaved changes</Badge>}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="wp-name">Plan Name</Label>
                <Input
                  id="wp-name"
                  placeholder="e.g., 4-Day Push Pull Legs"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setDirty(true);
                  }}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="wp-goal">Goal</Label>
                <Input
                  id="wp-goal"
                  placeholder="Fat Loss / Hypertrophy"
                  value={goal}
                  onChange={(e) => {
                    setGoal(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Level</Label>
                <Select
                  value={level}
                  onValueChange={(v) => {
                    setLevel(v as 'beginner' | 'intermediate' | 'advanced');
                    setDirty(true);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="wp-weeks">Weeks</Label>
                <Input
                  id="wp-weeks"
                  type="number"
                  min="1"
                  max="52"
                  value={durationWeeks}
                  onChange={(e) => {
                    setDurationWeeks(e.target.value);
                    setDirty(true);
                  }}
                  className="tabular-nums"
                />
              </div>
            </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="wp-desc">Coach Description / Overview (optional)</Label>
                <Textarea
                  id="wp-desc"
                  rows={2}
                  placeholder="Warm up 5 mins before lifting. Focus on controlled eccentric tempo..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="space-y-1.5 sm:max-w-xs">
                <Label>Workout Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    setCategory(v as WorkoutCategory);
                    setDirty(true);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(WorkoutCategory).map((c) => (
                      <SelectItem key={c} value={c} className="uppercase">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
          </CardContent>
        </Card>
      )}

      {/* Plan-Level Coaching Videos handled in trainer workbench modal above */}

      {/* Multi-Day Tabs & Exercise Rows */}
      <Card
        className={cn(
          isSelf &&
            'overflow-hidden rounded-[26px] border-0 bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card'
        )}
      >
        <CardHeader
          className={cn(
            'space-y-3 border-b pb-4',
            isSelf && 'border-slate-100 p-5 dark:border-border sm:p-6'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className={cn('flex flex-wrap items-center gap-1.5', isSelf && 'gap-2')}>
              {days.map((d, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveDayIdx(idx)}
                  className={cn(
                    'text-xs font-semibold transition-all',
                    isSelf
                      ? 'rounded-full px-4 py-2'
                      : 'rounded-md border px-3 py-1.5 font-medium',
                    activeDayIdx === idx
                      ? isSelf
                        ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                        : 'border-primary bg-primary text-primary-foreground'
                      : isSelf
                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                        : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {d.dayName}
                  {d.isRestDay && ' (Rest)'}
                </button>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  isSelf &&
                    'h-8 rounded-full border-dashed border-emerald-400/80 bg-emerald-50/60 px-3.5 text-xs font-bold text-[#2e7d32] hover:bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300'
                )}
                onClick={handleAddDay}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Day
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={viewMode === 'schedule' ? 'default' : 'outline'}
                size="sm"
                className={cn(
                  isSelf && 'h-8 rounded-full px-3.5 text-xs font-semibold',
                  isSelf &&
                    viewMode === 'schedule' &&
                    'bg-[#101828] text-white hover:bg-[#1e293b] dark:bg-primary'
                )}
                onClick={() =>
                  setViewMode((m) => (m === 'schedule' ? 'editor' : 'schedule'))
                }
              >
                <Calendar className="h-3.5 w-3.5" />
                {viewMode === 'schedule' ? 'Back to Day Editor' : 'Weekly Schedule'}
              </Button>
              <Button
                type="button"
                variant={currentDay.isRestDay ? 'secondary' : 'outline'}
                size="sm"
                className={cn(
                  isSelf && 'h-8 rounded-full px-3.5 text-xs font-semibold',
                  isSelf &&
                    currentDay.isRestDay &&
                    'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300'
                )}
                onClick={() =>
                  updateCurrentDay((d) => ({ ...d, isRestDay: !d.isRestDay }))
                }
              >
                {isSelf && <Moon className="h-3.5 w-3.5" />}
                {currentDay.isRestDay ? 'Mark as Training Day' : 'Mark as Rest Day'}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="day-rename" className="shrink-0 text-xs font-medium text-muted-foreground">
                  Day Title:
                </Label>
                <Input
                  id="day-rename"
                  className={cn(
                    'h-8 w-44 text-sm sm:w-56',
                    isSelf &&
                      'h-9 rounded-xl border-slate-200 bg-slate-50/70 focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40'
                  )}
                  value={currentDay.dayName}
                  onChange={(e) =>
                    updateCurrentDay((d) => ({ ...d, dayName: e.target.value }))
                  }
                />
              </div>

              <div className="flex items-center gap-2">
                <Label className="shrink-0 text-xs font-medium text-muted-foreground">Scheduled Day:</Label>
                <Select
                  value={String(currentDay.dayOfWeek || 1)}
                  onValueChange={(v) =>
                    updateCurrentDay((d) => ({ ...d, dayOfWeek: Number(v) }))
                  }
                >
                  <SelectTrigger
                    className={cn(
                      'h-8 w-32 text-xs',
                      isSelf &&
                        'h-9 rounded-xl border-slate-200 bg-slate-50/70 dark:border-border dark:bg-muted/40'
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className={cn(isSelf && 'rounded-2xl')}>
                    <SelectItem value="1">Monday</SelectItem>
                    <SelectItem value="2">Tuesday</SelectItem>
                    <SelectItem value="3">Wednesday</SelectItem>
                    <SelectItem value="4">Thursday</SelectItem>
                    <SelectItem value="5">Friday</SelectItem>
                    <SelectItem value="6">Saturday</SelectItem>
                    <SelectItem value="7">Sunday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(isSelf && 'h-8 rounded-full px-3.5 text-xs font-semibold')}
                onClick={handleCopyDay}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Day
              </Button>
              {days.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn(
                    isSelf &&
                      'h-8 rounded-full px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/10'
                  )}
                  onClick={handleDeleteDay}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  Delete Day
                </Button>
              )}
            </div>
          </div>
          {days.length === 1 && (
            <p
              className={cn(
                'text-[11px]',
                isSelf
                  ? 'rounded-2xl bg-emerald-50/80 px-3.5 py-2 text-[#2e7d32] dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'text-muted-foreground'
              )}
            >
              Single-day plans repeat daily across the schedule. Click <strong>Add Day</strong> above to customize different exercises for each weekday.
            </p>
          )}
        </CardHeader>

        <CardContent className={cn('space-y-4 pt-5', isSelf && 'p-5 sm:p-6')}>
          {viewMode === 'schedule' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {days.map((d, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveDayIdx(idx);
                    setViewMode('editor');
                  }}
                  className={cn(
                    'flex flex-col gap-2.5 border p-3.5 text-left transition-all',
                    isSelf
                      ? 'rounded-[22px] bg-slate-50/60 hover:-translate-y-0.5 hover:bg-white hover:shadow-md dark:bg-muted/30 dark:hover:bg-card'
                      : 'rounded-lg hover:border-primary/60',
                    activeDayIdx === idx
                      ? isSelf
                        ? 'border-[#4ea854] bg-emerald-50/40 ring-2 ring-[#4ea854]/20 dark:bg-emerald-500/10'
                        : 'border-primary bg-primary/5'
                      : isSelf
                        ? 'border-slate-200/80 dark:border-border'
                        : 'bg-background/60'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {isSelf && (
                        <span className="inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 shadow-sm dark:bg-card dark:text-muted-foreground">
                          {days.length === 1 ? 'Daily' : WEEKDAY_SHORT[d.dayOfWeek] || `Day ${idx + 1}`}
                        </span>
                      )}
                      <div className={cn('truncate text-xs font-bold text-foreground', isSelf && 'mt-1.5 text-sm')}>
                        {d.dayName}
                      </div>
                    </div>
                    {d.isRestDay ? (
                      <Badge
                        variant="secondary"
                        className={cn(
                          'text-[10px]',
                          isSelf && 'rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                        )}
                      >
                        Rest
                      </Badge>
                    ) : (
                      <Badge variant="outline" className={cn('text-[10px] tabular-nums', isSelf && 'rounded-full')}>
                        {d.exercises.length} ex
                      </Badge>
                    )}
                  </div>
                  {d.isRestDay ? (
                    <p className="text-[11px] text-muted-foreground">Recovery &amp; mobility day</p>
                  ) : d.exercises.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">No exercises yet</p>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-muted-foreground">
                      {d.exercises.map((ex, eIdx) => (
                        <li key={eIdx} className="flex items-center justify-between gap-1 truncate">
                          <span className="truncate">
                            {ex.supersetGroup ? `[SS-${ex.supersetGroup}] ` : ''}
                            {ex.name}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums">
                            {ex.sets}×{ex.targetLabel}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </button>
              ))}
            </div>
          ) : currentDay.isRestDay ? (
            isSelf ? (
              <div className="relative overflow-hidden rounded-[24px] bg-slate-800 px-6 py-12 text-center text-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/workout-rest-hero.jpg"
                  alt="Rest day"
                  className="absolute inset-0 h-full w-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/60 to-slate-900/40" />
                <div className="relative space-y-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                    <Moon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-extrabold">Rest &amp; Recovery Day</h3>
                  <p className="mx-auto max-w-xs text-xs text-white/80">
                    Focus on stretching, hydration, and sleep so you come back stronger.
                  </p>
                  <button
                    type="button"
                    onClick={() => updateCurrentDay((d) => ({ ...d, isRestDay: false }))}
                    className="mt-2 inline-flex h-9 items-center rounded-full bg-white px-4 text-xs font-bold text-slate-900 shadow hover:bg-slate-100"
                  >
                    Switch to Training Day
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                This day is marked as a <strong>Rest / Recovery Day</strong>.
              </div>
            )
          ) : isSelf ? (
            <>
              {currentDay.exercises.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center dark:border-border dark:bg-muted/20">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#4ea854] dark:bg-emerald-500/15">
                    <Dumbbell className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-foreground">
                    No exercises on {currentDay.dayName} yet
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-muted-foreground">
                    Pick movements from the library or create your own custom exercise to build this session.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {currentDay.exercises.map((ex, idx) => (
                    <div
                      key={`${ex.exerciseId}-${idx}`}
                      className={cn(
                        'space-y-3 rounded-[22px] border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:bg-white hover:shadow-sm dark:border-border dark:bg-muted/20 dark:hover:bg-card',
                        ex.supersetGroup && 'border-l-4 border-l-[#1e6ae1]'
                      )}
                    >
                      {/* Top row: numbered blue circle + thumbnail + name + actions */}
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1e6ae1] text-xs font-extrabold text-white shadow-sm tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-200 sm:h-14 sm:w-20">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getExerciseThumbUrl(ex.name, ex.muscleGroup, ex.videos)}
                              alt={ex.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-sm font-extrabold text-slate-900 sm:text-base dark:text-foreground">
                                {ex.name}
                              </span>
                              {ex.supersetGroup && (
                                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#1e6ae1] dark:bg-blue-500/20 dark:text-blue-300">
                                  SS-{ex.supersetGroup}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-muted-foreground">
                              {ex.muscleGroup && (
                                <span className="capitalize">
                                  {String(ex.muscleGroup).replace('_', ' ')}
                                </span>
                              )}
                              {ex.equipment && <span>· {ex.equipment}</span>}
                              <span className="font-semibold text-[#2e7d32] tabular-nums dark:text-emerald-400">
                                · {ex.sets} × {ex.targetLabel}
                                {ex.exerciseType === 'reps' ? ' reps' : ''} · {formatRest(ex.restSeconds)} rest
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-1">
                          <button
                            type="button"
                            title="Move up"
                            disabled={idx === 0}
                            onClick={() => moveRow(idx, -1)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 sm:h-8 sm:w-8 dark:border-border dark:bg-card dark:text-muted-foreground"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            disabled={idx === currentDay.exercises.length - 1}
                            onClick={() => moveRow(idx, 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 sm:h-8 sm:w-8 dark:border-border dark:bg-card dark:text-muted-foreground"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate"
                            onClick={() => duplicateRow(idx)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 sm:h-8 sm:w-8 dark:border-border dark:bg-card dark:text-muted-foreground"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => deleteRow(idx)}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-200 bg-white text-rose-500 transition-colors hover:bg-rose-50 sm:h-8 sm:w-8 dark:border-rose-500/30 dark:bg-card"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Controls grid */}
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12 sm:items-end">
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground">
                            Type
                          </label>
                          <Select
                            value={ex.exerciseType}
                            onValueChange={(v) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        exerciseType: v as ExerciseType,
                                        targetLabel:
                                          v === 'time' ? '45s' : v === 'distance' ? '500m' : '10',
                                      }
                                    : row
                                ),
                              }))
                            }
                          >
                            <SelectTrigger className="h-9 rounded-xl border-slate-200 bg-white text-xs dark:border-border dark:bg-card">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                              <SelectItem value="reps">Reps</SelectItem>
                              <SelectItem value="time">Time (sec)</SelectItem>
                              <SelectItem value="distance">Distance</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1 sm:col-span-3">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground">
                            Sets
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Decrease sets"
                              onClick={() =>
                                updateCurrentDay((d) => ({
                                  ...d,
                                  exercises: d.exercises.map((row, i) =>
                                    i === idx ? { ...row, sets: Math.max(1, row.sets - 1) } : row
                                  ),
                                }))
                              }
                              className="flex h-9 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 sm:w-9 dark:border-border dark:bg-card dark:text-foreground"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <Input
                              type="number"
                              min="1"
                              className="h-9 min-w-0 flex-1 rounded-xl border-slate-200 bg-white px-1 text-center text-base font-bold tabular-nums focus-visible:ring-[#4ea854] sm:text-xs dark:border-border dark:bg-card"
                              value={ex.sets}
                              onChange={(e) =>
                                updateCurrentDay((d) => ({
                                  ...d,
                                  exercises: d.exercises.map((row, i) =>
                                    i === idx
                                      ? { ...row, sets: Math.max(1, Number(e.target.value) || 1) }
                                      : row
                                  ),
                                }))
                              }
                            />
                            <button
                              type="button"
                              aria-label="Increase sets"
                              onClick={() =>
                                updateCurrentDay((d) => ({
                                  ...d,
                                  exercises: d.exercises.map((row, i) =>
                                    i === idx ? { ...row, sets: row.sets + 1 } : row
                                  ),
                                }))
                              }
                              className="flex h-9 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 sm:w-9 dark:border-border dark:bg-card dark:text-foreground"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1 sm:col-span-3">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground">
                            Target
                          </label>
                          <Input
                            className="h-9 rounded-xl border-slate-200 bg-white text-base font-medium tabular-nums focus-visible:ring-[#4ea854] sm:text-xs dark:border-border dark:bg-card"
                            placeholder={
                              ex.exerciseType === 'time'
                                ? '45s'
                                : ex.exerciseType === 'distance'
                                ? '500m'
                                : '8-12'
                            }
                            value={ex.targetLabel}
                            onChange={(e) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, targetLabel: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground">
                            Rest (sec)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="15"
                            className="h-9 rounded-xl border-slate-200 bg-white px-2.5 text-xs tabular-nums focus-visible:ring-[#4ea854] dark:border-border dark:bg-card"
                            value={ex.restSeconds}
                            onChange={(e) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx
                                    ? { ...row, restSeconds: Math.max(0, Number(e.target.value) || 0) }
                                    : row
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="col-span-2 space-y-1 sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground">
                            Target wt (kg)
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="2.5"
                            placeholder="Optional"
                            className="h-9 rounded-xl border-slate-200 bg-white px-2.5 text-xs tabular-nums focus-visible:ring-[#4ea854] dark:border-border dark:bg-card"
                            value={ex.targetWeightKg || ''}
                            onChange={(e) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, targetWeightKg: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </div>
                      </div>

                      {/* Pill quick-picks & video/note toggles */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] dark:border-border">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-500">Circuit / SS:</span>
                          {(['', 'A', 'B', 'C'] as const).map((grp) => (
                            <button
                              key={grp || 'none'}
                              type="button"
                              onClick={() =>
                                updateCurrentDay((d) => ({
                                  ...d,
                                  exercises: d.exercises.map((row, i) =>
                                    i === idx ? { ...row, supersetGroup: grp || null } : row
                                  ),
                                }))
                              }
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors',
                                (ex.supersetGroup || '') === grp
                                  ? 'bg-[#1e6ae1] text-white'
                                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground dark:ring-border'
                              )}
                            >
                              {grp ? `SS-${grp}` : 'None'}
                            </button>
                          ))}
                          <span className="ml-1 font-semibold text-slate-500">Rest:</span>
                          {[30, 60, 90, 120].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() =>
                                updateCurrentDay((d) => ({
                                  ...d,
                                  exercises: d.exercises.map((row, i) =>
                                    i === idx ? { ...row, restSeconds: sec } : row
                                  ),
                                }))
                              }
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors',
                                ex.restSeconds === sec
                                  ? 'bg-emerald-100 text-[#2e7d32] dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground dark:ring-border'
                              )}
                            >
                              {sec}s
                            </button>
                          ))}
                          {ex.exerciseType === 'reps' && (
                            <>
                              <span className="ml-1 font-semibold text-slate-500">Reps:</span>
                              {['8-12', '12-15', 'AMRAP'].map((repOpt) => (
                                <button
                                  key={repOpt}
                                  type="button"
                                  onClick={() =>
                                    updateCurrentDay((d) => ({
                                      ...d,
                                      exercises: d.exercises.map((row, i) =>
                                        i === idx ? { ...row, targetLabel: repOpt } : row
                                      ),
                                    }))
                                  }
                                  className={cn(
                                    'rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors',
                                    ex.targetLabel === repOpt
                                      ? 'bg-emerald-100 text-[#2e7d32] dark:bg-emerald-500/20 dark:text-emerald-300'
                                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground dark:ring-border'
                                  )}
                                >
                                  {repOpt}
                                </button>
                              ))}
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, showVideos: !row.showVideos } : row
                                ),
                              }))
                            }
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                              ex.videos.length > 0
                                ? 'bg-emerald-100 text-[#2e7d32] dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground dark:ring-border'
                            )}
                          >
                            <Video className="h-3 w-3" />
                            {ex.videos.length > 0 ? `Videos (${ex.videos.length})` : '+ Add video'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, showNote: !row.showNote } : row
                                ),
                              }))
                            }
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                              ex.notes
                                ? 'bg-blue-50 text-[#1e6ae1] dark:bg-blue-500/15 dark:text-blue-300'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-card dark:text-muted-foreground dark:ring-border'
                            )}
                          >
                            <StickyNote className="h-3 w-3" />
                            {ex.notes ? 'Edit note' : '+ Add note'}
                          </button>
                        </div>
                      </div>

                      {ex.showVideos && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-border dark:bg-card">
                          <VideoMediaManager
                            compact
                            allowUpload={false}
                            videos={ex.videos}
                            onChange={(nextVideos) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, videos: nextVideos } : row
                                ),
                              }))
                            }
                          />
                        </div>
                      )}

                      {ex.showNote && (
                        <Input
                          className="h-9 rounded-xl border-slate-200 bg-white text-xs focus-visible:ring-[#4ea854] dark:border-border dark:bg-card"
                          placeholder="Personal cue (e.g., 3s slow eccentric, keep core tight)"
                          value={ex.notes}
                          onChange={(e) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, notes: e.target.value } : row
                              ),
                            }))
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-400/70 bg-emerald-50/50 text-xs font-bold text-[#2e7d32] transition-colors hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                <Plus className="h-4 w-4" />
                Add Exercise from Library
              </button>
            </>
          ) : (
            <>
              {/* Column Headers above the first row */}
              {currentDay.exercises.length > 0 && (
                <div className="hidden grid-cols-12 gap-2 px-3 text-xs font-medium text-muted-foreground md:grid">
                  <div className="col-span-4">Exercise</div>
                  <div className="col-span-2">Type</div>
                  <div className="col-span-2">Sets</div>
                  <div className="col-span-2">
                    Target (Reps / Time / Dist)
                  </div>
                  <div className="col-span-1">Rest (sec)</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
              )}

              <div className="space-y-3">
                {currentDay.exercises.map((ex, idx) => (
                  <div
                    key={`${ex.exerciseId}-${idx}`}
                    className={cn(
                      'space-y-2.5 rounded-lg border bg-background/60 p-3',
                      ex.supersetGroup && 'border-l-4 border-l-primary'
                    )}
                  >
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-center">
                      {/* Exercise Name & Tags */}
                      <div className="md:col-span-4">
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground">
                          <span>{ex.name}</span>
                          {ex.supersetGroup && (
                            <Badge variant="secondary" className="text-[10px]">
                              Superset {ex.supersetGroup}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          {ex.muscleGroup && (
                            <span className="capitalize">
                              {String(ex.muscleGroup).replace('_', ' ')}
                            </span>
                          )}
                          {ex.equipment && <span>• {ex.equipment}</span>}
                        </div>
                      </div>

                      {/* Exercise Type (reps / time / distance) */}
                      <div className="md:col-span-2">
                        <Select
                          value={ex.exerciseType}
                          onValueChange={(v) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      exerciseType: v as ExerciseType,
                                      targetLabel:
                                        v === 'time' ? '45s' : v === 'distance' ? '500m' : '10',
                                    }
                                  : row
                              ),
                            }))
                          }
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="reps">Reps</SelectItem>
                            <SelectItem value="time">Time (sec)</SelectItem>
                            <SelectItem value="distance">Distance</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Narrow Sets with +/- steppers */}
                      <div className="flex items-center gap-1 md:col-span-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, sets: Math.max(1, row.sets - 1) } : row
                              ),
                            }))
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          className="h-8 w-12 px-1 text-center text-xs tabular-nums"
                          value={ex.sets}
                          onChange={(e) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx
                                  ? { ...row, sets: Math.max(1, Number(e.target.value) || 1) }
                                  : row
                              ),
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, sets: row.sets + 1 } : row
                              ),
                            }))
                          }
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Target (Reps / Duration / Distance) */}
                      <div className="md:col-span-2">
                        <Input
                          className="h-8 text-xs tabular-nums"
                          placeholder={
                            ex.exerciseType === 'time'
                              ? '45s'
                              : ex.exerciseType === 'distance'
                              ? '500m'
                              : '8-12'
                          }
                          value={ex.targetLabel}
                          onChange={(e) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, targetLabel: e.target.value } : row
                              ),
                            }))
                          }
                        />
                      </div>

                      {/* Rest (sec) */}
                      <div className="flex items-center gap-1 md:col-span-1">
                        <Input
                          type="number"
                          min="0"
                          step="15"
                          className="h-8 w-14 px-1.5 text-xs tabular-nums"
                          value={ex.restSeconds}
                          onChange={(e) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx
                                  ? { ...row, restSeconds: Math.max(0, Number(e.target.value) || 0) }
                                  : row
                              ),
                            }))
                          }
                        />
                      </div>

                      {/* Row Actions */}
                      <div className="flex items-center justify-end gap-0.5 md:col-span-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Move up"
                          disabled={idx === 0}
                          onClick={() => moveRow(idx, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Move down"
                          disabled={idx === currentDay.exercises.length - 1}
                          onClick={() => moveRow(idx, 1)}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Duplicate"
                          onClick={() => duplicateRow(idx)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Delete"
                          onClick={() => deleteRow(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    {/* Quick-pick chips + Summary Line + Note toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-primary tabular-nums">
                          {ex.sets} × {ex.targetLabel}{' '}
                          {ex.exerciseType === 'reps' ? 'reps' : ''} · rest {formatRest(ex.restSeconds)}
                        </span>
                        <span className="text-muted-foreground">| Superset:</span>
                        {(['', 'A', 'B', 'C'] as const).map((grp) => (
                          <button
                            key={grp || 'none'}
                            type="button"
                            onClick={() =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, supersetGroup: grp || null } : row
                                ),
                              }))
                            }
                            className={cn(
                              'rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors',
                              (ex.supersetGroup || '') === grp
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:bg-muted'
                            )}
                          >
                            {grp ? `SS-${grp}` : 'None'}
                          </button>
                        ))}
                        <span className="text-muted-foreground">| Quick rest:</span>
                        {[30, 60, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, restSeconds: sec } : row
                                ),
                              }))
                            }
                            className={cn(
                              'rounded border px-1.5 py-0.5 tabular-nums transition-colors',
                              ex.restSeconds === sec
                                ? 'border-primary bg-accent text-primary font-semibold'
                                : 'text-muted-foreground hover:bg-muted'
                            )}
                          >
                            {sec}s
                          </button>
                        ))}
                        {ex.exerciseType === 'reps' && (
                          <>
                            <span className="text-muted-foreground">| Reps:</span>
                            {['8-12', '12-15', 'AMRAP'].map((repOpt) => (
                              <button
                                key={repOpt}
                                type="button"
                                onClick={() =>
                                  updateCurrentDay((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((row, i) =>
                                      i === idx ? { ...row, targetLabel: repOpt } : row
                                    ),
                                  }))
                                }
                                className={cn(
                                  'rounded border px-1.5 py-0.5 transition-colors',
                                  ex.targetLabel === repOpt
                                    ? 'border-primary bg-accent text-primary font-semibold'
                                    : 'text-muted-foreground hover:bg-muted'
                                )}
                              >
                                {repOpt}
                              </button>
                            ))}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>Target wt (kg):</span>
                          <Input
                            type="number"
                            min="0"
                            step="2.5"
                            placeholder="Optional"
                            className="h-6 w-16 px-1.5 text-[11px] tabular-nums"
                            value={ex.targetWeightKg || ''}
                            onChange={(e) =>
                              updateCurrentDay((d) => ({
                                ...d,
                                exercises: d.exercises.map((row, i) =>
                                  i === idx ? { ...row, targetWeightKg: e.target.value } : row
                                ),
                              }))
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, showVideos: !row.showVideos } : row
                              ),
                            }))
                          }
                          className={cn(
                            'inline-flex items-center gap-1 font-medium hover:text-foreground',
                            ex.videos.length > 0 ? 'text-primary' : 'text-muted-foreground'
                          )}
                        >
                          <Video className="h-3 w-3" />
                          {ex.videos.length > 0
                            ? `Videos (${ex.videos.length})`
                            : '+ Add video'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, showNote: !row.showNote } : row
                              ),
                            }))
                          }
                          className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground"
                        >
                          <StickyNote className="h-3 w-3" />
                          {ex.notes ? 'Edit note' : '+ Add note'}
                        </button>
                      </div>
                    </div>

                    {ex.showVideos && (
                      <div className="rounded-md border bg-muted/20 p-2.5">
                        <VideoMediaManager
                          compact
                          allowUpload={false}
                          videos={ex.videos}
                          onChange={(nextVideos) =>
                            updateCurrentDay((d) => ({
                              ...d,
                              exercises: d.exercises.map((row, i) =>
                                i === idx ? { ...row, videos: nextVideos } : row
                              ),
                            }))
                          }
                        />
                      </div>
                    )}

                    {ex.showNote && (
                      <Input
                        className="h-8 text-xs"
                        placeholder="Coaching cue (e.g., 3s slow eccentric, stop if knee hurts)"
                        value={ex.notes}
                        onChange={(e) =>
                          updateCurrentDay((d) => ({
                            ...d,
                            exercises: d.exercises.map((row, i) =>
                              i === idx ? { ...row, notes: e.target.value } : row
                            ),
                          }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* + Add Exercise directly under the last exercise */}
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed"
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add Exercise from Library
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Summary Bar & Action Buttons */}
      {isSelf ? (
        <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-20 rounded-[24px] border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.2)] backdrop-blur-md sm:px-5 sm:py-3 md:bottom-4 dark:border-border dark:bg-card/95">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="hidden flex-wrap items-center gap-2 text-xs text-slate-600 sm:flex dark:text-muted-foreground">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold tabular-nums dark:bg-muted">
                <strong className="text-slate-900 dark:text-foreground">{days.length}</strong> day(s)
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold tabular-nums dark:bg-muted">
                <strong className="text-slate-900 dark:text-foreground">{totalExercises}</strong> ex
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold tabular-nums dark:bg-muted">
                <strong className="text-slate-900 dark:text-foreground">{totalSets}</strong> sets
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold tabular-nums dark:bg-muted">
                ~<strong className="text-slate-900 dark:text-foreground">{estMinutes}</strong> min
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 flex-1 rounded-full px-4 font-semibold sm:flex-none"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="h-4 w-4" />
                Preview
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="h-auto min-h-[42px] flex-1 rounded-full bg-[#4ea854] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(78,168,84,0.6)] hover:bg-[#429248] sm:h-10 sm:min-h-0 sm:flex-none sm:px-6 sm:text-sm"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? 'Saving...'
                  : savedPlanId
                    ? 'Save Changes'
                    : 'Save Personal Workout'}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground tabular-nums">{days.length}</strong> day(s)
              </span>
              <span>
                <strong className="text-foreground tabular-nums">{totalExercises}</strong> exercise(s)
              </span>
              <span>
                <strong className="text-foreground tabular-nums">{totalSets}</strong> total sets
              </span>
              <span>
                Est. <strong className="text-foreground tabular-nums">~{estMinutes} min</strong> total
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setPreviewOpen(true)}>
                <Eye className="h-4 w-4" />
                Preview as Client
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving
                  ? 'Saving...'
                  : savedPlanId
                    ? 'Save Changes'
                    : 'Save as Template'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Searchable Exercise Picker Modal */}
      <ExercisePickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={exerciseLibrary}
        mode={mode}
        onAddExercises={handleAddExercises}
        onExerciseCreated={(created) =>
          setExerciseLibrary((prev) => [created, ...prev])
        }
      />

      {/* Preview as Client Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className={cn('max-w-lg', isSelf && 'rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border')}>
          <DialogHeader>
            <DialogTitle className={cn(isSelf && 'text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground')}>
              {name || 'Workout Plan'} — {isSelf ? 'Plan Preview' : 'Client Preview'}
            </DialogTitle>
            <DialogDescription>
              {description || `${goal} • ${level} • ${durationWeeks} weeks`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {days.map((d, i) => (
              <div
                key={i}
                className={cn(
                  'space-y-2 border p-3',
                  isSelf ? 'rounded-2xl border-slate-200/80 bg-slate-50/60 dark:border-border dark:bg-muted/20' : 'rounded-lg'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{d.dayName}</span>
                  {isSelf && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 shadow-sm dark:bg-card dark:text-muted-foreground">
                      {days.length === 1 ? 'Daily' : WEEKDAY_SHORT[d.dayOfWeek] || `Day ${i + 1}`}
                    </span>
                  )}
                </div>
                {d.isRestDay ? (
                  <div className="text-xs text-muted-foreground">Rest &amp; Recovery Day</div>
                ) : d.exercises.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No exercises added</div>
                ) : (
                  d.exercises.map((ex, j) => (
                    <div key={j} className="border-t pt-2 text-xs">
                      <div className="font-medium text-foreground">{ex.name}</div>
                      <div className="tabular-nums text-muted-foreground">
                        {ex.sets} sets × {ex.targetLabel} • {formatRest(ex.restSeconds)} rest
                      </div>
                      {ex.notes && (
                        <div className={cn('mt-0.5', isSelf ? 'text-[#2e7d32] dark:text-emerald-400' : 'text-primary')}>
                          {isSelf ? 'Note: ' : 'Coach note: '}
                          {ex.notes}
                        </div>
                      )}
                      {ex.videos.length > 0 && (
                        <div className="mt-0.5 text-muted-foreground">
                          {ex.videos.length} custom video(s) attached
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Save Success Modal */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className={cn('max-w-md', isSelf && 'rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border')}>
          <DialogHeader>
            <DialogTitle className={cn('flex items-center gap-2', isSelf && 'text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground')}>
              <CheckCircle2 className={cn('h-5 w-5', isSelf ? 'text-[#4ea854]' : 'text-success')} />
              {savedMode === 'updated'
                ? 'Workout Plan Updated'
                : isSelf
                  ? 'Personal Workout Saved'
                  : 'Workout Template Saved'}
            </DialogTitle>
            <DialogDescription>
              {isSelf
                ? `"${name || 'Workout Plan'}" is saved and active with ${days.length} day(s). Start tracking it now or keep customizing.`
                : `"${name || 'Workout Plan'}" is saved with ${days.length} day(s) and ${planVideos.length} plan coaching video(s). Assign it to a client now or continue editing.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <Button asChild variant="outline" className={cn(isSelf && 'rounded-full')}>
              <Link href={isSelf ? '/client/plans' : '/plans'}>
                {isSelf ? 'Back to My Plans' : 'Back to Plans'}
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className={cn(isSelf && 'rounded-full')}
              onClick={() => setSaveDialogOpen(false)}
            >
              Keep Editing
            </Button>
            {isSelf && (
              <Button asChild className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]">
                <Link href="/client/workout">Go to Workout</Link>
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}
