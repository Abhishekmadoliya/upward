'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  LayoutGrid,
  List,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  ScanBarcode,
  Search,
  Shuffle,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MealStatus } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { BarcodeScannerModal } from '@/components/plans/BarcodeScannerModal';
import { FoodPickerModal, PickerFood } from '@/components/plans/FoodPickerModal';
import { EditMealModal, EditableMealItem } from '@/components/plans/EditMealModal';
import { SwapMealItemModal } from '@/components/plans/SwapMealItemModal';
import { MealNutritionRing } from '@/components/plans/MealNutritionRing';
import {
  WEEKDAY_OPTIONS,
  getIsoWeekdayFromDateStr,
  getMealImageUrl,
} from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const MICRO_TARGETS: { key: string; label: string; unit: string; target: number }[] = [
  { key: 'fiberG', label: 'Fiber', unit: 'g', target: 30 },
  { key: 'sugarG', label: 'Sugar', unit: 'g', target: 50 },
  { key: 'sodiumMg', label: 'Sodium', unit: 'mg', target: 2300 },
  { key: 'calciumMg', label: 'Calcium', unit: 'mg', target: 1000 },
  { key: 'ironMg', label: 'Iron', unit: 'mg', target: 18 },
  { key: 'potassiumMg', label: 'Potassium', unit: 'mg', target: 3500 },
  { key: 'vitaminCMg', label: 'Vitamin C', unit: 'mg', target: 90 },
  { key: 'vitaminDMcg', label: 'Vitamin D', unit: 'mcg', target: 15 },
];

