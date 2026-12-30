'use client';

import React, { useEffect, useState } from 'react';
import { Copy, MoreHorizontal, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { FoodPickerModal, PickerFood } from '@/components/plans/FoodPickerModal';
import { WEEKDAY_OPTIONS, getMealImageUrl } from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { cn } from '@/lib/utils';

type MealType = 'breakfast' | 'lunch' | 'snacks' | 'dinner';

interface MealFoodItemDraft {
  foodId: string;
  name: string;
  servingSize?: string;
  imageUrl?: string;
  portion: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
  preference?: string;
}

interface MealDraft {
  mealType: MealType;
  mealName: string;
  time: string;
  substitutionsText: string;
  items: MealFoodItemDraft[];
}

interface DayDraft {
  dayOfWeek: number;
  dayName: string;
  meals: MealDraft[];
}

const DEFAULT_MEALS: { mealType: MealType; mealName: string; time: string }[] = [
  { mealType: 'breakfast', mealName: 'Breakfast', time: '08:30 AM' },
  { mealType: 'lunch', mealName: 'Lunch', time: '01:30 PM' },
  { mealType: 'snacks', mealName: 'Evening Snack', time: '05:00 PM' },
  { mealType: 'dinner', mealName: 'Dinner', time: '08:30 PM' },
];

function cloneMeals(meals: MealDraft[]): MealDraft[] {
  return meals.map((m) => ({
    ...m,
    items: m.items.map((it) => ({ ...it })),
  }));
}

function createInitialMeals(): MealDraft[] {
  return [
    { mealType: 'breakfast', mealName: 'Breakfast', time: '08:30 AM', substitutionsText: '', items: [] },
    { mealType: 'lunch', mealName: 'Lunch', time: '01:30 PM', substitutionsText: '', items: [] },
  ];
}

function serializeMeals(meals: MealDraft[]) {
  return meals
    .filter((m) => m.items.length > 0)
    .map((m) => {
      const subs = m.substitutionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        mealType: m.mealType,
        mealName: m.mealName.trim() || m.mealType,
        ...(m.time.trim() ? { time: m.time.trim() } : {}),
        ...(subs.length > 0 ? { substitutions: subs } : {}),
        items: m.items.map((f) => ({
          foodId: f.foodId,
          portionMultiplier: f.portion,
          cachedCalories: Math.round(f.kcal * f.portion),
          cachedProtein: Number((f.p * f.portion).toFixed(1)),
          cachedCarbs: Number((f.c * f.portion).toFixed(1)),
          cachedFat: Number((f.f * f.portion).toFixed(1)),
        })),
      };
    });
}

function mapServerMeals(rawMeals: any[], fMap: Map<string, PickerFood>): MealDraft[] {
  return (rawMeals || []).map((m: any) => ({
    mealType: (m.mealType || 'lunch') as MealType,
    mealName: m.mealName || m.mealType || 'Meal',
    time: m.time || '',
    substitutionsText: Array.isArray(m.substitutions) ? m.substitutions.join(', ') : '',
    items: (m.items || []).map((it: any) => {
      const food = fMap.get(String(it.foodId)) || it.food;
      const mult = Number(it.portionMultiplier) || 1;
      return {
        foodId: String(it.foodId),
        name: food?.name || 'Food item',
        servingSize: food?.servingSize,
        imageUrl: food?.imageUrl,
        portion: mult,
        kcal: food ? food.calories : (Number(it.cachedCalories) || 0) / mult,
        p: food ? food.protein : (Number(it.cachedProtein) || 0) / mult,
        c: food ? food.carbs : (Number(it.cachedCarbs) || 0) / mult,
        f: food ? food.fat : (Number(it.cachedFat) || 0) / mult,
        preference: food?.preference,
      };
    }),
  }));
}

interface DietPlanEditorProps {
  planId?: string;
  initialPlan?: any;
  onPlanNameLoaded?: (name: string) => void;
  mode?: 'trainer' | 'self';
}

