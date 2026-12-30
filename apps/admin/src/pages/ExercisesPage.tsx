import React, { useCallback, useEffect, useState } from 'react';
import { Film, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { MuscleGroup } from '@fitpro/constants';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import { AdminMediaField } from '@/components/media/AdminMediaField';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Label,
  Modal,
  NativeSelect,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@/components/ui/primitives';

export function ExercisesPage() {
  const api = useAdminApi();
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup>(MuscleGroup.CHEST);
  const [equipment, setEquipment] = useState('Bodyweight');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [instructions, setInstructions] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminExercises({
        q: debounced || undefined,
        muscleGroup,
        media: mediaFilter,
      });
      setExercises(res.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load exercises');
    } finally {
      setLoading(false);
    }
  }, [api, debounced, muscleGroup, mediaFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setMuscle(MuscleGroup.CHEST);
    setEquipment('Bodyweight');
    setImageUrl('');
    setVideoUrl('');
    setInstructions('');
    setDialogOpen(true);
  };

  const openEdit = (ex: any) => {
    setEditing(ex);
    setName(ex.name || '');
    setMuscle(ex.muscleGroup || MuscleGroup.CHEST);
    setEquipment(ex.equipment || 'Bodyweight');
    setImageUrl(ex.imageUrl || ex.media?.thumbnailUrl || '');
    setVideoUrl(ex.videoUrl || ex.media?.url || '');
    setInstructions(ex.instructions || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      muscleGroup: muscle,
      equipment: equipment.trim(),
      imageUrl: imageUrl.trim() || null,
      videoUrl: videoUrl.trim() || null,
      instructions: instructions.trim() || null,
    };
    try {
      if (editing) {
        await api.updateAdminExercise(editing._id, payload);
        toast.success(`Updated "${name.trim()}"`);
      } else {
        await api.createAdminExercise(payload);
        toast.success(`Created "${name.trim()}"`);
      }
      setDialogOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not save exercise');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminExercise(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete exercise');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workout Exercises Media"
        description="Manage demo thumbnails, exercise videos, equipment, and coaching cues."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add exercise
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exercise or equipment..."
                className="pl-8"
              />
            </div>

            <NativeSelect value={muscleGroup} onChange={(e) => setMuscleGroup(e.target.value)}>
              <option value="all">All muscles</option>
              {Object.values(MuscleGroup).map((mg) => (
                <option key={mg} value={mg}>
                  {mg.replace('_', ' ')}
                </option>
              ))}
            </NativeSelect>

            <NativeSelect value={mediaFilter} onChange={(e) => setMediaFilter(e.target.value)}>
              <option value="all">All media</option>
              <option value="missing-image">Missing image</option>
              <option value="missing-video">Missing video</option>
              <option value="has-video">Has video</option>
            </NativeSelect>
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {exercises.length} exercise{exercises.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exercise</TableHead>
                <TableHead>Muscle</TableHead>
                <TableHead>Equipment</TableHead>
                <TableHead>Media</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exercises.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                    No exercises match this filter.
                  </TableCell>
                </TableRow>
              ) : (
                exercises.map((ex) => {
                  const thumb = ex.imageUrl || ex.media?.thumbnailUrl;
                  const vid = ex.videoUrl || ex.media?.url;
                  return (
                    <TableRow key={ex._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={ex.name}
                              className="h-10 w-14 shrink-0 rounded-sm border bg-muted object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-sm border border-dashed bg-muted/40 text-[10px] text-muted-foreground">
                              No img
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">{ex.name}</div>
                            {ex.instructions && (
                              <div className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                                {ex.instructions}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {String(ex.muscleGroup || '').replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{ex.equipment}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={thumb ? 'success' : 'warning'} className="text-[10px]">
                            {thumb ? 'Image' : 'No image'}
                          </Badge>
                          {vid ? (
                            <Badge variant="primary" className="text-[10px]">
                              <Film className="h-2.5 w-2.5" />
                              Video
                            </Badge>
                          ) : (
                            <Badge className="text-[10px]">No video</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="outline" size="sm" className="h-7 px-2.5" onClick={() => openEdit(ex)}>
                            <Pencil className="h-3 w-3" />
                            Edit media
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteTarget(ex)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? `Edit Exercise: ${editing.name}` : 'Add Platform Exercise'}
        description="Upload a demo thumbnail image and exercise walkthrough video."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Exercise name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Muscle group</Label>
              <NativeSelect
                value={muscle}
                onChange={(e) => setMuscle(e.target.value as MuscleGroup)}
                className="w-full"
              >
                {Object.values(MuscleGroup).map((mg) => (
                  <option key={mg} value={mg}>
                    {mg.replace('_', ' ')}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Equipment</Label>
              <Input value={equipment} onChange={(e) => setEquipment(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Instructions / form cues</Label>
            <Textarea rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          </div>

          <AdminMediaField
            label="Exercise thumbnail / image"
            resourceType="image"
            category="exercise"
            value={imageUrl}
            onChange={setImageUrl}
          />
          <AdminMediaField
            label="Exercise demo video"
            resourceType="video"
            category="exercise"
            value={videoUrl}
            onChange={setVideoUrl}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save exercise'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete exercise"
        description={`Delete "${deleteTarget?.name || ''}" from the global exercise library?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
