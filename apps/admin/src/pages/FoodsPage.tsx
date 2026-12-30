import React, { useCallback, useEffect, useState } from 'react';
import { Film, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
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
} from '@/components/ui/primitives';

export function FoodsPage() {
  const api = useAdminApi();
  const [foods, setFoods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [preference, setPreference] = useState('all');
  const [mediaFilter, setMediaFilter] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [servingSize, setServingSize] = useState('1 katori');
  const [servingWeightGrams, setServingWeightGrams] = useState('150');
  const [calories, setCalories] = useState('150');
  const [protein, setProtein] = useState('6');
  const [carbs, setCarbs] = useState('20');
  const [fat, setFat] = useState('4');
  const [pref, setPref] = useState<FoodPreference>(FoodPreference.VEG);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminFoods({
        q: debounced || undefined,
        preference,
        media: mediaFilter,
      });
      setFoods(res.data || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load foods');
    } finally {
      setLoading(false);
    }
  }, [api, debounced, preference, mediaFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setServingSize('1 katori');
    setServingWeightGrams('150');
    setCalories('150');
    setProtein('6');
    setCarbs('20');
    setFat('4');
    setPref(FoodPreference.VEG);
    setImageUrl('');
    setVideoUrl('');
    setDialogOpen(true);
  };

  const openEdit = (food: any) => {
    setEditing(food);
    setName(food.name || '');
    setServingSize(food.servingSize || '1 serving');
    setServingWeightGrams(String(food.servingWeightGrams ?? 100));
    setCalories(String(food.calories ?? 0));
    setProtein(String(food.protein ?? 0));
    setCarbs(String(food.carbs ?? 0));
    setFat(String(food.fat ?? 0));
    setPref(food.preference || FoodPreference.VEG);
    setImageUrl(food.imageUrl || '');
    setVideoUrl(food.videoUrl || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      servingSize: servingSize.trim(),
      servingWeightGrams: Number(servingWeightGrams),
      calories: Number(calories),
      protein: Number(protein),
      carbs: Number(carbs),
      fat: Number(fat),
      preference: pref,
      imageUrl: imageUrl.trim() || null,
      videoUrl: videoUrl.trim() || null,
    };
    try {
      if (editing) {
        await api.updateAdminFood(editing._id, payload);
        toast.success(`Updated "${name.trim()}"`);
      } else {
        await api.createAdminFood(payload);
        toast.success(`Created "${name.trim()}"`);
      }
      setDialogOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not save food');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteAdminFood(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Could not delete food');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Database Media"
        description="Upload or update images, prep videos, and nutrition macros for IFCT & platform foods."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add food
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
                placeholder="Search food name..."
                className="pl-8"
              />
            </div>

            <NativeSelect value={preference} onChange={(e) => setPreference(e.target.value)}>
              <option value="all">All types</option>
              <option value={FoodPreference.VEG}>Veg</option>
              <option value={FoodPreference.NON_VEG}>Non-Veg</option>
              <option value={FoodPreference.EGGETARIAN}>Egg</option>
              <option value={FoodPreference.VEGAN}>Vegan</option>
            </NativeSelect>

            <NativeSelect value={mediaFilter} onChange={(e) => setMediaFilter(e.target.value)}>
              <option value="all">All media</option>
              <option value="missing-image">Missing image</option>
              <option value="missing-video">Missing video</option>
              <option value="has-video">Has video</option>
            </NativeSelect>
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {foods.length} item{foods.length === 1 ? '' : 's'}
          </span>
        </div>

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
                <TableHead>Food</TableHead>
                <TableHead>Serving</TableHead>
                <TableHead className="text-right">Kcal</TableHead>
                <TableHead className="text-right">P / C / F</TableHead>
                <TableHead>Media</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {foods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    No food items match this filter.
                  </TableCell>
                </TableRow>
              ) : (
                foods.map((food) => (
                  <TableRow key={food._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {food.imageUrl ? (
                          <img
                            src={food.imageUrl}
                            alt={food.name}
                            className="h-10 w-10 shrink-0 rounded-sm border bg-muted object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-dashed bg-muted/40 text-[10px] text-muted-foreground">
                            No img
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-medium text-foreground">{food.name}</div>
                          <Badge className="mt-0.5 px-1.5 py-0 text-[10px] capitalize">
                            {String(food.preference || '').replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {food.servingSize} ({food.servingWeightGrams}g)
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                      {food.calories}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {food.protein} / {food.carbs} / {food.fat}g
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={food.imageUrl ? 'success' : 'warning'} className="text-[10px]">
                          {food.imageUrl ? 'Image' : 'No image'}
                        </Badge>
                        {food.videoUrl && (
                          <Badge variant="primary" className="text-[10px]">
                            <Film className="h-2.5 w-2.5" />
                            Video
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="outline" size="sm" className="h-7 px-2.5" onClick={() => openEdit(food)}>
                          <Pencil className="h-3 w-3" />
                          Edit media
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteTarget(food)}>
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
        title={editing ? `Edit Food: ${editing.name}` : 'Add Platform Food'}
        description="Upload a photo or prep video to Cloudinary, or paste any direct URL."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Food name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Serving label</Label>
              <Input value={servingSize} onChange={(e) => setServingSize(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Weight (g)</Label>
              <Input
                type="number"
                min="1"
                value={servingWeightGrams}
                onChange={(e) => setServingWeightGrams(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div className="space-y-1">
              <Label>Kcal</Label>
              <Input type="number" min="0" value={calories} onChange={(e) => setCalories(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Protein</Label>
              <Input type="number" step="0.1" min="0" value={protein} onChange={(e) => setProtein(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Carbs</Label>
              <Input type="number" step="0.1" min="0" value={carbs} onChange={(e) => setCarbs(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Fat</Label>
              <Input type="number" step="0.1" min="0" value={fat} onChange={(e) => setFat(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Preference</Label>
            <NativeSelect
              value={pref}
              onChange={(e) => setPref(e.target.value as FoodPreference)}
              className="w-full"
            >
              <option value={FoodPreference.VEG}>Vegetarian</option>
              <option value={FoodPreference.NON_VEG}>Non-Vegetarian</option>
              <option value={FoodPreference.EGGETARIAN}>Eggetarian</option>
              <option value={FoodPreference.VEGAN}>Vegan</option>
            </NativeSelect>
          </div>

          <AdminMediaField
            label="Food photo"
            resourceType="image"
            category="food"
            value={imageUrl}
            onChange={setImageUrl}
          />
          <AdminMediaField
            label="Preparation video (optional)"
            resourceType="video"
            category="food"
            value={videoUrl}
            onChange={setVideoUrl}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save food'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete food item"
        description={`Delete "${deleteTarget?.name || ''}" from the global food catalog?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
