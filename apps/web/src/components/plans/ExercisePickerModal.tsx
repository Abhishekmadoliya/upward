'use client';

import React, { useMemo, useState } from 'react';
import { Check, Dumbbell, Play, Plus, Search, Video } from 'lucide-react';
import { toast } from 'sonner';
import { MuscleGroup } from '@fitpro/constants';
import type { WorkoutMediaItem } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { VideoMediaManager } from '@/components/plans/VideoMediaManager';
import { getExerciseThumbUrl } from '@/components/workout/workout-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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

export interface PickerExercise {
  _id?: string;
  id?: string;
  name: string;
  muscleGroup: MuscleGroup | string;
  equipment: string;
  instructions?: string;
  videoUrl?: string;
  media?: WorkoutMediaItem;
  createdBy?: string | null;
}

interface ExercisePickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercises: PickerExercise[];
  onAddExercises: (selected: PickerExercise[]) => void;
  onExerciseCreated?: (created: PickerExercise) => void;
  mode?: 'trainer' | 'self';
}

const MUSCLE_CHIPS = [
  { value: 'all', label: 'All' },
  { value: MuscleGroup.CHEST, label: 'Chest' },
  { value: MuscleGroup.BACK, label: 'Back' },
  { value: MuscleGroup.LEGS, label: 'Legs' },
  { value: MuscleGroup.SHOULDERS, label: 'Shoulders' },
  { value: MuscleGroup.BICEPS, label: 'Biceps' },
  { value: MuscleGroup.TRICEPS, label: 'Triceps' },
  { value: MuscleGroup.CORE, label: 'Core' },
  { value: MuscleGroup.CARDIO, label: 'Cardio' },
  { value: MuscleGroup.FULL_BODY, label: 'Full Body' },
];

