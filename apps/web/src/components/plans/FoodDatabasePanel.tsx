'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Search } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { getMealImageUrl } from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

interface FoodEntry {
  _id?: string;
  id?: string;
  name: string;
  servingSize: string;
  servingWeightGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  preference: FoodPreference;
  imageUrl?: string;
  isVerified?: boolean;
}

export function FoodDatabasePanel() {
  const api = useApiClient();
  const [foods, setFoods] = useState<FoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [preference, setPreference] = useState('all');

  // Create modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [servingSize, setServingSize] = useState('1 katori');
  const [servingWeightGrams, setServingWeightGrams] = useState('150');
  const [calories, setCalories] = useState('180');
  const [protein, setProtein] = useState('8');
  const [carbs, setCarbs] = useState('24');
  const [fat, setFat] = useState('5');
  const [newPref, setNewPref] = useState<FoodPreference>(FoodPreference.VEG);
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadFoods = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getFoods({
        q: debouncedSearch || undefined,
        preference: preference !== 'all' ? preference : undefined,
        limit: 100,
      });
      setFoods((res.data as unknown as FoodEntry[]) || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load IFCT food database');
    } finally {
      setLoading(false);
    }
  }, [api, debouncedSearch, preference]);

  useEffect(() => {
    loadFoods();
  }, [loadFoods]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createFood({
        name: name.trim(),
        servingSize: servingSize.trim(),
        servingWeightGrams: Number(servingWeightGrams),
        calories: Number(calories),
        protein: Number(protein),
        carbs: Number(carbs),
        fat: Number(fat),
        preference: newPref,
        imageUrl: imageUrl.trim() || getMealImageUrl(name.trim(), 'lunch'),
      });
      toast.success(`"${name.trim()}" added to food library`);
      setName('');
      setImageUrl('');
      setDialogOpen(false);
      await loadFoods();
    } catch (err: any) {
      toast.error(err.message || 'Could not add custom food');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      {/* Integrated Toolbar */}
      <div className="flex flex-col gap-3 border-b bg-card px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Tabs value={preference} onValueChange={setPreference}>
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
              <TabsTrigger value={FoodPreference.VEG} className="text-xs">Veg</TabsTrigger>
              <TabsTrigger value={FoodPreference.NON_VEG} className="text-xs">Non-Veg</TabsTrigger>
              <TabsTrigger value={FoodPreference.EGGETARIAN} className="text-xs">Egg</TabsTrigger>
              <TabsTrigger value={FoodPreference.VEGAN} className="text-xs">Vegan</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search roti, dal, paneer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs"
            />
          </div>

          <span className="hidden font-mono text-[11px] tabular-nums text-muted-foreground md:inline">
            {foods.length} item{foods.length === 1 ? '' : 's'}
          </span>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9">
              <Plus className="h-3.5 w-3.5" />
              Add Custom Food
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Custom Food</DialogTitle>
              <DialogDescription>
                Add a custom meal item or supplement to your nutrition library.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="food-name">Food Name</Label>
                <Input
                  id="food-name"
                  placeholder="e.g., Sattu Protein Drink"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="food-serving">Serving Label</Label>
                  <Input
                    id="food-serving"
                    placeholder="1 glass (300ml)"
                    value={servingSize}
                    onChange={(e) => setServingSize(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="food-grams">Weight (g)</Label>
                  <Input
                    id="food-grams"
                    type="number"
                    min="1"
                    value={servingWeightGrams}
                    onChange={(e) => setServingWeightGrams(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="food-kcal">Kcal</Label>
                  <Input
                    id="food-kcal"
                    type="number"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="food-p">Protein (g)</Label>
                  <Input
                    id="food-p"
                    type="number"
                    step="0.1"
                    min="0"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="food-c">Carbs (g)</Label>
                  <Input
                    id="food-c"
                    type="number"
                    step="0.1"
                    min="0"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="food-f">Fat (g)</Label>
                  <Input
                    id="food-f"
                    type="number"
                    step="0.1"
                    min="0"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Dietary Preference</Label>
                <Select
                  value={newPref}
                  onValueChange={(val) => setNewPref(val as FoodPreference)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={FoodPreference.VEG}>Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.NON_VEG}>Non-Vegetarian</SelectItem>
                    <SelectItem value={FoodPreference.EGGETARIAN}>Eggetarian</SelectItem>
                    <SelectItem value={FoodPreference.VEGAN}>Vegan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="food-img">Image URL (optional)</Label>
                <Input
                  id="food-img"
                  placeholder="https://... (auto-assigned if left blank)"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? 'Saving...' : 'Save Food'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Food Table */}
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
              <TableHead>Food item</TableHead>
              <TableHead>Serving</TableHead>
              <TableHead className="text-right">Calories</TableHead>
              <TableHead className="text-right">Protein</TableHead>
              <TableHead className="text-right">Carbs</TableHead>
              <TableHead className="text-right">Fat</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Source</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {foods.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                  No food items found matching your filter.
                </TableCell>
              </TableRow>
            ) : (
              foods.map((food) => (
                <TableRow key={food._id || food.id || food.name}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMealImageUrl(food.name, 'lunch', food.imageUrl)}
                        alt={food.name}
                        className="h-8 w-8 shrink-0 rounded-sm border bg-muted object-cover"
                      />
                      <span className="font-medium text-foreground">{food.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {food.servingSize} ({food.servingWeightGrams}g)
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                    {food.calories} kcal
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums text-primary">
                    {food.protein}g
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {food.carbs}g
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {food.fat}g
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[11px] font-normal capitalize">
                      {food.preference.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {food.isVerified !== false ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                        <CheckCircle2 className="h-3 w-3" />
                        IFCT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                        Custom
                      </span>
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
