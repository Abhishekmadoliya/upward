import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { FoodPreference, PlanOwnerType } from '@fitpro/constants';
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

export function DietsPage() {
  const api = useAdminApi();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'plans' | 'recipes'>(
    searchParams.get('tab') === 'recipes' ? 'recipes' : 'plans'
  );
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [targetCalories, setTargetCalories] = useState('1800');
  const [pref, setPref] = useState<FoodPreference>(FoodPreference.VEG);
  const [prepMinutes, setPrepMinutes] = useState('20');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ item: any; kind: 'plans' | 'recipes' } | null>(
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
      const [pRes, rRes] = await Promise.all([
        api.getAdminDietPlans(debounced || undefined),
        api.getAdminRecipes(debounced || undefined),
      ]);
      setPlans(pRes.data || []);
      setRecipes(rRes.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load diet catalog');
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
    setNotes('');
    setTargetCalories('1800');
    setPref(FoodPreference.VEG);
    setPrepMinutes('20');
    setImageUrl('');
    setVideoUrl('');
    setDialogOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setTitle(item.name || '');
    setNotes(tab === 'plans' ? item.notes || '' : item.description || '');
    setTargetCalories(String(item.targetCalories ?? 1800));
    setPref(item.preference || FoodPreference.VEG);
    setPrepMinutes(String(item.prepMinutes ?? 20));
    setImageUrl(item.imageUrl || '');
    setVideoUrl(item.videoUrl || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (tab === 'plans') {
        const payload = {
          name: title.trim(),
          notes: notes.trim() || null,
          targetCalories: Number(targetCalories) || 0,
          imageUrl: imageUrl.trim() || null,
          videoUrl: videoUrl.trim() || null,
          ...(editing ? {} : { ownerType: PlanOwnerType.SYSTEM, isTemplate: true }),
        };
        if (editing) await api.updateAdminDietPlan(editing._id, payload);
        else await api.createAdminDietPlan(payload);
      } else {
        const payload = {
          name: title.trim(),
          description: notes.trim() || null,
          preference: pref,
          prepMinutes: Number(prepMinutes) || undefined,
          imageUrl: imageUrl.trim() || null,
          videoUrl: videoUrl.trim() || null,
          ...(editing ? {} : { ownerType: 'system' }),
        };
        if (editing) await api.updateAdminRecipe(editing._id, payload);
        else await api.createAdminRecipe(payload);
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
      if (deleteTarget.kind === 'plans') await api.deleteAdminDietPlan(deleteTarget.item._id);
      else await api.deleteAdminRecipe(deleteTarget.item._id);
      toast.success(`Deleted "${deleteTarget.item.name}"`);
      setDeleteTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete entry');
    } finally {
      setDeleting(false);
    }
  };

  const items = tab === 'plans' ? plans : recipes;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diets & Recipes Media"
        description="Manage cover images and explainer/cooking videos for diet plans and recipes."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add {tab === 'plans' ? 'diet plan' : 'recipe'}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <TabBar
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'plans', label: `Diet Plans (${plans.length})` },
              { value: 'recipes', label: `Recipes (${recipes.length})` },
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
                <TableHead>{tab === 'plans' ? 'Diet plan' : 'Recipe'}</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>{tab === 'plans' ? 'Target kcal' : 'Pref / Prep'}</TableHead>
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
                items.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-10 w-14 shrink-0 rounded-sm border bg-muted object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-sm border border-dashed bg-muted/40 text-[10px] text-muted-foreground">
                            No img
                          </div>
                        )}
                        <span className="truncate font-medium text-foreground">{item.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className="capitalize">{item.ownerType || 'trainer'}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {tab === 'plans'
                        ? item.targetCalories
                          ? `${item.targetCalories} kcal`
                          : '—'
                        : `${String(item.preference || '').replace('_', ' ')}${
                            item.prepMinutes ? ` · ${item.prepMinutes}m` : ''
                          }`}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={item.imageUrl ? 'success' : 'warning'} className="text-[10px]">
                          {item.imageUrl ? 'Image' : 'No image'}
                        </Badge>
                        {item.videoUrl && (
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
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? `Edit ${editing.name}` : `Add ${tab === 'plans' ? 'Diet Plan' : 'Recipe'}`}
        description="Attach cover image and optional cooking/explainer video."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          {tab === 'plans' ? (
            <div className="space-y-1.5">
              <Label>Daily target calories (kcal)</Label>
              <Input
                type="number"
                min="0"
                value={targetCalories}
                onChange={(e) => setTargetCalories(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Preference</Label>
                <NativeSelect
                  value={pref}
                  onChange={(e) => setPref(e.target.value as FoodPreference)}
                  className="w-full"
                >
                  <option value={FoodPreference.VEG}>Veg</option>
                  <option value={FoodPreference.NON_VEG}>Non-Veg</option>
                  <option value={FoodPreference.EGGETARIAN}>Egg</option>
                  <option value={FoodPreference.VEGAN}>Vegan</option>
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label>Prep minutes</Label>
                <Input
                  type="number"
                  min="1"
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>{tab === 'plans' ? 'Notes' : 'Description'}</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <AdminMediaField
            label="Cover image"
            resourceType="image"
            category={tab === 'plans' ? 'diet' : 'recipe'}
            value={imageUrl}
            onChange={setImageUrl}
          />
          <AdminMediaField
            label="Video URL or upload"
            resourceType="video"
            category={tab === 'plans' ? 'diet' : 'recipe'}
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
        title={`Delete ${deleteTarget?.kind === 'plans' ? 'diet plan' : 'recipe'}`}
        description={`Delete "${deleteTarget?.item?.name || ''}"?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
