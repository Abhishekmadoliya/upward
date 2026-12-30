'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, Plus, Search, Video } from 'lucide-react';
import { MuscleGroup } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ExerciseItem {
  _id?: string;
  id?: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  videoUrl?: string;
  instructions?: string;
  createdBy?: string | null;
}

const MUSCLE_OPTIONS = [
  { value: 'all', label: 'All muscle groups' },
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

export function ExerciseLibraryPanel() {
  const api = useApiClient();
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('all');

  // Create modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>(MuscleGroup.CHEST);
  const [equipment, setEquipment] = useState('Dumbbell');
  const [videoUrl, setVideoUrl] = useState('');
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExercises({
        q: debouncedSearch || undefined,
        muscleGroup: muscleGroup !== 'all' ? muscleGroup : undefined,
        limit: 100,
      });
      setExercises((res.data as unknown as ExerciseItem[]) || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load exercises');
    } finally {
      setLoading(false);
    }
  }, [api, debouncedSearch, muscleGroup]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createExercise({
        name: name.trim(),
        muscleGroup: newMuscle,
        equipment: equipment.trim(),
        ...(videoUrl.trim() ? { videoUrl: videoUrl.trim() } : {}),
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
      });
      toast.success(`"${name.trim()}" added to Exercise Library`);
      setName('');
      setVideoUrl('');
      setInstructions('');
      setDialogOpen(false);
      await loadExercises();
    } catch (err: any) {
      toast.error(err.message || 'Could not add exercise');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      {/* Integrated Toolbar */}
      <div className="flex flex-col gap-3 border-b bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search exercises or equipment..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs"
            />
          </div>

          <Select value={muscleGroup} onValueChange={setMuscleGroup}>
            <SelectTrigger className="h-9 w-full text-xs sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MUSCLE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="hidden font-mono text-[11px] tabular-nums text-muted-foreground md:inline">
            {exercises.length} exercise{exercises.length === 1 ? '' : 's'}
          </span>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9">
              <Plus className="h-3.5 w-3.5" />
              Add Custom Exercise
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Custom Exercise</DialogTitle>
              <DialogDescription>
                Add a movement to your personal exercise library for workout plans.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ex-name">Exercise Name</Label>
                <Input
                  id="ex-name"
                  placeholder="e.g., Bulgarian Split Squat"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Muscle Group</Label>
                  <Select
                    value={newMuscle}
                    onValueChange={(val) => setNewMuscle(val as MuscleGroup)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MUSCLE_OPTIONS.filter((m) => m.value !== 'all').map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ex-equip">Equipment</Label>
                  <Input
                    id="ex-equip"
                    placeholder="Dumbbell"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ex-video">Demo Video URL (optional)</Label>
                <Input
                  id="ex-video"
                  type="url"
                  placeholder="https://youtube.com/..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ex-inst">Form Cues / Instructions (optional)</Label>
                <Textarea
                  id="ex-inst"
                  placeholder="Key coaching cues..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? 'Saving...' : 'Save Exercise'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Exercise Table */}
      {loading ? (
        <div className="space-y-3 p-5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Exercise</TableHead>
              <TableHead>Muscle group</TableHead>
              <TableHead>Equipment</TableHead>
              <TableHead>Source</TableHead>
              <TableHead className="text-right">Demo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exercises.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                  No exercises found matching your filter.
                </TableCell>
              </TableRow>
            ) : (
              exercises.map((ex) => (
                <TableRow key={ex._id || ex.id || ex.name}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Dumbbell className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">{ex.name}</div>
                        {ex.instructions && (
                          <div className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                            {ex.instructions}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[11px] font-normal capitalize">
                      {ex.muscleGroup.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{ex.equipment}</TableCell>
                  <TableCell>
                    {ex.createdBy ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-info" />
                        Custom
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" />
                        System
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {ex.videoUrl ? (
                      <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                        <a href={ex.videoUrl} target="_blank" rel="noopener noreferrer">
                          <Video className="h-3 w-3" />
                          Watch
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
