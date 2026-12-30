'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Dumbbell, Play, Plus, Search, X } from 'lucide-react';
import { MuscleGroup } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { parseYouTubeVideo } from '@/components/plans/VideoMediaManager';
import { getExerciseThumbUrl } from '@/components/workout/workout-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export default function ClientExercisesPage() {
  const api = useApiClient();
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [selectedEx, setSelectedEx] = useState<any | null>(null);
  const [activeVideo, setActiveVideo] = useState<{ title: string; url: string; embedUrl?: string } | null>(null);

  // Create custom exercise modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>(MuscleGroup.CHEST);
  const [equipment, setEquipment] = useState('Bodyweight');
  const [instructions, setInstructions] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExercises({ limit: 100 });
      setExercises(res.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Could not load exercises');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const equipmentOptions = useMemo(() => {
    const set = new Set<string>();
    exercises.forEach((ex) => {
      if (ex.equipment) set.add(String(ex.equipment));
    });
    return ['all', ...Array.from(set).sort()];
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) return false;
      if (equipmentFilter !== 'all' && String(ex.equipment) !== equipmentFilter) return false;
      if (
        q &&
        !String(ex.name).toLowerCase().includes(q) &&
        !String(ex.equipment).toLowerCase().includes(q) &&
        !String(ex.muscleGroup).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [exercises, search, muscleFilter, equipmentFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await api.createMyExercise({
        name: name.trim(),
        muscleGroup,
        equipment: equipment.trim() || 'Bodyweight',
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        ...(videoUrl.trim() ? { videoUrl: videoUrl.trim() } : {}),
      });
      if (res.data) {
        setExercises((prev) => [res.data, ...prev]);
        toast.success(`"${name.trim()}" added to your exercise library`);
        setName('');
        setInstructions('');
        setVideoUrl('');
        setCreateOpen(false);
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not create exercise');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Form guides, video demos &amp; custom movements
          </p>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
              Exercise library
            </h1>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums text-slate-600 shadow-sm dark:bg-card dark:text-muted-foreground">
              {filtered.length}
            </span>
          </div>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button
              title="Add a private custom exercise to use in your workouts"
              className="w-fit rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]"
            >
              <Plus className="h-4 w-4" />
              Add custom exercise
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-[24px]">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold">Create Custom Exercise</DialogTitle>
              <DialogDescription>
                Private to your account and immediately available in your workout builder and quick logger.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Exercise Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Bulgarian Split Squat"
                  className="rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Muscle Group</Label>
                  <Select
                    value={muscleGroup}
                    onValueChange={(v) => setMuscleGroup(v as MuscleGroup)}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(MuscleGroup).map((mg) => (
                        <SelectItem key={mg} value={mg} className="capitalize">
                          {mg.replace('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Equipment</Label>
                  <Input
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    placeholder="Dumbbell / Bodyweight"
                    className="rounded-xl"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Demo Video URL (YouTube optional)</Label>
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Form Cues / Instructions (optional)</Label>
                <Textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Brace core, keep chest tall..."
                  className="rounded-xl"
                />
              </div>
              <DialogFooter>
                <Button
                  type="submit"
                  disabled={creating}
                  className="rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]"
                >
                  {creating ? 'Saving...' : 'Save exercise'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter Card */}
      <div className="space-y-3 rounded-[24px] bg-white p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercise name, muscle group, or equipment..."
              className="h-9 rounded-full border-slate-200 bg-slate-50 pl-10 pr-8 dark:border-border dark:bg-muted/40"
            />
            {search && (
              <button
                type="button"
                title="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            title="Filter exercises by equipment"
            value={equipmentFilter}
            onChange={(e) => setEquipmentFilter(e.target.value)}
            className="h-10 rounded-full border border-slate-200 bg-white px-4 text-base font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4ea854] sm:h-9 sm:text-xs dark:border-border dark:bg-card dark:text-foreground"
          >
            {equipmentOptions.map((eq) => (
              <option key={eq} value={eq}>
                {eq === 'all' ? 'All equipment' : eq}
              </option>
            ))}
          </select>
        </div>

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {['all', ...Object.values(MuscleGroup)].map((mg) => (
            <button
              key={mg}
              type="button"
              onClick={() => setMuscleFilter(mg)}
              className={cn(
                'min-h-[36px] shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold capitalize transition-colors sm:min-h-0 sm:py-1.5',
                muscleFilter === mg
                  ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
              )}
            >
              {mg === 'all' ? 'All muscles' : mg.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Photo Card Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-[24px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[26px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Dumbbell className="h-6 w-6" />
          </div>
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-foreground">
            No exercises match your filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing filters or create your own custom exercise.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 rounded-full"
            onClick={() => {
              setSearch('');
              setMuscleFilter('all');
              setEquipmentFilter('all');
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => {
            const vidUrl = ex.media?.url || ex.videoUrl;
            const yt = vidUrl ? parseYouTubeVideo(vidUrl) : null;
            const thumb = getExerciseThumbUrl(
              ex.name,
              ex.muscleGroup,
              ex.media ? [ex.media] : yt?.thumbnailUrl ? [{ id: 'yt', provider: 'youtube', url: vidUrl, thumbnailUrl: yt.thumbnailUrl, status: 'ready' }] : []
            );

            return (
              <div
                key={ex._id || ex.id}
                className="group flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.18)] dark:bg-card"
              >
                {/* Hero Photo */}
                <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                  <button
                    type="button"
                    title={`View details & instructions for ${ex.name}`}
                    onClick={() => setSelectedEx(ex)}
                    className="h-full w-full focus:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={ex.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                  {vidUrl && (
                    <button
                      type="button"
                      title={`Watch demo video for ${ex.name}`}
                      onClick={() =>
                        setActiveVideo({
                          title: ex.name,
                          url: vidUrl,
                          embedUrl: yt?.embedUrl,
                        })
                      }
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm transition-colors hover:bg-black/90"
                    >
                      <Play className="h-3 w-3 fill-white" /> Demo
                    </button>
                  )}
                  <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                    <span className="truncate rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold capitalize text-blue-700 shadow-sm backdrop-blur-sm">
                      {String(ex.muscleGroup).replace('_', ' ')}
                    </span>
                    {ex.createdBy && (
                      <span className="shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        Custom
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => setSelectedEx(ex)}
                    className="space-y-1 text-left focus:outline-none"
                  >
                    <h2 className="line-clamp-1 text-base font-extrabold text-slate-900 dark:text-foreground">
                      {ex.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 dark:text-muted-foreground">
                      {ex.equipment || 'Bodyweight'}
                    </p>
                    {ex.instructions && (
                      <p className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
                        {ex.instructions}
                      </p>
                    )}
                  </button>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedEx(ex)}
                      className="min-h-[38px] flex-1 rounded-full border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-0 dark:border-border dark:text-foreground dark:hover:bg-muted"
                    >
                      Form guide
                    </button>
                    {vidUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveVideo({
                            title: ex.name,
                            url: vidUrl,
                            embedUrl: yt?.embedUrl,
                          })
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#4ea854] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#429248] sm:min-h-0"
                      >
                        <Play className="h-3 w-3 fill-white" /> Watch
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Exercise Detail Modal */}
      <Dialog open={Boolean(selectedEx)} onOpenChange={(o) => !o && setSelectedEx(null)}>
        <DialogContent className="max-w-lg rounded-[24px] p-0 sm:p-0">
          {selectedEx && (() => {
            const vidUrl = selectedEx.media?.url || selectedEx.videoUrl;
            const yt = vidUrl ? parseYouTubeVideo(vidUrl) : null;
            const thumb = getExerciseThumbUrl(
              selectedEx.name,
              selectedEx.muscleGroup,
              selectedEx.media ? [selectedEx.media] : yt?.thumbnailUrl ? [{ id: 'yt', provider: 'youtube', url: vidUrl, thumbnailUrl: yt.thumbnailUrl, status: 'ready' }] : []
            );
            return (
              <>
                <div className="relative h-44 w-full overflow-hidden rounded-t-[24px] bg-slate-900 sm:h-52">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb} alt={selectedEx.name} className="h-full w-full object-cover" />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent" />
                  {vidUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVideo({
                          title: selectedEx.name,
                          url: vidUrl,
                          embedUrl: yt?.embedUrl,
                        });
                        setSelectedEx(null);
                      }}
                      className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/45"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg">
                        <Play className="h-5 w-5 fill-slate-900 pl-0.5" />
                      </span>
                    </button>
                  )}
                </div>
                <div className="space-y-4 p-5">
                  <DialogHeader>
                    <div className="flex flex-wrap gap-1.5 pb-1">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold capitalize text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        {String(selectedEx.muscleGroup).replace('_', ' ')}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-muted dark:text-muted-foreground">
                        {selectedEx.equipment || 'Bodyweight'}
                      </span>
                    </div>
                    <DialogTitle className="text-xl font-extrabold">{selectedEx.name}</DialogTitle>
                    <DialogDescription>
                      {selectedEx.instructions || 'Focus on controlled tempo, full range of motion, and steady breathing.'}
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter className="gap-2 sm:gap-2">
                    <Button asChild variant="outline" className="rounded-full">
                      <Link href="/client/plans/new?tab=workout">Use in routine</Link>
                    </Button>
                    {vidUrl && (
                      <Button
                        className="rounded-full bg-[#4ea854] font-bold hover:bg-[#429248]"
                        onClick={() => {
                          setActiveVideo({
                            title: selectedEx.name,
                            url: vidUrl,
                            embedUrl: yt?.embedUrl,
                          });
                          setSelectedEx(null);
                        }}
                      >
                        <Play className="h-3.5 w-3.5 fill-white" /> Watch demo
                      </Button>
                    )}
                  </DialogFooter>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Inline Video Player Modal */}
      <Dialog open={Boolean(activeVideo)} onOpenChange={(o) => !o && setActiveVideo(null)}>
        <DialogContent className="max-w-2xl rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold">{activeVideo?.title}</DialogTitle>
            <DialogDescription>Exercise demonstration video</DialogDescription>
          </DialogHeader>
          {activeVideo && (
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
              {activeVideo.embedUrl ? (
                <iframe
                  src={activeVideo.embedUrl}
                  title={activeVideo.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video src={activeVideo.url} controls className="h-full w-full" />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
