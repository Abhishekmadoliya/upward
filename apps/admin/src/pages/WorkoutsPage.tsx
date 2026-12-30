import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { PlanOwnerType, WorkoutCategory } from '@fitpro/constants';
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
  TabBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@/components/ui/primitives';

export function WorkoutsPage() {
  const api = useAdminApi();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'plans' | 'classes'>(
    searchParams.get('tab') === 'classes' ? 'classes' : 'plans'
  );
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>(WorkoutCategory.STRENGTH);
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [duration, setDuration] = useState('30');
  const [instructorName, setInstructorName] = useState('FitPro Coach');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ item: any; kind: 'plans' | 'classes' } | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        api.getAdminWorkoutPlans(debounced || undefined),
        api.getAdminClasses(debounced || undefined),
      ]);
      setPlans(pRes.data || []);
      setClasses(cRes.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load workout catalog');
    } finally {
      setLoading(false);
    }
  }, [api, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory(WorkoutCategory.STRENGTH);
    setLevel('beginner');
    setDuration(tab === 'plans' ? '6' : '30');
    setInstructorName('FitPro Coach');
    setImageUrl('');
    setVideoUrl('');
    setLiveUrl('');
    setDialogOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setTitle(tab === 'plans' ? item.name || '' : item.title || '');
    setDescription(item.description || '');
    setCategory(item.category || WorkoutCategory.STRENGTH);
    setLevel(item.level || 'beginner');
    setDuration(String(tab === 'plans' ? item.durationWeeks ?? 4 : item.durationMinutes ?? 30));
    setInstructorName(item.instructorName || 'FitPro Coach');
    setImageUrl(tab === 'plans' ? item.imageUrl || '' : item.thumbnailUrl || '');
    setVideoUrl(tab === 'plans' ? item.videos?.[0]?.url || '' : item.videoUrl || '');
    setLiveUrl(item.liveUrl || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (tab === 'plans') {
        const trimmedVideo = videoUrl.trim();
        const videos = trimmedVideo
          ? [
              {
                id: editing?.videos?.[0]?.id || `vid-${Date.now()}`,
                provider: /youtu\.?be/i.test(trimmedVideo) ? 'youtube' : 'cloudinary',
                url: trimmedVideo,
                ...(imageUrl.trim() ? { thumbnailUrl: imageUrl.trim() } : {}),
                status: 'ready',
              },
            ]
          : [];
        const payload = {
          name: title.trim(),
          description: description.trim() || null,
          category,
          level,
          durationWeeks: Number(duration) || 4,
          imageUrl: imageUrl.trim() || null,
          videos,
          ...(editing ? {} : { ownerType: PlanOwnerType.SYSTEM, isTemplate: true }),
        };
        if (editing) await api.updateAdminWorkoutPlan(editing._id, payload);
        else await api.createAdminWorkoutPlan(payload);
      } else {
        const payload = {
          title: title.trim(),
          description: description.trim() || null,
          category,
          level,
          durationMinutes: Number(duration) || 30,
          instructorName: instructorName.trim() || 'FitPro Coach',
          thumbnailUrl: imageUrl.trim() || null,
          videoUrl: videoUrl.trim() || null,
          liveUrl: liveUrl.trim() || null,
          isLive: Boolean(liveUrl.trim()),
        };
        if (editing) await api.updateAdminClass(editing._id, payload);
        else await api.createAdminClass(payload);
      }
      toast.success(`Saved "${title.trim()}"`);
      setDialogOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not save entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'plans') await api.deleteAdminWorkoutPlan(deleteTarget.item._id);
      else await api.deleteAdminClass(deleteTarget.item._id);
      toast.success(`Deleted "${deleteTarget.item.name || deleteTarget.item.title}"`);
      setDeleteTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete entry');
    } finally {
      setDeleting(false);
    }
  };

  const items = tab === 'plans' ? plans : classes;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programs & Guided Classes Media"
        description="Manage cover images, walkthrough videos, and guided follow-along classes."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add {tab === 'plans' ? 'workout program' : 'guided class'}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <TabBar
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'plans', label: `Workout Plans (${plans.length})` },
              { value: 'classes', label: `Guided Classes (${classes.length})` },
            ]}
          />
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${tab}...`}
              className="pl-8"
            />
          </div>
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
                <TableHead>{tab === 'plans' ? 'Plan' : 'Class'}</TableHead>
                <TableHead>Category / Level</TableHead>
                <TableHead>{tab === 'plans' ? 'Owner / Duration' : 'Instructor / Min'}</TableHead>
                <TableHead>Media</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                    No {tab} found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => {
                  const label = tab === 'plans' ? item.name : item.title;
                  const img = tab === 'plans' ? item.imageUrl : item.thumbnailUrl;
                  const hasVideo =
                    tab === 'plans'
                      ? Array.isArray(item.videos) && item.videos.length > 0
                      : Boolean(item.videoUrl || item.liveUrl);

                  return (
                    <TableRow key={item._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {img ? (
                            <img
                              src={img}
                              alt={label}
                              className="h-10 w-14 shrink-0 rounded-sm border bg-muted object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-sm border border-dashed bg-muted/40 text-[10px] text-muted-foreground">
                              No img
                            </div>
                          )}
                          <span className="truncate font-medium text-foreground">{label}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="secondary" className="text-[10px] uppercase">
                            {item.category || 'strength'}
                          </Badge>
                          <Badge className="text-[10px] capitalize">{item.level || 'beginner'}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {tab === 'plans'
                          ? `${item.ownerType || 'trainer'} · ${item.durationWeeks || 4} wk`
                          : `${item.instructorName || 'Coach'} · ${item.durationMinutes || 0} min`}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={img ? 'success' : 'warning'} className="text-[10px]">
                            {img ? 'Image' : 'No image'}
                          </Badge>
                          {hasVideo && (
                            <Badge variant="primary" className="text-[10px]">
                              <Film className="h-2.5 w-2.5" />
                              Video
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="outline" size="sm" className="h-7 px-2.5" onClick={() => openEdit(item)}>
                            <Pencil className="h-3 w-3" />
                            Edit media
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setDeleteTarget({ item, kind: tab })}
                          >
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
        title={
          editing
            ? `Edit ${editing.name || editing.title}`
            : `Add ${tab === 'plans' ? 'Workout Program' : 'Guided Class'}`
        }
        description="Upload cover media and workout videos directly to Cloudinary or paste URLs."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <NativeSelect
                value={category}
                onChange={(e) => setCategory(e.target.value as WorkoutCategory)}
                className="w-full"
              >
                {Object.values(WorkoutCategory).map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Level</Label>
              <NativeSelect
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="w-full"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>{tab === 'plans' ? 'Weeks' : 'Minutes'}</Label>
              <Input
                type="number"
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              />
            </div>
          </div>

          {tab === 'classes' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Instructor name</Label>
                <Input
                  value={instructorName}
                  onChange={(e) => setInstructorName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Optional live stream URL</Label>
                <Input
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <AdminMediaField
            label="Cover image / thumbnail"
            resourceType="image"
            category={tab === 'plans' ? 'workout' : 'class'}
            value={imageUrl}
            onChange={setImageUrl}
          />
          <AdminMediaField
            label="Video URL or upload"
            resourceType="video"
            category={tab === 'plans' ? 'workout' : 'class'}
            value={videoUrl}
            onChange={setVideoUrl}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.kind === 'plans' ? 'workout plan' : 'guided class'}`}
        description={`Delete "${deleteTarget?.item?.name || deleteTarget?.item?.title || ''}"?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