export function DietPlanEditor({
  planId,
  initialPlan,
  onPlanNameLoaded,
  mode = 'trainer',
}: DietPlanEditorProps) {
  const api = useApiClient();
  const [foodOptions, setFoodOptions] = useState<PickerFood[]>([]);
  const [dietName, setDietName] = useState('');
  const [targetCalories, setTargetCalories] = useState('');
  const [targetProteinG, setTargetProteinG] = useState('');
  const [waterGoalMl, setWaterGoalMl] = useState('3000');

  const [scheduleMode, setScheduleMode] = useState<'daily' | 'weekly'>('daily');
  const [days, setDays] = useState<DayDraft[]>(
    WEEKDAY_OPTIONS.map((w) => ({
      dayOfWeek: w.dow,
      dayName: w.label,
      meals: createInitialMeals(),
    }))
  );
  const [activeDayIdx, setActiveDayIdx] = useState(0);

  const [saving, setSaving] = useState(false);
  const [pickerMealIdx, setPickerMealIdx] = useState<number | null>(null);
  const [activeMealIdx, setActiveMealIdx] = useState<number>(0);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [expandedSubMealIdx, setExpandedSubMealIdx] = useState<number | null>(null);
  const [libQuery, setLibQuery] = useState('');
  const [libPref, setLibPref] = useState<string>('all');

  useEffect(() => {
    let active = true;
    api
      .getFoods({ limit: 100 })
      .then((res) => {
        if (!active) return;
        const list = (res.data as unknown as PickerFood[]) || [];
        setFoodOptions(list);

        if (initialPlan) {
          setDietName(initialPlan.name || '');
          onPlanNameLoaded?.(initialPlan.name || '');
          setWaterGoalMl(String(initialPlan.waterGoalMl || 2500));
          setTargetCalories(initialPlan.targetCalories ? String(initialPlan.targetCalories) : '');
          setTargetProteinG(initialPlan.targetProteinG ? String(initialPlan.targetProteinG) : '');

          const fMap = new Map(list.map((f) => [String(f._id || f.id), f]));
          if (Array.isArray(initialPlan.days) && initialPlan.days.length > 0) {
            setScheduleMode('weekly');
            const byDow = new Map<number, any>(
              initialPlan.days.map((d: any) => [Number(d.dayOfWeek), d])
            );
            const fallbackMeals = mapServerMeals(initialPlan.meals || [], fMap);
            setDays(
              WEEKDAY_OPTIONS.map((w) => {
                const found = byDow.get(w.dow);
                const mapped = found ? mapServerMeals(found.meals || [], fMap) : cloneMeals(fallbackMeals);
                return {
                  dayOfWeek: w.dow,
                  dayName: found?.dayName || w.label,
                  meals: mapped.length > 0 ? mapped : createInitialMeals(),
                };
              })
            );
          } else {
            const mappedMeals = mapServerMeals(initialPlan.meals || [], fMap);
            const seedMeals = mappedMeals.length > 0 ? mappedMeals : createInitialMeals();
            setScheduleMode('daily');
            setDays(
              WEEKDAY_OPTIONS.map((w) => ({
                dayOfWeek: w.dow,
                dayName: w.label,
                meals: cloneMeals(seedMeals),
              }))
            );
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [api, initialPlan, onPlanNameLoaded]);

  const effectiveDayIdx = scheduleMode === 'daily' ? 0 : activeDayIdx;
  const currentMeals = days[effectiveDayIdx]?.meals || [];

  const updateCurrentMeals = (updater: (prev: MealDraft[]) => MealDraft[]) => {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === effectiveDayIdx ? { ...d, meals: updater(d.meals) } : d
      )
    );
  };

  const handleToggleScheduleMode = (nextMode: 'daily' | 'weekly') => {
    if (nextMode === 'weekly' && scheduleMode === 'daily') {
      const baseMeals = days[0]?.meals || createInitialMeals();
      setDays(
        WEEKDAY_OPTIONS.map((w, idx) => ({
          dayOfWeek: w.dow,
          dayName: w.label,
          meals: idx === 0 ? baseMeals : cloneMeals(baseMeals),
        }))
      );
      setActiveDayIdx(0);
      toast.info('Copied your meals into Mon–Sun. Now customize any weekday!');
    }
    setScheduleMode(nextMode);
  };

  const handleCopyDayToAll = () => {
    const sourceMeals = days[effectiveDayIdx]?.meals || [];
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === effectiveDayIdx ? d : { ...d, meals: cloneMeals(sourceMeals) }
      )
    );
    toast.success(`Copied ${days[effectiveDayIdx]?.dayName}'s meals to all 7 days`);
  };

  const addMealSlot = () => {
    const nextDefault = DEFAULT_MEALS[currentMeals.length % DEFAULT_MEALS.length];
    updateCurrentMeals((prev) => [
      ...prev,
      {
        mealType: nextDefault.mealType,
        mealName: nextDefault.mealName,
        time: nextDefault.time,
        substitutionsText: '',
        items: [],
      },
    ]);
  };

  const handleFoodsSelected = (selected: PickerFood[]) => {
    if (pickerMealIdx === null) return;
    updateCurrentMeals((prev) =>
      prev.map((m, idx) =>
        idx === pickerMealIdx
          ? {
              ...m,
              items: [
                ...m.items,
                ...selected.map((food) => ({
                  foodId: String(food._id || food.id || ''),
                  name: food.name,
                  servingSize: food.servingSize,
                  imageUrl: food.imageUrl,
                  portion: 1,
                  kcal: food.calories,
                  p: food.protein,
                  c: food.carbs,
                  f: food.fat,
                  preference: food.preference,
                })),
              ],
            }
          : m
      )
    );
  };

  const handleSaveDiet = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseSerialized = serializeMeals(days[0]?.meals || []);

    let payload: Record<string, unknown>;
    if (scheduleMode === 'weekly') {
      const serializedDays = days
        .map((d) => ({
          dayOfWeek: d.dayOfWeek,
          dayName: d.dayName,
          meals: serializeMeals(d.meals),
        }))
        .filter((d) => d.meals.length > 0);
      if (serializedDays.length === 0) {
        toast.error('Add at least one food item to at least one day before saving');
        return;
      }
      payload = {
        name: dietName.trim(),
        ...(targetCalories ? { targetCalories: Number(targetCalories) } : {}),
        ...(targetProteinG ? { targetProteinG: Number(targetProteinG) } : {}),
        waterGoalMl: Math.max(500, Number(waterGoalMl) || 2500),
        meals: serializedDays[0].meals,
        days: serializedDays,
      };
    } else {
      if (baseSerialized.length === 0) {
        toast.error('Add at least one food item to a meal before saving');
        return;
      }
      payload = {
        name: dietName.trim(),
        ...(targetCalories ? { targetCalories: Number(targetCalories) } : {}),
        ...(targetProteinG ? { targetProteinG: Number(targetProteinG) } : {}),
        waterGoalMl: Math.max(500, Number(waterGoalMl) || 2500),
        meals: baseSerialized,
        days: [],
      };
    }

    setSaving(true);
    try {
      if (planId) {
        if (mode === 'self') {
          await api.updateMyDietPlan(planId, payload);
        } else {
          await api.updateDietPlan(planId, payload);
        }
        toast.success('Diet plan updated');
      } else {
        if (mode === 'self') {
          await api.createMyDietPlan({ ...payload, isTemplate: false });
          toast.success(`Personal diet plan "${dietName.trim()}" saved & activated`);
        } else {
          await api.createDietPlan({ ...payload, isTemplate: true });
          toast.success(`Diet template "${dietName.trim()}" saved`);
        }
        setDietName('');
        setTargetCalories('');
        setTargetProteinG('');
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not save diet plan');
    } finally {
      setSaving(false);
    }
  };

  const allItems = currentMeals.flatMap((m) => m.items);
  const dietTotals = allItems.reduce(
    (acc, f) => ({
      kcal: acc.kcal + Math.round(f.kcal * f.portion),
      p: acc.p + f.p * f.portion,
      c: acc.c + f.c * f.portion,
      f: acc.f + f.f * f.portion,
    }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );

  const anyDayHasItems = days.some((d) => d.meals.some((m) => m.items.length > 0));
  const safeActiveMealIdx = Math.min(activeMealIdx, Math.max(0, currentMeals.length - 1));

  const addSingleFoodToMeal = (food: PickerFood, targetMealIdx: number) => {
    if (!currentMeals[targetMealIdx]) return;
    updateCurrentMeals((prev) =>
      prev.map((m, idx) =>
        idx === targetMealIdx
          ? {
              ...m,
              items: [
                ...m.items,
                {
                  foodId: String(food._id || food.id || ''),
                  name: food.name,
                  servingSize: food.servingSize,
                  imageUrl: food.imageUrl,
                  portion: 1,
                  kcal: food.calories,
                  p: food.protein,
                  c: food.carbs,
                  f: food.fat,
                  preference: food.preference,
                },
              ],
            }
          : m
      )
    );
    toast.success(`Added ${food.name} to ${currentMeals[targetMealIdx].mealName || currentMeals[targetMealIdx].mealType}`);
  };

  const filteredLibraryFoods = foodOptions.filter((food) => {
    const pref = String(food.preference || '').toLowerCase();
    const matchesPref = libPref === 'all' || pref === libPref;
    const q = libQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      food.name.toLowerCase().includes(q) ||
      String(food.servingSize || '').toLowerCase().includes(q);
    return matchesPref && matchesQuery;
  });

  const targetSummaryText = [
    targetCalories ? `${targetCalories} kcal target` : `${dietTotals.kcal} kcal today`,
    targetProteinG ? `${targetProteinG}g protein target` : `${Math.round(dietTotals.p)}g P`,
    `${waterGoalMl || 2500} ml water`,
  ].join(', ');

  return (
    <form onSubmit={handleSaveDiet} className="space-y-4">
      {/* Top Bar matching WorkoutPlanEditor */}
      <div className="flex flex-col gap-3 rounded-lg border bg-card px-5 py-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Input
            id="diet-name"
            placeholder="Name this diet plan"
            value={dietName}
            onChange={(e) => setDietName(e.target.value)}
            required
            className="h-11 max-w-md rounded-md border-border bg-background px-3.5 text-base font-medium placeholder:text-muted-foreground/70"
          />
          <p className="text-xs text-muted-foreground tabular-nums">
            {targetSummaryText}
            {' · '}
            {dietTotals.p.toFixed(0)}P / {dietTotals.c.toFixed(0)}C / {dietTotals.f.toFixed(0)}F
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 bg-background px-3.5 text-xs font-medium"
              onClick={() => setTargetsOpen(true)}
            >
              Edit targets
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving || !dietName.trim() || !anyDayHasItems}
              className="h-9 px-4 text-xs font-semibold"
            >
              {saving
                ? 'Saving...'
                : planId
                  ? 'Save changes'
                  : scheduleMode === 'weekly'
                    ? 'Save weekly plan'
                    : 'Save template'}
            </Button>
          </div>
          {(!dietName.trim() || !anyDayHasItems) && (
            <span className="text-[11px] text-muted-foreground">
              {!dietName.trim()
                ? 'Add a plan name to save'
                : 'Add at least one food item to save'}
            </span>
          )}
        </div>
      </div>

      {/* Two-Column Workbench */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
        {/* LEFT: Schedule Strip + Meal Cards */}
        <div className="min-w-0 space-y-4">
          {/* Schedule Mode & Day Strip Card */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                {scheduleMode === 'weekly'
                  ? `Weekly plan (Mon–Sun)`
                  : 'Single day (repeats daily)'}
                <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                  · {dietTotals.kcal} kcal
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-md border bg-muted/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleToggleScheduleMode('daily')}
                    className={cn(
                      'rounded px-2.5 py-1 text-[11px] font-medium transition-colors',
                      scheduleMode === 'daily'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleScheduleMode('weekly')}
                    className={cn(
                      'rounded px-2.5 py-1 text-[11px] font-medium transition-colors',
                      scheduleMode === 'weekly'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Weekly
                  </button>
                </div>

                {scheduleMode === 'weekly' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    title="Copy the meals on the currently selected day to all 7 days"
                    onClick={handleCopyDayToAll}
                  >
                    <Copy className="h-3 w-3" />
                    Copy {WEEKDAY_OPTIONS[effectiveDayIdx].short} to all
                  </Button>
                )}
              </div>
            </div>

            {scheduleMode === 'weekly' && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
                {days.map((d, idx) => {
                  const isActive = activeDayIdx === idx;
                  const count = d.meals.reduce((s, m) => s + m.items.length, 0);
                  return (
                    <button
                      key={d.dayOfWeek}
                      type="button"
                      onClick={() => {
                        setActiveDayIdx(idx);
                        setActiveMealIdx(0);
                      }}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition-colors',
                        isActive
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-background text-foreground hover:bg-muted/60'
                      )}
                    >
                      <span className="text-xs font-semibold leading-tight">
                        {WEEKDAY_OPTIONS[idx].short}
                      </span>
                      <span
                        className={cn(
                          'mt-0.5 text-[10px] leading-tight tabular-nums',
                          isActive ? 'text-primary-foreground/85' : 'text-muted-foreground'
                        )}
                      >
                        {count} item{count === 1 ? '' : 's'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Meal Cards */}
          {currentMeals.map((meal, mealIdx) => {
            const isTargetMeal = safeActiveMealIdx === mealIdx;
            const showSubs = expandedSubMealIdx === mealIdx || Boolean(meal.substitutionsText.trim());
            const mealTotals = meal.items.reduce(
              (acc, item) => ({
                kcal: acc.kcal + Math.round(item.kcal * item.portion),
                p: acc.p + item.p * item.portion,
                c: acc.c + item.c * item.portion,
                f: acc.f + item.f * item.portion,
              }),
              { kcal: 0, p: 0, c: 0, f: 0 }
            );

            return (
              <Card
                key={mealIdx}
                onClick={() => setActiveMealIdx(mealIdx)}
                className={cn(
                  'cursor-pointer overflow-hidden transition-colors',
                  isTargetMeal ? 'border-primary/60 ring-1 ring-primary/15' : 'border-border'
                )}
              >
                {/* Meal Header */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b px-5 py-3.5">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <Select
                      value={meal.mealType}
                      onValueChange={(val) =>
                        updateCurrentMeals((prev) =>
                          prev.map((m, idx) =>
                            idx === mealIdx ? { ...m, mealType: val as MealType } : m
                          )
                        )
                      }
                    >
                      <SelectTrigger className="h-9 min-w-[7rem] flex-1 text-xs font-medium sm:h-8 sm:w-28 sm:flex-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="breakfast">Breakfast</SelectItem>
                        <SelectItem value="lunch">Lunch</SelectItem>
                        <SelectItem value="snacks">Snacks</SelectItem>
                        <SelectItem value="dinner">Dinner</SelectItem>
                      </SelectContent>
                    </Select>

                    <Input
                      value={meal.mealName}
                      onChange={(e) =>
                        updateCurrentMeals((prev) =>
                          prev.map((m, idx) =>
                            idx === mealIdx ? { ...m, mealName: e.target.value } : m
                          )
                        )
                      }
                      placeholder="Meal label"
                      className="h-9 min-w-[9rem] flex-1 text-base font-semibold sm:h-8 sm:w-44 sm:flex-none sm:text-sm"
                    />

                    <Input
                      value={meal.time}
                      onChange={(e) =>
                        updateCurrentMeals((prev) =>
                          prev.map((m, idx) =>
                            idx === mealIdx ? { ...m, time: e.target.value } : m
                          )
                        )
                      }
                      placeholder="01:30 PM"
                      className="h-9 w-28 text-base tabular-nums text-muted-foreground sm:h-8 sm:w-24 sm:text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="tabular-nums text-[11px]">
                      {mealTotals.kcal} kcal · {mealTotals.p.toFixed(0)}g P
                    </Badge>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 sm:h-8 sm:w-8"
                      title="Toggle approved substitutions"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedSubMealIdx(expandedSubMealIdx === mealIdx ? null : mealIdx);
                      }}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    {currentMeals.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-muted-foreground hover:text-destructive sm:h-8 sm:w-8"
                        title="Remove meal slot"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateCurrentMeals((prev) => prev.filter((_, idx) => idx !== mealIdx));
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Hairline-Divided Food Rows */}
                <div className="px-5 py-2">
                  {meal.items.length === 0 ? (
                    <div className="my-3 rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                      No foods in this meal yet. Click <strong>+</strong> in the food library on the right.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/80">
                      {meal.items.map((item, itemIdx) => (
                        <div
                          key={itemIdx}
                          className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getMealImageUrl(item.name, meal.mealType, item.imageUrl)}
                              alt={item.name}
                              className="h-10 w-10 shrink-0 rounded-md bg-muted object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-semibold text-foreground">
                                  {item.name}
                                </span>
                                {item.preference && (
                                  <Badge variant="outline" className="text-[10px] capitalize">
                                    {String(item.preference).replace('_', '-')}
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {item.servingSize ? `1 portion = ${item.servingSize}` : '1 serving'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-end gap-2.5">
                            <div className="space-y-1">
                              <label className="block text-[10px] font-medium text-muted-foreground">
                                Portion
                              </label>
                              <Input
                                type="number"
                                step="0.5"
                                min="0.5"
                                className="h-9 w-16 rounded-md px-2 text-sm tabular-nums"
                                value={item.portion}
                                onChange={(e) => {
                                  const nextPortion = Math.max(0.5, Number(e.target.value) || 1);
                                  updateCurrentMeals((prev) =>
                                    prev.map((m, mIdx) =>
                                      mIdx === mealIdx
                                        ? {
                                            ...m,
                                            items: m.items.map((it, iIdx) =>
                                              iIdx === itemIdx ? { ...it, portion: nextPortion } : it
                                            ),
                                          }
                                        : m
                                    )
                                  );
                                }}
                              />
                            </div>

                            <div className="min-w-[92px] pb-1.5 text-right text-xs tabular-nums">
                              <div className="font-semibold text-foreground">
                                {Math.round(item.kcal * item.portion)} kcal
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {(item.p * item.portion).toFixed(0)}P · {(item.c * item.portion).toFixed(0)}C ·{' '}
                                {(item.f * item.portion).toFixed(0)}F
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 shrink-0 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                              title="Remove food item"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateCurrentMeals((prev) =>
                                  prev.map((m, mIdx) =>
                                    mIdx === mealIdx
                                      ? {
                                          ...m,
                                          items: m.items.filter((_, iIdx) => iIdx !== itemIdx),
                                        }
                                      : m
                                  )
                                );
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {showSubs && (
                    <div className="mb-3 mt-1 space-y-1 rounded-md border bg-muted/25 p-3">
                      <Label className="text-[11px] text-muted-foreground">
                        Approved substitutions (comma-separated, optional)
                      </Label>
                      <Input
                        placeholder="e.g., 100g Tofu, 2 Boiled Eggs, 1 Scoop Whey"
                        value={meal.substitutionsText}
                        onChange={(e) =>
                          updateCurrentMeals((prev) =>
                            prev.map((m, idx) =>
                              idx === mealIdx ? { ...m, substitutionsText: e.target.value } : m
                            )
                          )
                        }
                        className="h-8 bg-background text-xs"
                      />
                    </div>
                  )}

                  <div className="pb-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 w-full bg-background text-xs font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMealIdx(mealIdx);
                        setPickerMealIdx(mealIdx);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add food
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          <Button
            type="button"
            variant="outline"
            className="h-10 w-full border-dashed bg-card text-xs font-semibold"
            onClick={() => {
              addMealSlot();
              setActiveMealIdx(currentMeals.length);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add meal slot
          </Button>

          <p className="px-1 text-xs text-muted-foreground tabular-nums">
            {currentMeals.length} meal{currentMeals.length === 1 ? '' : 's'}, {allItems.length} food
            {allItems.length === 1 ? '' : 's'}, {dietTotals.kcal} kcal today
          </p>
        </div>

        {/* RIGHT: Sticky IFCT Food Library Sidebar */}
        <Card className="lg:sticky lg:top-4">
          <CardHeader className="space-y-3 pb-3">
            <div>
              <CardTitle className="text-sm font-semibold">IFCT food library</CardTitle>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Adding to:{' '}
                <strong className="text-foreground">
                  {currentMeals[safeActiveMealIdx]?.mealName ||
                    currentMeals[safeActiveMealIdx]?.mealType ||
                    'Meal'}
                </strong>
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={libQuery}
                onChange={(e) => setLibQuery(e.target.value)}
                placeholder="Search foods"
                className="h-9 bg-background pl-8 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'veg', label: 'Veg' },
                { key: 'non_veg', label: 'Non-veg' },
                { key: 'eggetarian', label: 'Egg' },
                { key: 'vegan', label: 'Vegan' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setLibPref(f.key)}
                  className={cn(
                    'min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]',
                    libPref === f.key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="divide-y divide-border/70 px-4 pb-3 pt-0 lg:max-h-[540px] lg:overflow-y-auto">
            {filteredLibraryFoods.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No matching foods.
              </p>
            ) : (
              filteredLibraryFoods.slice(0, 40).map((food) => {
                const id = String(food._id || food.id || food.name);
                return (
                  <div key={id} className="flex items-center justify-between gap-2.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getMealImageUrl(food.name, currentMeals[safeActiveMealIdx]?.mealType || 'lunch', food.imageUrl)}
                        alt={food.name}
                        className="h-8 w-8 shrink-0 rounded bg-muted object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-foreground">
                          {food.name}
                        </div>
                        <div className="truncate text-[11px] tabular-nums text-muted-foreground">
                          {food.calories} kcal · {food.protein}g P
                          {food.servingSize ? ` · ${food.servingSize}` : ''}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10 shrink-0 bg-background hover:border-primary hover:bg-primary hover:text-primary-foreground sm:h-7 sm:w-7"
                      title={`Add ${food.name}`}
                      aria-label={`Add ${food.name}`}
                      onClick={() => addSingleFoodToMeal(food, safeActiveMealIdx)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Targets Modal */}
      <Dialog open={targetsOpen} onOpenChange={setTargetsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Daily targets</DialogTitle>
            <DialogDescription>
              Set optional calorie, protein, and hydration goals for this diet plan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="modal-diet-kcal" className="text-xs">Daily calorie goal (kcal)</Label>
              <Input
                id="modal-diet-kcal"
                type="number"
                min="0"
                step="50"
                placeholder={String(dietTotals.kcal || 1800)}
                className="tabular-nums"
                value={targetCalories}
                onChange={(e) => setTargetCalories(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modal-diet-protein" className="text-xs">Daily protein goal (g)</Label>
              <Input
                id="modal-diet-protein"
                type="number"
                min="0"
                step="5"
                placeholder={String(Math.round(dietTotals.p) || 120)}
                className="tabular-nums"
                value={targetProteinG}
                onChange={(e) => setTargetProteinG(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modal-diet-water" className="text-xs">Daily water goal (ml)</Label>
              <Input
                id="modal-diet-water"
                type="number"
                min="500"
                step="250"
                className="tabular-nums"
                value={waterGoalMl}
                onChange={(e) => setWaterGoalMl(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="button" size="sm" onClick={() => setTargetsOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <FoodPickerModal
        open={pickerMealIdx !== null}
        onOpenChange={(open) => {
          if (!open) setPickerMealIdx(null);
        }}
        foods={foodOptions}
        mode={mode}
        onFoodsSelected={handleFoodsSelected}
        onFoodCreated={(created) => setFoodOptions((prev) => [created, ...prev])}
      />
    </form>
  );
}
