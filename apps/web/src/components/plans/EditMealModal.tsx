'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ChevronLeft, Clock, Heart, Minus, Plus, Shuffle, X } from 'lucide-react';
import { toast } from 'sonner';
import { MealNutritionRing } from '@/components/plans/MealNutritionRing';
import { FoodPickerModal, PickerFood } from '@/components/plans/FoodPickerModal';
import { SwapMealItemModal } from '@/components/plans/SwapMealItemModal';
import {
  WEEKDAY_OPTIONS,
  estimatePrepMinutes,
  getMealImageUrl,
} from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface EditableMealItem {
  foodId: string;
  name: string;
  imageUrl?: string;
  portionMultiplier: number;
  cachedCalories: number;
  cachedProtein: number;
  cachedCarbs: number;
  cachedFat: number;
  baseCalories?: number;
  baseProtein?: number;
  baseCarbs?: number;
  baseFat?: number;
  fiberG?: number;
  preference?: string;
}

interface EditMealModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meal: any | null;
  allFoods: PickerFood[];
  canSave: boolean;
  activeWeekday?: number; // 1=Mon..7=Sun
  planHasDays?: boolean;
  onSaveMeal: (updatedItems: EditableMealItem[], selectedWeekdays: number[]) => Promise<void>;
  onFoodCreated: (created: PickerFood) => void;
}

