'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ChefHat, Clock, Play, Plus, Search, Trash2, Utensils } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { getMealImageUrl } from '@/components/plans/meal-visuals';
import { parseYouTubeVideo } from '@/components/plans/VideoMediaManager';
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

function sumRecipeMacros(recipe: any) {
  const s = Math.max(1, Number(recipe.servings) || 1);
  const tot = (recipe.ingredients || []).reduce(
    (acc: any, ing: any) => ({
      kcal: acc.kcal + (Number(ing.calories) || 0),
      p: acc.p + (Number(ing.protein) || 0),
      c: acc.c + (Number(ing.carbs) || 0),
      f: acc.f + (Number(ing.fat) || 0),
    }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );
  return {
    kcal: Math.round(tot.kcal / s),
    p: Number((tot.p / s).toFixed(1)),
    c: Number((tot.c / s).toFixed(1)),
    f: Number((tot.f / s).toFixed(1)),
  };
}

export default function ClientRecipesPage() {
  const api = useApiClient();
  const todayDate = new Date().toISOString().slice(0, 10);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pref, setPref] = useState('all');
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [logMealType, setLogMealType] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>('lunch');

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [servings, setServings] = useState('1');
  const [recipePref, setRecipePref] = useState<FoodPreference>(FoodPreference.VEG);
  const [ingName, setIngName] = useState('');
  const [ingKcal, setIngKcal] = useState('300');
  const [ingP, setIngP] = useState('25');
  const [ingC, setIngC] = useState('30');
  const [ingF, setIngF] = useState('8');
  const [stepsText, setStepsText] = useState('');
  const [creating, setCreating] = useState(false);

  const loadRecipes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getRecipes({
        ...(search.trim() ? { q: search.trim() } : {}),
        ...(pref !== 'all' ? { preference: pref } : {}),
      });
      setRecipes(res.data || []);
    } catch (err: any) {
      toast.error(err.message || 'Could not load recipes');
    } finally {
      setLoading(false);
    }
  }, [api, search, pref]);

  useEffect(() => {
    loadRecipes();
  }, [loadRecipes]);

  const handleLogRecipe = async (recipe: any) => {
    const perServing = sumRecipeMacros(recipe);
    try {
      await api.logFoodItem({
        date: todayDate,
        mealType: logMealType,
        name: recipe.name,
        servingSize: `1 serving (of ${recipe.servings || 1})`,
        portionMultiplier: 1,
        calories: perServing.kcal,
        protein: perServing.p,
        carbs: perServing.c,
        fat: perServing.f,
      });
      toast.success(`Logged "${recipe.name}" to today's ${logMealType}`);
      setSelectedRecipe(null);
    } catch (err: any) {
      toast.error(err.message || 'Could not log recipe');
    }
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createMyRecipe({
        name: name.trim(),
        description: description.trim() || undefined,
        prepMinutes: Math.max(1, Number(prepMinutes) || 15),
        servings: Math.max(1, Number(servings) || 1),
        preference: recipePref,
        ingredients: [
          {
            name: ingName.trim() || 'Main ingredients',
            calories: Number(ingKcal) || 0,
            protein: Number(ingP) || 0,
            carbs: Number(ingC) || 0,
            fat: Number(ingF) || 0,
          },
        ],
        instructions: stepsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      });
      toast.success(`Saved recipe "${name.trim()}"`);
      setCreateOpen(false);
      setName('');
      setDescription('');
      setIngName('');
      setStepsText('');
      await loadRecipes();
    } catch (err: any) {
      toast.error(err.message || 'Could not save recipe');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteMyRecipe(id);
      toast.success('Recipe deleted');
      await loadRecipes();
    } catch (err: any) {
      toast.error(err.message || 'Could not delete recipe');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            High-protein Indian meals &amp; one-tap logging
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Recipes
          </h1>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]"
              title="Save a custom meal you cook often"
            >
              <Plus className="h-4 w-4" />
              Create recipe
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border">
            <DialogHeader>
              <DialogTitle className="text-xl font-extrabold tracking-tight">
                New Personal Recipe
              </DialogTitle>
              <DialogDescription>
                Save a meal you cook often so you can log it in one tap.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateRecipe} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Recipe Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g., Paneer Bhurji Wrap"
                  className="rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-2">
                <div className="col-span-2 space-y-1 sm:col-span-1">
                  <Label className="text-xs font-bold">Preference</Label>
                  <Select value={recipePref} onValueChange={(v) => setRecipePref(v as FoodPreference)}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      <SelectItem value={FoodPreference.VEG}>Veg</SelectItem>
                      <SelectItem value={FoodPreference.NON_VEG}>Non-Veg</SelectItem>
                      <SelectItem value={FoodPreference.EGGETARIAN}>Egg</SelectItem>
                      <SelectItem value={FoodPreference.VEGAN}>Vegan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Prep (min)</Label>
                  <Input type="number" min="1" value={prepMinutes} onChange={(e) => setPrepMinutes(e.target.value)} className="rounded-xl" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Servings</Label>
                  <Input type="number" min="1" value={servings} onChange={(e) => setServings(e.target.value)} className="rounded-xl" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Ingredients Summary</Label>
                <Input value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder="100g paneer, 1 roti, spices" required className="rounded-xl" />
              </div>
              <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4 sm:gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Total kcal</Label>
                  <Input type="number" min="0" value={ingKcal} onChange={(e) => setIngKcal(e.target.value)} className="rounded-xl tabular-nums" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Protein</Label>
                  <Input type="number" min="0" step="0.1" value={ingP} onChange={(e) => setIngP(e.target.value)} className="rounded-xl tabular-nums" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Carbs</Label>
                  <Input type="number" min="0" step="0.1" value={ingC} onChange={(e) => setIngC(e.target.value)} className="rounded-xl tabular-nums" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fat</Label>
                  <Input type="number" min="0" step="0.1" value={ingF} onChange={(e) => setIngF(e.target.value)} className="rounded-xl tabular-nums" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Steps (one per line)</Label>
                <Textarea rows={3} value={stepsText} onChange={(e) => setStepsText(e.target.value)} placeholder="Chop veggies&#10;Cook paneer..." className="rounded-xl" />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={creating} className="rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]">
                  {creating ? 'Saving...' : 'Save recipe'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search + Pill Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {['all', ...Object.values(FoodPreference)].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPref(p)}
              className={cn(
                'shrink-0 rounded-full px-4 py-2 text-xs font-semibold capitalize transition-all',
                pref === p
                  ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                  : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
              )}
            >
              {p === 'all' ? 'All' : p.replace('_', '-')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipes..."
            className="h-10 rounded-full border-slate-200 bg-white pl-10 shadow-sm focus-visible:ring-[#4ea854] dark:border-border dark:bg-card"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-[24px]" />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[26px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
            <ChefHat className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-foreground">
            No recipes found
          </h2>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Try another filter or create your own high-protein recipe to log in one tap.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => {
            const per = sumRecipeMacros(r);
            const img = getMealImageUrl(r.name, 'lunch', r.imageUrl);
            return (
              <div
                key={r._id || r.id}
                className="flex flex-col justify-between overflow-hidden rounded-[24px] bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-transform hover:-translate-y-0.5 dark:bg-card"
              >
                <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt={r.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold capitalize text-slate-900 backdrop-blur-sm">
                        {String(r.preference).replace('_', '-')}
                      </span>
                      {r.ownerType === 'self' && (
                        <span className="rounded-full bg-[#4ea854] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Custom
                        </span>
                      )}
                    </div>
                    {r.prepMinutes && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        <Clock className="h-3 w-3" /> {r.prepMinutes}m
                      </span>
                    )}
                  </div>
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-white">
                    <span className="rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-bold tabular-nums backdrop-blur-sm">
                      {per.kcal} kcal
                    </span>
                    {r.videoUrl && (
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#4ea854] shadow">
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold leading-snug text-slate-900 dark:text-foreground">
                      {r.name}
                    </h3>
                    {r.description && (
                      <p className="line-clamp-2 text-xs text-slate-500 dark:text-muted-foreground">
                        {r.description}
                      </p>
                    )}
                    <p className="pt-1 text-xs font-semibold tabular-nums text-[#2e7d32] dark:text-emerald-400">
                      {per.p}g P · {per.c}g C · {per.f}g F{' '}
                      <span className="font-normal text-slate-400">/ serving</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedRecipe(r)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4ea854] text-xs font-bold text-white transition-colors hover:bg-[#429248]"
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      View &amp; log
                    </button>
                    {r.ownerType === 'self' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(r._id || r.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rose-200 text-rose-500 hover:bg-rose-50"
                        title="Delete custom recipe"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(selectedRecipe)} onOpenChange={(o) => !o && setSelectedRecipe(null)}>
        <DialogContent className="max-w-lg rounded-[26px] border-slate-100 p-5 sm:p-6 dark:border-border">
          {selectedRecipe && (() => {
            const per = sumRecipeMacros(selectedRecipe);
            const yt = selectedRecipe.videoUrl ? parseYouTubeVideo(selectedRecipe.videoUrl) : null;
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="text-xl font-extrabold tracking-tight">
                    {selectedRecipe.name}
                  </DialogTitle>
                  <DialogDescription>
                    {per.kcal} kcal · {per.p}P / {per.c}C / {per.f}F per serving ({selectedRecipe.servings} serving(s))
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 text-sm">
                  {selectedRecipe.videoUrl && (
                    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
                      {yt ? (
                        <iframe src={yt.embedUrl} title={selectedRecipe.name} className="h-full w-full" allowFullScreen />
                      ) : (
                        <video src={selectedRecipe.videoUrl} controls className="h-full w-full" />
                      )}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Ingredients</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-foreground">
                      {(selectedRecipe.ingredients || []).map((ing: any, i: number) => (
                        <li key={i} className="flex justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-muted/40">
                          <span className="min-w-0 break-words">{ing.name} {ing.quantityText ? `— ${ing.quantityText}` : ''}</span>
                          <span className="shrink-0 font-semibold tabular-nums text-slate-500">{ing.calories} kcal</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {(selectedRecipe.instructions || []).length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Instructions</p>
                      <ol className="mt-1.5 list-decimal space-y-1.5 pl-5 text-xs text-slate-600 dark:text-muted-foreground">
                        {selectedRecipe.instructions.map((st: string, i: number) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  <div className="space-y-1.5 border-t pt-3">
                    <Label className="text-xs font-bold">Log 1 serving to today&apos;s meal</Label>
                    <Select value={logMealType} onValueChange={(v: any) => setLogMealType(v)}>
                      <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-2xl">
                        <SelectItem value="breakfast">Breakfast</SelectItem>
                        <SelectItem value="lunch">Lunch</SelectItem>
                        <SelectItem value="snacks">Snacks</SelectItem>
                        <SelectItem value="dinner">Dinner</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" className="rounded-full" onClick={() => setSelectedRecipe(null)}>
                    Close
                  </Button>
                  <Button className="rounded-full bg-[#4ea854] px-6 font-bold hover:bg-[#429248]" onClick={() => handleLogRecipe(selectedRecipe)}>
                    Log as meal
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