export function ExercisePickerModal({
  open,
  onOpenChange,
  exercises,
  onAddExercises,
  onExerciseCreated,
  mode = 'trainer',
}: ExercisePickerModalProps) {
  const api = useApiClient();
  const isSelf = mode === 'self';
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  // Inline custom exercise form
  const [showCreate, setShowCreate] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>(MuscleGroup.CHEST);
  const [customEquipment, setCustomEquipment] = useState('Dumbbell');
  const [customVideos, setCustomVideos] = useState<WorkoutMediaItem[]>([]);
  const [creating, setCreating] = useState(false);

  const equipmentList = useMemo(() => {
    const set = new Set(exercises.map((e) => e.equipment).filter(Boolean));
    return ['all', ...Array.from(set).sort()];
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) return false;
      if (equipmentFilter !== 'all' && ex.equipment !== equipmentFilter) return false;
      if (q) {
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q) ||
          String(ex.muscleGroup).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [exercises, search, muscleFilter, equipmentFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedList = exercises.filter((ex) => selectedIds[String(ex._id || ex.id || ex.name)]);

  const handleConfirm = () => {
    if (selectedList.length === 0) return;
    onAddExercises(selectedList);
    setSelectedIds({});
    setSearch('');
    onOpenChange(false);
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    setCreating(true);
    try {
      const payload = {
        name: customName.trim(),
        muscleGroup: customMuscle,
        equipment: customEquipment.trim() || 'Bodyweight',
        ...(customVideos[0] ? { media: customVideos[0], videoUrl: customVideos[0].url } : {}),
      };
      const res =
        mode === 'self'
          ? await api.createMyExercise(payload)
          : await api.createExercise(payload);
      if (res.data) {
        const created = res.data as unknown as PickerExercise;
        onExerciseCreated?.(created);
        onAddExercises([created]);
        toast.success(`"${created.name}" created and added`);
        setCustomName('');
        setCustomVideos([]);
        setShowCreate(false);
        onOpenChange(false);
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not create exercise');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('max-w-2xl', isSelf && 'rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border')}>
        <DialogHeader>
          <DialogTitle className={cn(isSelf && 'text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground')}>
            Exercise Library Picker
          </DialogTitle>
          <DialogDescription>
            Search by name, filter by muscle group or equipment, and select one or more exercises.
          </DialogDescription>
        </DialogHeader>

        {/* Search & Equipment Filter */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search squat, bench, plank..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={cn(
                'pl-9',
                isSelf && 'h-10 rounded-full border-slate-200 bg-slate-50/70 focus-visible:ring-[#4ea854] dark:border-border dark:bg-muted/40'
              )}
              autoFocus
            />
          </div>

          <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
            <SelectTrigger
              className={cn(
                'w-full sm:w-40',
                isSelf && 'h-10 rounded-full border-slate-200 bg-slate-50/70 dark:border-border dark:bg-muted/40'
              )}
            >
              <SelectValue placeholder="Equipment" />
            </SelectTrigger>
            <SelectContent className={cn(isSelf && 'rounded-2xl')}>
              {equipmentList.map((eq) => (
                <SelectItem key={eq} value={eq}>
                  {eq === 'all' ? 'All equipment' : eq}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(isSelf && 'h-10 rounded-full border-slate-200 px-4 font-semibold')}
            onClick={() => setShowCreate((s) => !s)}
          >
            <Plus className="h-3.5 w-3.5" />
            Custom
          </Button>
        </div>

        {/* Muscle Group Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          {MUSCLE_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setMuscleFilter(chip.value)}
              className={cn(
                'px-3 py-1 text-xs font-semibold transition-colors',
                isSelf ? 'rounded-full' : 'rounded-md border px-2.5 font-medium',
                muscleFilter === chip.value
                  ? isSelf
                    ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                    : 'border-primary bg-primary text-primary-foreground'
                  : isSelf
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                    : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Inline Custom Exercise Form */}
        {showCreate && (
          <form
            onSubmit={handleCreateCustom}
            className={cn(
              'space-y-3 border bg-muted/40 p-3.5',
              isSelf ? 'rounded-2xl border-slate-200 bg-slate-50/80 dark:border-border dark:bg-muted/30' : 'rounded-lg'
            )}
          >
            <div className="text-xs font-semibold text-foreground">Create Custom Exercise</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Input
                placeholder="Exercise name"
                className={cn(isSelf && 'rounded-xl bg-white dark:bg-card')}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                required
              />
              <Select
                value={customMuscle}
                onValueChange={(v) => setCustomMuscle(v as MuscleGroup)}
              >
                <SelectTrigger className={cn(isSelf && 'rounded-xl bg-white dark:bg-card')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={cn(isSelf && 'rounded-2xl')}>
                  {MUSCLE_CHIPS.filter((m) => m.value !== 'all').map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Equipment"
                className={cn(isSelf && 'rounded-xl bg-white dark:bg-card')}
                value={customEquipment}
                onChange={(e) => setCustomEquipment(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">
                {isSelf
                  ? 'Demo Video (optional — YouTube Unlisted URL)'
                  : 'Demo Video (optional — Cloudinary or YouTube Unlisted)'}
              </Label>
              <VideoMediaManager
                compact
                allowUpload={!isSelf}
                maxVideos={1}
                videos={customVideos}
                onChange={setCustomVideos}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={cn(isSelf && 'rounded-full')}
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className={cn(isSelf && 'rounded-full bg-[#4ea854] px-4 font-bold hover:bg-[#429248]')}
                disabled={creating}
              >
                {creating ? 'Creating...' : 'Create & Add'}
              </Button>
            </div>
          </form>
        )}

        {/* Results List */}
        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No exercises match your search. Click &ldquo;+ Custom&rdquo; to add one.
            </div>
          ) : (
            filtered.map((ex) => {
              const id = String(ex._id || ex.id || ex.name);
              const checked = !!selectedIds[id];
              return (
                <div
                  key={id}
                  onClick={() => toggleSelect(id)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 border p-2.5 transition-all',
                    isSelf ? 'rounded-2xl p-3' : 'rounded-md p-3',
                    checked
                      ? isSelf
                        ? 'border-[#4ea854] bg-emerald-50/70 ring-1 ring-[#4ea854]/40 dark:bg-emerald-500/10'
                        : 'border-primary bg-accent/60'
                      : isSelf
                        ? 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-border dark:bg-card'
                        : 'hover:bg-muted/50'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {isSelf ? (
                      <div
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          checked
                            ? 'border-[#4ea854] bg-[#4ea854] text-white'
                            : 'border-slate-300 bg-white dark:border-border dark:bg-card'
                        )}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </div>
                    ) : (
                      <Checkbox checked={checked} onCheckedChange={() => toggleSelect(id)} className="mt-0.5" />
                    )}
                    <div className="flex min-w-0 items-center gap-3">
                      {isSelf ? (
                        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getExerciseThumbUrl(ex.name, String(ex.muscleGroup || ''), ex.media ? [ex.media] : [])}
                            alt={ex.name}
                            className="h-full w-full object-cover"
                          />
                          {(ex.media?.url || ex.videoUrl) && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                              <Play className="h-3 w-3 fill-white text-white" />
                            </div>
                          )}
                        </div>
                      ) : ex.media?.thumbnailUrl ? (
                        <div className="relative h-7 w-11 shrink-0 overflow-hidden rounded bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={ex.media.thumbnailUrl}
                            alt={ex.name}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <Play className="h-3 w-3 fill-white text-white" />
                          </div>
                        </div>
                      ) : (
                        <Dumbbell className="h-3.5 w-3.5 shrink-0 text-primary" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {ex.name}
                          </span>
                          {(ex.media?.url || ex.videoUrl) && (
                            <Badge variant="outline" className={cn('h-4 gap-0.5 px-1.5 text-[10px]', isSelf && 'rounded-full')}>
                              <Video className="h-2.5 w-2.5 text-[#4ea854]" />
                              {ex.createdBy ? 'My demo' : 'Demo'}
                            </Badge>
                          )}
                        </div>
                        {ex.instructions && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {ex.instructions}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                    <Badge variant="secondary" className={cn('capitalize text-[11px]', isSelf && 'rounded-full')}>
                      {String(ex.muscleGroup).replace('_', ' ')}
                    </Badge>
                    <Badge variant="outline" className={cn('text-[11px]', isSelf && 'rounded-full')}>
                      {ex.equipment}
                    </Badge>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
          <Label className="text-xs font-normal text-muted-foreground">
            {selectedList.length} exercise(s) selected
          </Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className={cn(isSelf && 'rounded-full')}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className={cn(isSelf && 'rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]')}
              disabled={selectedList.length === 0}
              onClick={handleConfirm}
            >
              <Check className="h-4 w-4" />
              Add Selected ({selectedList.length})
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
