'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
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
import { getMealImageUrl } from '@/components/plans/meal-visuals';
import { cn } from '@/lib/utils';

export interface PickerFood {
  _id?: string;
  id?: string;
  name: string;
  servingSize: string;
  servingWeightGrams?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  preference?: FoodPreference | string;
  imageUrl?: string;
}

interface FoodPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  foods: PickerFood[];
  onFoodsSelected: (selected: PickerFood[]) => void;
  onFoodCreated: (created: PickerFood) => void;
  mode?: 'trainer' | 'self';
}

const PREF_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: 'all' },
  { label: 'Veg', value: FoodPreference.VEG },
  { label: 'Non-Veg', value: FoodPreference.NON_VEG },
  { label: 'Egg', value: FoodPreference.EGGETARIAN },
  { label: 'Vegan', value: FoodPreference.VEGAN },
];

export function FoodPickerModal({
  open,
  onOpenChange,
  foods,
  onFoodsSelected,
  onFoodCreated,
  mode = 'trainer',
}: FoodPickerModalProps) {
  const api = useApiClient();
  const [search, setSearch] = useState('');
  const [prefFilter, setPrefFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Inline custom food form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('100g');
  const [customGrams, setCustomGrams] = useState('100');
  const [customKcal, setCustomKcal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customPref, setCustomPref] = useState<FoodPreference>(FoodPreference.VEG);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((f) => {
      if (prefFilter !== 'all' && f.preference !== prefFilter) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [foods, search, prefFilter]);

  const toggleFood = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const picked = foods.filter((f) => selectedIds.includes(String(f._id || f.id)));
    if (picked.length > 0) {
      onFoodsSelected(picked);
    }
    setSelectedIds([]);
    onOpenChange(false);
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    setCreating(true);
    try {
      const payload = {
        name: customName.trim(),
        servingSize: customServing.trim() || '1 serving',
        servingWeightGrams: Math.max(1, Number(customGrams) || 100),
        calories: Math.max(0, Number(customKcal) || 0),
        protein: Math.max(0, Number(customProtein) || 0),
        carbs: Math.max(0, Number(customCarbs) || 0),
        fat: Math.max(0, Number(customFat) || 0),
        preference: customPref,
        ...(customImageUrl.trim() ? { imageUrl: customImageUrl.trim() } : { imageUrl: getMealImageUrl(customName.trim(), 'lunch') }),
      };
      const res =
        mode === 'self'
          ? await api.createMyFood(payload)
          : await api.createFood(payload);
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Could not create custom food');
      }
      const created = res.data as unknown as PickerFood;
      const newId = String(created._id || created.id || '');
      onFoodCreated(created);
      if (newId) {
        setSelectedIds((prev) => [...prev, newId]);
      }
      toast.success(`Added "${created.name}" to your food database`);
      setCustomName('');
      setCustomKcal('');
      setCustomProtein('');
      setCustomCarbs('');
      setCustomFat('');
      setCustomImageUrl('');
      setShowCustomForm(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create custom food');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Select Foods for Meal</DialogTitle>
          <DialogDescription>
            Search the IFCT food database, filter by dietary preference, or create a custom food item.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Search + Custom Food toggle */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search foods (e.g., Paneer, Oats, Chicken, Dal)..."
                className="pl-8"
              />
            </div>
            <Button
              type="button"
              variant={showCustomForm ? 'secondary' : 'outline'}
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => setShowCustomForm((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />
              {showCustomForm ? 'Close Custom Form' : 'Create Custom Food'}
            </Button>
          </div>

          {/* Dietary preference pills */}
          <div className="flex flex-wrap gap-1.5">
            {PREF_FILTERS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPrefFilter(p.value)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  prefFilter === p.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-background text-muted-foreground hover:bg-muted'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Inline Custom Food Form */}
          {showCustomForm && (
            <form
              onSubmit={handleCreateCustomFood}
              className="space-y-3 rounded-lg border bg-muted/40 p-3"
            >
              <div className="text-xs font-semibold text-foreground">
                New Custom Food Item
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Food Name</Label>
                  <Input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., Homemade Protein Shake"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Preference</Label>
                  <Select
                    value={customPref}
                    onValueChange={(v) => setCustomPref(v as FoodPreference)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={FoodPreference.VEG}>Vegetarian</SelectItem>
                      <SelectItem value={FoodPreference.NON_VEG}>Non-Veg</SelectItem>
                      <SelectItem value={FoodPreference.EGGETARIAN}>Eggetarian</SelectItem>
                      <SelectItem value={FoodPreference.VEGAN}>Vegan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Serving Label</Label>
                  <Input
                    value={customServing}
                    onChange={(e) => setCustomServing(e.target.value)}
                    placeholder="1 scoop / 100g"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Calories</Label>
                  <Input
                    type="number"
                    min="0"
                    value={customKcal}
                    onChange={(e) => setCustomKcal(e.target.value)}
                    placeholder="120"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Protein (g)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    placeholder="24"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Carbs (g)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    placeholder="3"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fat (g)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    placeholder="1"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Image URL (optional)</Label>
                <Input
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="https://... (leave blank for automatic food photo)"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCustomForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={creating}>
                  {creating ? 'Saving...' : 'Save & Select Food'}
                </Button>
              </div>
            </form>
          )}

          {/* Food Results List */}
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {filteredFoods.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No foods match &ldquo;{search}&rdquo;. Try creating a custom food above.
              </div>
            ) : (
              filteredFoods.map((food) => {
                const id = String(food._id || food.id || food.name);
                const checked = selectedIds.includes(id);
                return (
                  <label
                    key={id}
                    className={cn(
                      'flex cursor-pointer flex-col gap-2 rounded-md border p-2.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-3',
                      checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleFood(id)}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMealImageUrl(food.name, 'lunch', food.imageUrl)}
                        alt={food.name}
                        className="h-10 w-10 shrink-0 rounded-md bg-muted object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-foreground">
                          <span className="truncate">{food.name}</span>
                          {food.preference && (
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {String(food.preference).replace('_', '-')}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {food.servingSize}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center justify-between pl-7 text-xs tabular-nums text-muted-foreground sm:block sm:pl-0 sm:text-right">
                      <div className="font-semibold text-foreground">{food.calories} kcal</div>
                      <div>
                        {food.protein}P / {food.carbs}C / {food.fat}F
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleConfirm}
          >
            Add {selectedIds.length > 0 ? `(${selectedIds.length}) ` : ''}to Meal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