export function EditMealModal({
  open,
  onOpenChange,
  meal,
  allFoods,
  canSave,
  activeWeekday = 1,
  planHasDays = false,
  onSaveMeal,
  onFoodCreated,
}: EditMealModalProps) {
  const [items, setItems] = useState<EditableMealItem[]>([]);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [selectedDows, setSelectedDows] = useState<number[]>([activeWeekday]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [swapTargetIdx, setSwapTargetIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!meal) return;
    const mapped: EditableMealItem[] = (meal.items || []).map((it: any) => {
      const mult = Number(it.portionMultiplier) || 1;
      const baseCalories =
        it.food?.calories !== undefined
          ? Number(it.food.calories)
          : (Number(it.cachedCalories) || 0) / mult;
      const baseProtein =
        it.food?.protein !== undefined
          ? Number(it.food.protein)
          : (Number(it.cachedProtein) || 0) / mult;
      const baseCarbs =
        it.food?.carbs !== undefined
          ? Number(it.food.carbs)
          : (Number(it.cachedCarbs) || 0) / mult;
      const baseFat =
        it.food?.fat !== undefined
          ? Number(it.food.fat)
          : (Number(it.cachedFat) || 0) / mult;
      return {
        foodId: String(it.foodId),
        name: it.food?.name || it.name || 'Food item',
        imageUrl: it.food?.imageUrl || it.imageUrl,
        portionMultiplier: mult,
        cachedCalories: Number(it.cachedCalories) || Math.round(baseCalories * mult),
        cachedProtein: Number(it.cachedProtein) || Number((baseProtein * mult).toFixed(1)),
        cachedCarbs: Number(it.cachedCarbs) || Number((baseCarbs * mult).toFixed(1)),
        cachedFat: Number(it.cachedFat) || Number((baseFat * mult).toFixed(1)),
        baseCalories,
        baseProtein,
        baseCarbs,
        baseFat,
        fiberG: Number(it.food?.micronutrients?.fiberG) || 0,
        preference: it.food?.preference,
      };
    });
    setItems(mapped);
    setSelectedDows(planHasDays ? [activeWeekday] : WEEKDAY_OPTIONS.map((w) => w.dow));
  }, [meal, open, activeWeekday, planHasDays]);

  if (!meal) return null;

  const totals = items.reduce(
    (acc, it) => ({
      kcal: acc.kcal + (Number(it.cachedCalories) || 0),
      p: acc.p + (Number(it.cachedProtein) || 0),
      c: acc.c + (Number(it.cachedCarbs) || 0),
      f: acc.f + (Number(it.cachedFat) || 0),
      fiber: acc.fiber + (Number(it.fiberG) || 0) * (it.portionMultiplier || 1),
    }),
    { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 }
  );

  const adjustItemPortion = (idx: number, delta: number) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const curMult = it.portionMultiplier || 1;
        const nextMult = Math.min(10, Math.max(0.5, Math.round((curMult + delta) * 2) / 2));
        const baseCal = it.baseCalories ?? it.cachedCalories / curMult;
        const baseP = it.baseProtein ?? it.cachedProtein / curMult;
        const baseC = it.baseCarbs ?? it.cachedCarbs / curMult;
        const baseF = it.baseFat ?? it.cachedFat / curMult;
        return {
          ...it,
          portionMultiplier: nextMult,
          baseCalories: baseCal,
          baseProtein: baseP,
          baseCarbs: baseC,
          baseFat: baseF,
          cachedCalories: Math.round(baseCal * nextMult),
          cachedProtein: Number((baseP * nextMult).toFixed(1)),
          cachedCarbs: Number((baseC * nextMult).toFixed(1)),
          cachedFat: Number((baseF * nextMult).toFixed(1)),
        };
      })
    );
  };

  const applySwapAt = (idx: number, pick: PickerFood, mult: number) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              foodId: String(pick._id || pick.id),
              name: pick.name,
              imageUrl: pick.imageUrl,
              portionMultiplier: mult,
              cachedCalories: Math.round(pick.calories * mult),
              cachedProtein: Number((pick.protein * mult).toFixed(1)),
              cachedCarbs: Number((pick.carbs * mult).toFixed(1)),
              cachedFat: Number((pick.fat * mult).toFixed(1)),
              baseCalories: pick.calories,
              baseProtein: pick.protein,
              baseCarbs: pick.carbs,
              baseFat: pick.fat,
              fiberG: Number((pick as any).micronutrients?.fiberG) || 0,
              preference: String(pick.preference || ''),
            }
          : it
      )
    );
    toast.success(`Swapped for "${pick.name}" (${mult}×)`);
  };

  const swapItemAt = (idx: number) => {
    setSwapTargetIdx(idx);
  };

  const randomizeSides = () => {
    if (items.length <= 1) {
      if (allFoods.length === 0) return;
      const pick = allFoods[Math.floor(Math.random() * allFoods.length)];
      setItems((prev) => [
        ...prev,
        {
          foodId: String(pick._id || pick.id),
          name: pick.name,
          imageUrl: pick.imageUrl,
          portionMultiplier: 1,
          cachedCalories: Math.round(pick.calories),
          cachedProtein: Number(pick.protein.toFixed(1)),
          cachedCarbs: Number(pick.carbs.toFixed(1)),
          cachedFat: Number(pick.fat.toFixed(1)),
          baseCalories: pick.calories,
          baseProtein: pick.protein,
          baseCarbs: pick.carbs,
          baseFat: pick.fat,
          fiberG: Number((pick as any).micronutrients?.fiberG) || 0,
        },
      ]);
      toast.success(`Added side: "${pick.name}"`);
      return;
    }
    const candidates = allFoods.filter((f) => String(f._id || f.id) !== items[items.length - 1].foodId);
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    applySwapAt(items.length - 1, pick, items[items.length - 1].portionMultiplier || 1);
  };

  const handleSave = async () => {
    if (items.length === 0) {
      toast.error('Keep at least one food item in this meal.');
      return;
    }
    if (selectedDows.length === 0) {
      toast.error('Select at least one day (Mon–Sun) to apply this meal.');
      return;
    }
    setSaving(true);
    try {
      await onSaveMeal(items, selectedDows);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not update meal');
    } finally {
      setSaving(false);
    }
  };

  const mainItem = items[0];
  const sideItems = items.slice(1);
  const prepMins = estimatePrepMinutes(meal.mealType || 'lunch', items.length);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-4xl overflow-y-auto rounded-[22px] bg-[#f4f7fa] p-3.5 sm:rounded-[28px] sm:p-6 dark:bg-background">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              title="Close meal editor"
              onClick={() => onOpenChange(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-foreground"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <DialogTitle className="text-xl font-extrabold text-slate-900 dark:text-foreground">
              Edit {meal.mealName || meal.mealType}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Select which weekdays this meal applies to, swap/add foods, and save changes.
            </DialogDescription>
          </div>
          <Button
            type="button"
            disabled={saving || !canSave}
            title={
              canSave
                ? 'Save this meal to the selected weekdays in your personal meal plan'
                : 'Generate your own personal meal plan to customize meals'
            }
            onClick={handleSave}
            className="rounded-full bg-[#4ea854] px-5 font-bold hover:bg-[#429248]"
          >
            {saving ? 'Saving...' : 'Save meal'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-4 lg:col-span-8">
            {/* Days Pill Row (Persisted!) */}
            <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-card">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 dark:text-foreground">
                  Apply changes to days
                </p>
                <span className="text-[11px] text-slate-500">
                  {selectedDows.length === 7
                    ? 'Every day'
                    : `${selectedDows.length} day(s) selected`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_OPTIONS.map((w) => {
                  const active = selectedDows.includes(w.dow);
                  return (
                    <button
                      key={w.dow}
                      type="button"
                      title={`Save this meal for ${w.label}`}
                      onClick={() =>
                        setSelectedDows((prev) =>
                          prev.includes(w.dow) ? prev.filter((d) => d !== w.dow) : [...prev, w.dow]
                        )
                      }
                      className={cn(
                        'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-emerald-100 text-[#2e7d32] dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                      )}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Dish Hero Card */}
            {mainItem && (
              <div className="overflow-hidden rounded-[22px] bg-white shadow-sm dark:bg-card">
                <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMealImageUrl(mainItem.name, meal.mealType, mainItem.imageUrl)}
                    alt={mainItem.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    title="Remove this item from the meal"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== 0))}
                    className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-800 shadow hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Save as favorite"
                    onClick={() =>
                      setLikedIds((p) => ({ ...p, [mainItem.foodId]: !p[mainItem.foodId] }))
                    }
                    className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"
                  >
                    <Heart
                      className={cn(
                        'h-4 w-4',
                        likedIds[mainItem.foodId] ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                      )}
                    />
                  </button>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-foreground">
                        {mainItem.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {Math.round(mainItem.cachedCalories)} cals, {mainItem.cachedProtein}p,{' '}
                        {mainItem.cachedFat}f, {mainItem.cachedCarbs}c
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-1 dark:bg-emerald-500/15">
                        <button
                          type="button"
                          title="Decrease portion by 0.5×"
                          disabled={(mainItem.portionMultiplier || 1) <= 0.5}
                          onClick={() => adjustItemPortion(0, -0.5)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 dark:bg-card dark:text-foreground"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[34px] text-center text-xs font-bold tabular-nums text-[#2e7d32] dark:text-emerald-300">
                          {mainItem.portionMultiplier || 1}×
                        </span>
                        <button
                          type="button"
                          title="Increase portion by 0.5×"
                          disabled={(mainItem.portionMultiplier || 1) >= 10}
                          onClick={() => adjustItemPortion(0, 0.5)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 dark:bg-card dark:text-foreground"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        title="Swap main dish with another food from the database"
                        onClick={() => swapItemAt(0)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Side Item Cards */}
            {sideItems.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {sideItems.map((side, sIdx) => {
                  const realIdx = sIdx + 1;
                  return (
                    <div
                      key={`${side.foodId}-${realIdx}`}
                      className="overflow-hidden rounded-[20px] bg-white shadow-sm dark:bg-card"
                    >
                      <div className="relative h-32 w-full overflow-hidden bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getMealImageUrl(side.name, 'snacks', side.imageUrl)}
                          alt={side.name}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          title="Remove this side item"
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== realIdx))
                          }
                          className="absolute left-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-800 shadow"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2.5 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-slate-900 dark:text-foreground">
                              {side.name}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {Math.round(side.cachedCalories)} cals, {side.cachedProtein}p,{' '}
                              {side.cachedFat}f, {side.cachedCarbs}c
                            </div>
                          </div>
                          <button
                            type="button"
                            title="Swap this side item"
                            onClick={() => swapItemAt(realIdx)}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-1 rounded-full bg-emerald-50 px-1.5 py-1 dark:bg-emerald-500/15">
                          <button
                            type="button"
                            title="Decrease portion by 0.5×"
                            disabled={(side.portionMultiplier || 1) <= 0.5}
                            onClick={() => adjustItemPortion(realIdx, -0.5)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 dark:bg-card dark:text-foreground"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-[11px] font-bold tabular-nums text-[#2e7d32] dark:text-emerald-300">
                            {side.portionMultiplier || 1}× serving
                          </span>
                          <button
                            type="button"
                            title="Increase portion by 0.5×"
                            disabled={(side.portionMultiplier || 1) >= 10}
                            onClick={() => adjustItemPortion(realIdx, 0.5)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 dark:bg-card dark:text-foreground"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Randomize Sides + Add Food Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                title="Swap or add a random healthy side dish"
                onClick={randomizeSides}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#4ea854]" />
                Randomize sides
              </button>
              <button
                type="button"
                title="Search IFCT or create a custom food to add to this meal"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
              >
                <Plus className="h-3.5 w-3.5 text-[#4ea854]" />
                Add food
              </button>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-[22px] bg-white p-5 shadow-sm dark:bg-card">
              <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">Per meal</h3>
              <div className="my-5">
                <MealNutritionRing
                  calories={totals.kcal}
                  subtitle="cal"
                  proteinG={totals.p}
                  fatG={totals.f}
                  carbsG={totals.c}
                  fiberG={totals.fiber}
                  size={140}
                />
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  { label: 'Protein', val: `${Math.round(totals.p)}g`, color: 'bg-[#4ea854]' },
                  { label: 'Fat', val: `${Math.round(totals.f)}g`, color: 'bg-amber-400' },
                  { label: 'Net carbs', val: `${Math.round(totals.c)}g`, color: 'bg-blue-500' },
                  { label: 'Fiber', val: `${Math.round(totals.fiber)}g`, color: 'bg-slate-400' },
                ].map((m) => (
                  <div key={m.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-muted-foreground">
                      <span className={cn('h-2 w-2 rounded-full', m.color)} />
                      {m.label}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-foreground">
                      {m.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] bg-white p-5 shadow-sm dark:bg-card">
              <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">Prep</h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-muted/40">
                  <div className="flex items-center justify-center gap-1 text-sm font-extrabold text-slate-900 tabular-nums dark:text-foreground">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    {prepMins} mins
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">Prep time</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-muted/40">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-foreground">₹</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">Budget friendly</div>
                </div>
              </div>
            </div>

            {Array.isArray(meal.substitutions) && meal.substitutions.length > 0 && (
              <div className="rounded-[22px] bg-white p-5 shadow-sm dark:bg-card">
                <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">
                  Coach-approved swaps
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {meal.substitutions.map((sub: string, i: number) => (
                    <span
                      key={i}
                      className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <SwapMealItemModal
          open={swapTargetIdx !== null}
          onOpenChange={(o) => {
            if (!o) setSwapTargetIdx(null);
          }}
          title={swapTargetIdx === 0 ? 'Swap Main Dish' : 'Swap Side Item'}
          currentName={swapTargetIdx !== null ? items[swapTargetIdx]?.name : undefined}
          currentPortion={
            swapTargetIdx !== null ? items[swapTargetIdx]?.portionMultiplier || 1 : 1
          }
          mealType={meal.mealType || 'lunch'}
          substitutions={Array.isArray(meal.substitutions) ? meal.substitutions : []}
          foods={allFoods}
          onConfirmSwap={(picked, mult) => {
            if (swapTargetIdx !== null) {
              applySwapAt(swapTargetIdx, picked, mult);
            }
          }}
        />

        <FoodPickerModal
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          foods={allFoods}
          mode="self"
          onFoodCreated={onFoodCreated}
          onFoodsSelected={(picked) =>
            setItems((prev) => [
              ...prev,
              ...picked.map((f) => ({
                foodId: String(f._id || f.id),
                name: f.name,
                imageUrl: f.imageUrl,
                portionMultiplier: 1,
                cachedCalories: Math.round(f.calories),
                cachedProtein: Number(f.protein.toFixed(1)),
                cachedCarbs: Number(f.carbs.toFixed(1)),
                cachedFat: Number(f.fat.toFixed(1)),
                baseCalories: f.calories,
                baseProtein: f.protein,
                baseCarbs: f.carbs,
                baseFat: f.fat,
                fiberG: Number((f as any).micronutrients?.fiberG) || 0,
              })),
            ])
          }
        />
      </DialogContent>
    </Dialog>
  );
}