function addDaysISO(dateStr: string, offset: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function serializeRawMeal(m: any) {
  return {
    mealType: m.mealType,
    mealName: m.mealName,
    ...(m.time ? { time: m.time } : {}),
    ...(Array.isArray(m.substitutions) && m.substitutions.length > 0
      ? { substitutions: m.substitutions }
      : {}),
    items: (m.items || []).map((it: any) => ({
      foodId: String(it.foodId),
      portionMultiplier: Number(it.portionMultiplier) || 1,
      cachedCalories: Number(it.cachedCalories) || 0,
      cachedProtein: Number(it.cachedProtein) || 0,
      cachedCarbs: Number(it.cachedCarbs) || 0,
      cachedFat: Number(it.cachedFat) || 0,
    })),
  };
}

export default function ClientDietPage() {
  const api = useApiClient();
  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const nextDateISO = useMemo(() => addDaysISO(selectedDate, 1), [selectedDate]);
  const selectedWeekday = useMemo(() => getIsoWeekdayFromDateStr(selectedDate), [selectedDate]);
  const nextWeekday = useMemo(() => getIsoWeekdayFromDateStr(nextDateISO), [nextDateISO]);

  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'trainer' | 'self' | undefined>(undefined);
  const [dietData, setDietData] = useState<any>(null);
  const [goals, setGoals] = useState<any>(null);
  const [foods, setFoods] = useState<PickerFood[]>([]);
  const [waterMl, setWaterMl] = useState(0);

  const [unitMode, setUnitMode] = useState<'g' | '%' | 'cals'>('g');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Modals
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [foodPickerOpen, setFoodPickerOpen] = useState(false);
  const [logMealSlot, setLogMealSlot] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>('snacks');
  const [logPortion, setLogPortion] = useState('1');
  const [editingMealIdx, setEditingMealIdx] = useState<number | null>(null);
  const [swappingMealIdx, setSwappingMealIdx] = useState<number | null>(null);
  const [changedDialogMeal, setChangedDialogMeal] = useState<string | null>(null);
  const [changedNote, setChangedNote] = useState('');

  const loadDiet = useCallback(async () => {
    setLoading(true);
    try {
      const [res, foodRes, goalRes] = await Promise.allSettled([
        api.getTodayDiet(selectedDate, source),
        api.getFoods({ limit: 100 }),
        api.getMyGoals(),
      ]);
      if (res.status === 'fulfilled') {
        setDietData(res.value.data);
        setWaterMl(res.value.data?.totalWaterMl || 0);
      }
      if (foodRes.status === 'fulfilled') {
        setFoods((foodRes.value.data as unknown as PickerFood[]) || []);
      }
      if (goalRes.status === 'fulfilled') {
        setGoals(goalRes.value.data);
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not load meal plan');
    } finally {
      setLoading(false);
    }
  }, [api, selectedDate, source]);

  useEffect(() => {
    loadDiet();
  }, [loadDiet]);

  const plan = dietData?.plan;
  const planDays: any[] = Array.isArray(plan?.days) ? plan.days : [];
  const planHasDays = planDays.length > 0;
  const isPersonalPlan = dietData?.activeSource === 'self';
  const hasCoachPlan = Boolean(dietData?.coachPlan);
  const hasPersonalPlan = Boolean(dietData?.personalPlan);

  const selectedDayMeals: any[] = plan?.meals || [];
  const nextDayMeals: any[] = useMemo(() => {
    if (!plan) return [];
    if (planHasDays) {
      const match = planDays.find((d) => Number(d.dayOfWeek) === nextWeekday);
      return match?.meals || selectedDayMeals;
    }
    return selectedDayMeals;
  }, [plan, planHasDays, planDays, nextWeekday, selectedDayMeals]);

  const todayLogs: any[] = dietData?.todayLogs || [];
  const logsByMeal = new Map<string, any>(todayLogs.map((l) => [l.mealType, l]));

  const calcTotals = (mealList: any[]) =>
    mealList.reduce(
      (acc, m) => {
        for (const it of m.items || []) {
          acc.kcal += Number(it.cachedCalories) || 0;
          acc.p += Number(it.cachedProtein) || 0;
          acc.c += Number(it.cachedCarbs) || 0;
          acc.f += Number(it.cachedFat) || 0;
          acc.fiber += (Number(it.food?.micronutrients?.fiberG) || 0) * (Number(it.portionMultiplier) || 1);
        }
        return acc;
      },
      { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 }
    );

  const planTotals = calcTotals(selectedDayMeals);
  const nextTotals = calcTotals(nextDayMeals);

  const dailyTotals = dietData?.dailyTotals || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    micronutrients: {},
  };

  const targetKcal = Math.round(plan?.targetCalories || goals?.dailyCalories || planTotals.kcal || 1750);
  const targetProtein = Math.round(plan?.targetProteinG || goals?.dailyProteinG || planTotals.p || 120);
  const waterGoal = goals?.dailyWaterMl || plan?.waterGoalMl || 2500;

  const avgKcal = Math.round(planTotals.kcal || dailyTotals.calories || 0);
  const avgP = Math.round(planTotals.p || dailyTotals.protein || 0);
  const avgF = Math.round(planTotals.f || dailyTotals.fat || 0);
  const avgC = Math.round(planTotals.c || dailyTotals.carbs || 0);
  const avgFiber = Math.round(planTotals.fiber || dailyTotals.micronutrients?.fiberG || 0);
  const totalMacroCals = Math.max(1, avgP * 4 + avgF * 9 + avgC * 4);
  const onGoal = avgKcal > 0 && Math.abs(avgKcal - targetKcal) <= Math.max(150, targetKcal * 0.15);

  const formatMacro = (grams: number, kcalPerG: number) => {
    if (unitMode === 'cals') return `${Math.round(grams * kcalPerG)} cal`;
    if (unitMode === '%') return `${Math.round(((grams * kcalPerG) / totalMacroCals) * 100)}%`;
    return `${Math.round(grams)}g`;
  };

  const clearMealStatus = async (mealType: string) => {
    try {
      await api.clearMealStatus(selectedDate, mealType);
      toast.success(`Cleared status for ${mealType}`);
      await loadDiet();
    } catch (err: any) {
      toast.error(err.message || 'Could not clear meal status');
    }
  };

  const setMealStatus = async (
    mealType: string,
    status: MealStatus,
    substituteDescription?: string
  ) => {
    try {
      await api.logMeal({
        date: selectedDate,
        mealType,
        status,
        ...(substituteDescription ? { substituteDescription } : {}),
      });
      toast.success(
        status === MealStatus.EATEN
          ? `Marked ${mealType} eaten`
          : status === MealStatus.CHANGED
            ? `Saved substitution for ${mealType}`
            : `Marked ${mealType} skipped`
      );
      await loadDiet();
    } catch (err: any) {
      toast.error(err.message || 'Could not update meal status');
    }
  };

  const handleConfirmSwapMeal = async (
    pickedFood: PickerFood,
    portionMultiplier: number,
    applyScope: 'day' | 'all'
  ) => {
    if (!plan || !isPersonalPlan || swappingMealIdx === null) return;
    const currentMeal = selectedDayMeals[swappingMealIdx];
    if (!currentMeal) return;

    const swappedMainItem = {
      foodId: String(pickedFood._id || pickedFood.id),
      portionMultiplier,
      cachedCalories: Math.round(pickedFood.calories * portionMultiplier),
      cachedProtein: Number((pickedFood.protein * portionMultiplier).toFixed(1)),
      cachedCarbs: Number((pickedFood.carbs * portionMultiplier).toFixed(1)),
      cachedFat: Number((pickedFood.fat * portionMultiplier).toFixed(1)),
    };

    const updatedMeals = selectedDayMeals.map((m, idx) =>
      idx === swappingMealIdx
        ? {
            ...serializeRawMeal(m),
            items: [
              swappedMainItem,
              ...(m.items || []).slice(1).map((it: any) => ({
                foodId: String(it.foodId),
                portionMultiplier: Number(it.portionMultiplier) || 1,
                cachedCalories: Number(it.cachedCalories) || 0,
                cachedProtein: Number(it.cachedProtein) || 0,
                cachedCarbs: Number(it.cachedCarbs) || 0,
                cachedFat: Number(it.cachedFat) || 0,
              })),
            ],
          }
        : serializeRawMeal(m)
    );

    try {
      if (applyScope === 'all') {
        const payload: Record<string, unknown> = { meals: updatedMeals };
        if (planHasDays) {
          payload.days = planDays.map((d) => {
            const dMeals = (d.meals || []).map(serializeRawMeal);
            const matchIdx = dMeals.findIndex((m: any) => m.mealType === currentMeal.mealType);
            return {
              dayOfWeek: Number(d.dayOfWeek),
              dayName: d.dayName,
              meals:
                matchIdx !== -1
                  ? dMeals.map((m: any, i: number) =>
                      i === matchIdx
                        ? { ...m, items: [swappedMainItem, ...(m.items || []).slice(1)] }
                        : m
                    )
                  : dMeals,
            };
          });
        }
        await api.updateMyDietPlan(plan._id || plan.id, payload);
      } else {
        // Apply to this weekday only (promoting single-day plan to weekly if needed)
        const baseDays = WEEKDAY_OPTIONS.map((w) => {
          const existing = planDays.find((d) => Number(d.dayOfWeek) === w.dow);
          const dayMeals = existing
            ? (existing.meals || []).map(serializeRawMeal)
            : selectedDayMeals.map(serializeRawMeal);
          return {
            dayOfWeek: w.dow,
            dayName: w.label,
            meals: w.dow === selectedWeekday ? updatedMeals : dayMeals,
          };
        });
        await api.updateMyDietPlan(plan._id || plan.id, {
          meals: baseDays[0].meals,
          days: baseDays,
        });
      }
      toast.success(
        `Swapped ${currentMeal.mealName} to "${pickedFood.name}" (${portionMultiplier}×)${
          applyScope === 'all' ? ' for all 7 days' : ''
        }`
      );
      await loadDiet();
    } catch (err: any) {
      toast.error(err.message || 'Could not swap meal');
    }
  };

  // Persist EditMealModal changes to ALL selected weekdays (auto-promoting single-day plans to weekly!)
  const handleSaveEditedMeal = async (
    updatedItems: EditableMealItem[],
    selectedWeekdays: number[]
  ) => {
    if (!plan || editingMealIdx === null || !isPersonalPlan) return;
    const serializedItems = updatedItems.map((it) => ({
      foodId: it.foodId,
      portionMultiplier: it.portionMultiplier,
      cachedCalories: it.cachedCalories,
      cachedProtein: it.cachedProtein,
      cachedCarbs: it.cachedCarbs,
      cachedFat: it.cachedFat,
    }));

    const targetMealMeta = selectedDayMeals[editingMealIdx];
    const updatedTodayMeals = selectedDayMeals.map((m, idx) =>
      idx === editingMealIdx
        ? { ...serializeRawMeal(m), items: serializedItems }
        : serializeRawMeal(m)
    );

    const applyToAll7 = selectedWeekdays.length === 7 && !planHasDays;
    if (applyToAll7) {
      await api.updateMyDietPlan(plan._id || plan.id, { meals: updatedTodayMeals });
    } else {
      const baseDays = WEEKDAY_OPTIONS.map((w) => {
        const existing = planDays.find((d) => Number(d.dayOfWeek) === w.dow);
        const dayMeals = existing
          ? (existing.meals || []).map(serializeRawMeal)
          : selectedDayMeals.map(serializeRawMeal);
        const shouldUpdate = selectedWeekdays.includes(w.dow);
        if (!shouldUpdate) {
          return { dayOfWeek: w.dow, dayName: w.label, meals: dayMeals };
        }
        const matchIdx = dayMeals.findIndex(
          (m: any) => m.mealType === targetMealMeta?.mealType
        );
        const nextMeals =
          matchIdx !== -1
            ? dayMeals.map((m: any, i: number) =>
                i === matchIdx ? { ...m, items: serializedItems } : m
              )
            : updatedTodayMeals;
        return { dayOfWeek: w.dow, dayName: w.label, meals: nextMeals };
      });
      await api.updateMyDietPlan(plan._id || plan.id, {
        meals: baseDays[0].meals,
        days: baseDays,
      });
    }

    toast.success(
      selectedWeekdays.length === 7
        ? 'Meal updated for every day!'
        : `Meal updated for ${selectedWeekdays.length} selected day(s)!`
    );
    await loadDiet();
  };

  const handleFoodsLogged = async (selected: PickerFood[]) => {
    const mult = Math.max(0.25, Number(logPortion) || 1);
    try {
      for (const f of selected) {
        await api.logFoodItem({
          date: selectedDate,
          mealType: logMealSlot,
          foodId: f._id || f.id,
          name: f.name,
          servingSize: f.servingSize,
          portionMultiplier: mult,
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          micronutrients: (f as any).micronutrients || {},
        });
      }
      toast.success(`Logged ${selected.length} item(s) to ${logMealSlot} (×${mult})`);
      await loadDiet();
    } catch (err: any) {
      toast.error(err.message || 'Could not log food');
    }
  };

  const handleWaterDelta = async (deltaMl: number) => {
    try {
      const res = await api.setDailyWater(selectedDate, deltaMl);
      setWaterMl(res.data?.totalWaterMl ?? Math.max(0, waterMl + deltaMl));
      toast.success(deltaMl > 0 ? `+${deltaMl} ml water` : `${deltaMl} ml adjusted`);
    } catch (err: any) {
      toast.error(err.message || 'Could not update water');
    }
  };

  const selectedDateObj = new Date(`${selectedDate}T00:00:00`);
  const nextDateObj = new Date(`${nextDateISO}T00:00:00`);
  const selectedLabel =
    selectedDate === todayISO
      ? `Today · ${selectedDateObj.toLocaleDateString('en-US', { weekday: 'long' })}`
      : selectedDateObj.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        });
  const nextLabel = nextDateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const chartData = [
    {
      day: selectedDateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      Protein: Math.round(avgP * 4),
      Fat: Math.round(avgF * 9),
      Carbs: Math.round(avgC * 4),
      Fiber: Math.round(avgFiber * 2),
    },
    {
      day: nextDateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      Protein: Math.round(nextTotals.p * 4),
      Fat: Math.round(nextTotals.f * 9),
      Carbs: Math.round(nextTotals.c * 4),
      Fiber: Math.round(nextTotals.fiber * 2),
    },
  ];

  const renderDayCard = (
    dayTitle: string,
    dayMeals: any[],
    dayTotals: { kcal: number; p: number; f: number; c: number },
    allowCheckoff: boolean
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
          {dayTitle}
        </h2>
        <span className="text-xs font-medium tabular-nums text-slate-500">
          {Math.round(dayTotals.kcal).toLocaleString()} cal · {Math.round(dayTotals.p)}p ·{' '}
          {Math.round(dayTotals.f)}f · {Math.round(dayTotals.c)}c
        </span>
      </div>

      <div
        className={cn(
          'rounded-[24px] bg-white p-2 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card',
          viewMode === 'grid' && 'grid grid-cols-1 gap-3 p-3 sm:grid-cols-2'
        )}
      >
        {dayMeals.map((meal, idx) => {
          const log = allowCheckoff ? logsByMeal.get(meal.mealType) : undefined;
          const status: MealStatus | undefined = log?.status;
          const isPlannedChecked =
            log?.plannedCompleted === true ||
            (log?.plannedCompleted === undefined &&
              (!Array.isArray(log?.items) || log.items.length === 0) &&
              (status === MealStatus.EATEN || status === MealStatus.CHANGED));
          const isEatenActive = Boolean(isPlannedChecked && status === MealStatus.EATEN);
          const isChangedActive = Boolean(isPlannedChecked && status === MealStatus.CHANGED);
          const isSkippedActive = status === MealStatus.SKIPPED;
          const primaryItem = meal.items?.[0];
          const primaryName = primaryItem?.food?.name || meal.mealName || meal.mealType;
          const primaryImg = primaryItem?.food?.imageUrl;
          const sideNames = (meal.items || [])
            .slice(1)
            .map((it: any) => it.food?.name || 'Side')
            .join(', ');
          const mealKcal = Math.round(
            (meal.items || []).reduce((s: number, it: any) => s + (Number(it.cachedCalories) || 0), 0)
          );

          return (
            <div
              key={`${dayTitle}-${idx}`}
              className={cn(
                'group flex flex-col gap-2.5 rounded-2xl p-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:hover:bg-muted/40',
                viewMode === 'list' &&
                  idx < dayMeals.length - 1 &&
                  'rounded-b-none border-b border-slate-100 dark:border-border',
                viewMode === 'grid' && 'flex-col items-start border border-slate-100 sm:flex-col sm:items-start dark:border-border'
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <button
                  type="button"
                  disabled={!allowCheckoff}
                  title={
                    allowCheckoff
                      ? `Click to edit ${meal.mealName || meal.mealType} items, days & macros`
                      : 'Switch to this day above to edit'
                  }
                  onClick={() => allowCheckoff && setEditingMealIdx(idx)}
                  className="shrink-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4ea854]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getMealImageUrl(primaryName, meal.mealType, primaryImg)}
                    alt={primaryName}
                    className="h-16 w-16 rounded-2xl object-cover shadow-sm"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={!allowCheckoff}
                    title={
                      allowCheckoff
                        ? `Click to edit ${meal.mealName || meal.mealType} items, days & macros`
                        : undefined
                    }
                    onClick={() => allowCheckoff && setEditingMealIdx(idx)}
                    className="block w-full min-w-0 text-left focus:outline-none"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {meal.mealType}
                      {meal.time ? ` · ${meal.time}` : ''}
                    </div>
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-foreground">
                      {primaryName}
                    </div>
                    {sideNames && (
                      <div className="truncate text-xs text-slate-500">+ {sideNames}</div>
                    )}
                    {Array.isArray(meal.substitutions) && meal.substitutions.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400">Swaps:</span>
                        {meal.substitutions.slice(0, 3).map((sub: string, sIdx: number) => (
                          <span
                            key={sIdx}
                            title={`Coach-approved substitute: ${sub}`}
                            className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                          >
                            {sub}
                          </span>
                        ))}
                        {meal.substitutions.length > 3 && (
                          <span className="text-[10px] text-slate-400">
                            +{meal.substitutions.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                    {log?.substituteDescription && (
                      <div className="truncate text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        Substituted: {log.substituteDescription}
                      </div>
                    )}
                  </button>
                  {allowCheckoff && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        title={isEatenActive ? 'Click again to clear Eaten status' : 'Mark planned meal eaten'}
                        onClick={() =>
                          isEatenActive
                            ? clearMealStatus(meal.mealType)
                            : setMealStatus(meal.mealType, MealStatus.EATEN)
                        }
                        className={cn(
                          'inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:min-h-0 sm:gap-0.5 sm:px-2 sm:py-0.5 sm:text-[10px]',
                          isEatenActive
                            ? 'bg-[#4ea854] text-white'
                            : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 dark:bg-muted dark:text-muted-foreground'
                        )}
                      >
                        <Check className="h-3 w-3 sm:h-2.5 sm:w-2.5" /> Eaten
                      </button>
                      <button
                        type="button"
                        title={isChangedActive ? 'Click to edit or clear substitution' : 'Log a substitute or changed meal'}
                        onClick={() => {
                          setChangedDialogMeal(meal.mealType);
                          setChangedNote(log?.substituteDescription || '');
                        }}
                        className={cn(
                          'inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:min-h-0 sm:gap-0.5 sm:px-2 sm:py-0.5 sm:text-[10px]',
                          isChangedActive
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-500 hover:bg-amber-50 dark:bg-muted dark:text-muted-foreground'
                        )}
                      >
                        <RefreshCw className="h-3 w-3 sm:h-2.5 sm:w-2.5" /> Changed
                      </button>
                      <button
                        type="button"
                        title={isSkippedActive ? 'Click again to clear Skipped status' : 'Mark skipped'}
                        onClick={() =>
                          isSkippedActive
                            ? clearMealStatus(meal.mealType)
                            : setMealStatus(meal.mealType, MealStatus.SKIPPED)
                        }
                        className={cn(
                          'inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:min-h-0 sm:gap-0.5 sm:px-2 sm:py-0.5 sm:text-[10px]',
                          isSkippedActive
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-100 text-slate-500 hover:bg-rose-50 dark:bg-muted dark:text-muted-foreground'
                        )}
                      >
                        <X className="h-3 w-3 sm:h-2.5 sm:w-2.5" /> Skip
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0 dark:border-border">
                <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-muted-foreground">
                  {mealKcal} cal
                </span>
                {allowCheckoff && (
                  <button
                    type="button"
                    title={
                      isPersonalPlan
                        ? 'Swap this meal with another option from the food database'
                        : 'Generate your own personal meal plan to swap meals'
                    }
                    onClick={() => {
                      if (!isPersonalPlan) {
                        toast.info('Generate your own personal meal plan first to swap meals.');
                        return;
                      }
                      setSwappingMealIdx(idx);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-[#3e9447] transition-colors hover:bg-emerald-100 sm:h-8 sm:w-8"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-1 shadow-sm dark:border-border dark:bg-card">
              <button
                type="button"
                title="Previous day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 sm:h-7 sm:w-7 dark:hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4ea854]" />
              <input
                type="date"
                title="Jump to any date to view and log meals"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="min-w-0 bg-transparent text-base font-semibold text-slate-700 focus:outline-none sm:text-xs dark:text-foreground"
              />
              <button
                type="button"
                title="Next day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 sm:h-7 sm:w-7 dark:hover:bg-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {selectedDate !== todayISO && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayISO)}
                className="min-h-[36px] rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-[#2e7d32] hover:bg-emerald-100 sm:min-h-0 sm:py-1"
              >
                Back to Today
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
              {planHasDays ? 'Weekly Meal Plan' : 'This week'}
            </h1>
            {(hasCoachPlan || hasPersonalPlan) && (
              <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs dark:border-border dark:bg-card">
                {hasCoachPlan && (
                  <button
                    type="button"
                    title="View your coach-assigned diet plan"
                    onClick={() => setSource('trainer')}
                    className={cn(
                      'rounded-full px-3 py-1 font-semibold transition-colors',
                      dietData?.activeSource === 'trainer'
                        ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                        : 'text-slate-600 dark:text-muted-foreground'
                    )}
                  >
                    Coach
                  </button>
                )}
                {hasPersonalPlan && (
                  <button
                    type="button"
                    title="View and edit your personal meal plan"
                    onClick={() => setSource('self')}
                    className={cn(
                      'rounded-full px-3 py-1 font-semibold transition-colors',
                      dietData?.activeSource === 'self'
                        ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                        : 'text-slate-600 dark:text-muted-foreground'
                    )}
                  >
                    My Plan
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            title="Scan a barcode to log an off-plan packaged food"
            onClick={() => setBarcodeOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <ScanBarcode className="h-3.5 w-3.5 text-[#4ea854]" />
            Barcode
          </button>
          <button
            type="button"
            title="Log any food item eaten today with meal slot & portion control"
            onClick={() => setFoodPickerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Search className="h-3.5 w-3.5 text-[#4ea854]" />
            Log Food
          </button>
          <Link
            href="/client/plans/new?tab=diet"
            title="Generate or manually build a weekly personal meal plan"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4ea854] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#429248]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Pin &amp; regenerate
          </Link>
          <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 shadow-sm dark:border-border dark:bg-card">
            <button
              type="button"
              title="List view"
              onClick={() => setViewMode('list')}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full sm:h-7 sm:w-7',
                viewMode === 'list'
                  ? 'bg-slate-100 text-slate-900 dark:bg-muted dark:text-foreground'
                  : 'text-slate-400'
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Grid view"
              onClick={() => setViewMode('grid')}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full sm:h-7 sm:w-7',
                viewMode === 'grid'
                  ? 'bg-slate-100 text-slate-900 dark:bg-muted dark:text-foreground'
                  : 'text-slate-400'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sticky Sidebar */}
        <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-foreground">Nutrition</h2>
              <Link
                href="/client/profile"
                title="Update daily calories, protein, water, steps & reminders"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground"
              >
                <Pencil className="h-3 w-3 text-[#4ea854]" />
                Edit goals
              </Link>
            </div>

            <div className="my-5">
              <MealNutritionRing
                calories={dailyTotals.calories > 0 ? dailyTotals.calories : avgKcal || targetKcal}
                subtitle={dailyTotals.calories > 0 ? 'logged kcal' : 'planned kcal'}
                proteinG={dailyTotals.calories > 0 ? dailyTotals.protein : avgP}
                fatG={dailyTotals.calories > 0 ? dailyTotals.fat : avgF}
                carbsG={dailyTotals.calories > 0 ? dailyTotals.carbs : avgC}
                fiberG={dailyTotals.calories > 0 ? dailyTotals.micronutrients?.fiberG || 0 : avgFiber}
                size={156}
                strokeWidth={13}
              />
            </div>

            <div className="mb-4 flex justify-center">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold',
                  onGoal
                    ? 'bg-emerald-50 text-[#2e7d32]'
                    : 'bg-slate-100 text-slate-600 dark:bg-muted dark:text-muted-foreground'
                )}
              >
                {onGoal ? <Check className="h-3 w-3" /> : null}
                {onGoal ? 'On goal' : `Goal: ${targetKcal.toLocaleString()} cal`}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-[#4ea854]" /> Protein
                </span>
                <span className="flex items-center gap-2 tabular-nums">
                  <strong className="text-slate-900 dark:text-foreground">
                    {formatMacro(dailyTotals.calories > 0 ? dailyTotals.protein : avgP, 4)}
                  </strong>
                  <span className="text-[10px] font-medium text-[#4ea854]">≥{targetProtein}g</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Fat
                </span>
                <strong className="tabular-nums text-slate-900 dark:text-foreground">
                  {formatMacro(dailyTotals.calories > 0 ? dailyTotals.fat : avgF, 9)}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-blue-500" /> Net carbs
                </span>
                <strong className="tabular-nums text-slate-900 dark:text-foreground">
                  {formatMacro(dailyTotals.calories > 0 ? dailyTotals.carbs : avgC, 4)}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-slate-400" /> Fiber
                </span>
                <strong className="tabular-nums text-slate-900 dark:text-foreground">
                  {Math.round(dailyTotals.calories > 0 ? dailyTotals.micronutrients?.fiberG || 0 : avgFiber)}g
                </strong>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[10px] font-semibold dark:bg-muted">
                {(['g', '%', 'cals'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnitMode(u)}
                    className={cn(
                      'min-h-[32px] rounded-full px-3 py-1 text-xs transition-colors sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[10px]',
                      unitMode === u
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground'
                        : 'text-slate-500 dark:text-muted-foreground'
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">Daily calories</h3>
            <div className="mt-3 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="Protein" stackId="a" fill="#4ea854" />
                  <Bar dataKey="Fat" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="Carbs" stackId="a" fill="#3b82f6" />
                  <Bar dataKey="Fiber" stackId="a" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-foreground">
                <Droplets className="h-4 w-4 text-sky-500" /> Water Intake
              </span>
              <span className="text-xs font-semibold tabular-nums text-slate-500">
                {waterMl} / {waterGoal} ml
              </span>
            </div>
            <Progress value={Math.min((waterMl / Math.max(1, waterGoal)) * 100, 100)} className="mt-3 h-2" />
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <Button size="sm" variant="outline" className="min-w-0 rounded-full px-1.5 text-[11px] sm:px-3 sm:text-xs" onClick={() => handleWaterDelta(-250)}>
                <Minus className="h-3 w-3 shrink-0" /> 250
              </Button>
              <Button size="sm" className="min-w-0 rounded-full bg-sky-500 px-1.5 text-[11px] hover:bg-sky-600 sm:px-3 sm:text-xs" onClick={() => handleWaterDelta(250)}>
                <Plus className="h-3 w-3 shrink-0" /> 250ml
              </Button>
              <Button size="sm" variant="secondary" className="min-w-0 rounded-full px-1.5 text-[11px] sm:px-3 sm:text-xs" onClick={() => handleWaterDelta(500)}>
                +500ml
              </Button>
            </div>
          </div>
        </div>

        {/* Right Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {loading ? (
            <Skeleton className="h-72 w-full rounded-[24px]" />
          ) : !plan || selectedDayMeals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
                <UtensilsCrossed className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-foreground">
                No meal plan generated yet
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Build a daily or weekly Mon–Sun plan, or just tap Log Food to track what you eat today.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  href="/client/plans/new?tab=diet"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4ea854] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#429248]"
                >
                  <Shuffle className="h-4 w-4" />
                  Generate Meal Plan
                </Link>
                <button
                  type="button"
                  onClick={() => setFoodPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground dark:hover:bg-muted"
                >
                  + Log Food
                </button>
              </div>
            </div>
          ) : (
            <>
              {renderDayCard(selectedLabel, selectedDayMeals, planTotals, true)}
              {renderDayCard(nextLabel, nextDayMeals, nextTotals, false)}
            </>
          )}

          {/* Extra / Off-Plan Logged Foods with Slot & Portion Selector */}
          <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">
                  Food Log Entries ({selectedDate === todayISO ? 'Today' : selectedDate})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pick a meal slot &amp; portion, then add any food you ate — counted accurately without double-counting planned meals.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  title="Choose meal slot for logging"
                  value={logMealSlot}
                  onChange={(e) => setLogMealSlot(e.target.value as any)}
                  className="h-10 rounded-full border border-slate-200 bg-white px-3 text-base font-semibold capitalize sm:h-8 sm:text-xs dark:border-border dark:bg-card"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
                <div className="flex h-10 items-center gap-1 rounded-full border border-slate-200 px-2.5 text-xs sm:h-8 sm:px-2 dark:border-border">
                  <span className="text-slate-400">×</span>
                  <input
                    type="number"
                    min="0.25"
                    step="0.25"
                    title="Portion multiplier (e.g., 0.5, 1, 1.5, 2)"
                    value={logPortion}
                    onChange={(e) => setLogPortion(e.target.value)}
                    className="w-14 bg-transparent text-center text-base font-semibold tabular-nums focus:outline-none sm:w-11 sm:text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setFoodPickerOpen(true)}
                  className="min-h-[38px] rounded-full bg-[#4ea854] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#429248] sm:min-h-0"
                >
                  + Add food
                </button>
              </div>
            </div>

            {todayLogs.filter((l) => l.mealType !== 'water' && (l.items || []).length > 0).length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No extra food items logged on this date yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {todayLogs
                  .filter((l) => l.mealType !== 'water' && (l.items || []).length > 0)
                  .map((log) =>
                    (log.items || []).map((it: any) => (
                      <div
                        key={it._id || it.name}
                        className="flex flex-col gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between dark:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground">{it.name}</span>{' '}
                          <span className="text-slate-400">({log.mealType})</span>
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-2 tabular-nums text-slate-500 sm:justify-end">
                          {it._id && log._id && (
                            <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-1 py-0.5 dark:border-border dark:bg-card">
                              <button
                                type="button"
                                title="Decrease logged portion by 0.5×"
                                disabled={(Number(it.portionMultiplier) || 1) <= 0.5}
                                onClick={async () => {
                                  const next = Math.max(
                                    0.5,
                                    Math.round(((Number(it.portionMultiplier) || 1) - 0.5) * 2) / 2
                                  );
                                  try {
                                    await api.updateLoggedFoodItem(log._id, it._id, next);
                                    await loadDiet();
                                  } catch (err: any) {
                                    toast.error(err.message || 'Could not update portion');
                                  }
                                }}
                                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 disabled:opacity-40 sm:h-6 sm:w-6 dark:hover:bg-muted"
                              >
                                <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                              </button>
                              <span className="min-w-[28px] text-center text-[11px] font-bold text-foreground">
                                {it.portionMultiplier || 1}×
                              </span>
                              <button
                                type="button"
                                title="Increase logged portion by 0.5×"
                                onClick={async () => {
                                  const next = Math.min(
                                    20,
                                    Math.round(((Number(it.portionMultiplier) || 1) + 0.5) * 2) / 2
                                  );
                                  try {
                                    await api.updateLoggedFoodItem(log._id, it._id, next);
                                    await loadDiet();
                                  } catch (err: any) {
                                    toast.error(err.message || 'Could not update portion');
                                  }
                                }}
                                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 sm:h-6 sm:w-6 dark:hover:bg-muted"
                              >
                                <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                              </button>
                            </div>
                          )}
                          <span className="min-w-[52px] text-right">
                            {Math.round((it.calories || 0) * (it.portionMultiplier || 1))} cal
                          </span>
                          {it._id && log._id && (
                            <button
                              type="button"
                              title="Remove logged item"
                              onClick={async () => {
                                try {
                                  await api.removeLoggedFoodItem(log._id, it._id);
                                  await loadDiet();
                                } catch (err: any) {
                                  toast.error(err.message || 'Could not remove logged item');
                                }
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-rose-500 hover:bg-rose-50 hover:text-rose-700 sm:h-7 sm:w-7"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
              </div>
            )}
          </div>

          {/* Micronutrients */}
          <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">
              Micronutrients ({selectedDate === todayISO ? 'Today' : selectedDate})
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MICRO_TARGETS.map((m) => {
                const val = Number(dailyTotals.micronutrients?.[m.key] || 0);
                return (
                  <div key={m.key} className="space-y-1 rounded-xl bg-slate-50 p-2.5 dark:bg-muted/40">
                    <div className="flex flex-wrap items-baseline justify-between gap-1 text-[11px]">
                      <span className="min-w-0 truncate font-semibold text-slate-700 dark:text-foreground">{m.label}</span>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {val.toFixed(0)}/{m.target}
                        {m.unit}
                      </span>
                    </div>
                    <Progress value={Math.min((val / m.target) * 100, 100)} className="h-1.5" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Changed Meal Substitute Dialog */}
      <Dialog open={Boolean(changedDialogMeal)} onOpenChange={(o) => !o && setChangedDialogMeal(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="capitalize">Changed {changedDialogMeal}</DialogTitle>
            <DialogDescription>
              Note what you ate instead so your log stays accurate.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="sub-desc">Substitute eaten</Label>
            <Input
              id="sub-desc"
              placeholder="e.g., 2 boiled eggs instead of paneer bhurji"
              value={changedNote}
              onChange={(e) => setChangedNote(e.target.value)}
            />
          </div>
          <DialogFooter>
            {changedDialogMeal && logsByMeal.get(changedDialogMeal)?.status === MealStatus.CHANGED && (
              <Button
                variant="ghost"
                className="rounded-full text-rose-600 hover:bg-rose-50"
                onClick={async () => {
                  const slot = changedDialogMeal;
                  setChangedDialogMeal(null);
                  await clearMealStatus(slot);
                }}
              >
                Clear status
              </Button>
            )}
            <Button variant="outline" className="rounded-full" onClick={() => setChangedDialogMeal(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-amber-500 hover:bg-amber-600"
              onClick={async () => {
                if (!changedDialogMeal) return;
                await setMealStatus(changedDialogMeal, MealStatus.CHANGED, changedNote.trim());
                setChangedDialogMeal(null);
              }}
            >
              Save Substitution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Meal Modal (Persists to Selected Weekdays!) */}
      <EditMealModal
        open={editingMealIdx !== null}
        onOpenChange={(o) => {
          if (!o) setEditingMealIdx(null);
        }}
        meal={editingMealIdx !== null ? selectedDayMeals[editingMealIdx] : null}
        allFoods={foods}
        canSave={Boolean(isPersonalPlan)}
        activeWeekday={selectedWeekday}
        planHasDays={planHasDays}
        onSaveMeal={handleSaveEditedMeal}
        onFoodCreated={(created) => setFoods((prev) => [created, ...prev])}
      />

      <SwapMealItemModal
        open={swappingMealIdx !== null}
        onOpenChange={(o) => {
          if (!o) setSwappingMealIdx(null);
        }}
        title={
          swappingMealIdx !== null
            ? `Swap ${selectedDayMeals[swappingMealIdx]?.mealName || selectedDayMeals[swappingMealIdx]?.mealType || 'Meal'}`
            : 'Swap Meal'
        }
        currentName={
          swappingMealIdx !== null
            ? selectedDayMeals[swappingMealIdx]?.items?.[0]?.food?.name ||
              selectedDayMeals[swappingMealIdx]?.mealName
            : undefined
        }
        currentPortion={
          swappingMealIdx !== null
            ? Number(selectedDayMeals[swappingMealIdx]?.items?.[0]?.portionMultiplier) || 1
            : 1
        }
        mealType={
          swappingMealIdx !== null ? selectedDayMeals[swappingMealIdx]?.mealType : 'lunch'
        }
        substitutions={
          swappingMealIdx !== null ? selectedDayMeals[swappingMealIdx]?.substitutions || [] : []
        }
        foods={foods}
        showApplyScope
        dayLabel={selectedDateObj.toLocaleDateString('en-US', { weekday: 'long' })}
        onConfirmSwap={handleConfirmSwapMeal}
      />

      <BarcodeScannerModal
        open={barcodeOpen}
        onOpenChange={setBarcodeOpen}
        date={selectedDate}
        onLogged={loadDiet}
      />

      <FoodPickerModal
        open={foodPickerOpen}
        onOpenChange={setFoodPickerOpen}
        foods={foods}
        mode="self"
        onFoodsSelected={handleFoodsLogged}
        onFoodCreated={(created) => setFoods((prev) => [created, ...prev])}
      />
    </div>
  );
}
