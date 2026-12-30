'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, HelpCircle, Minus, Plus, Shuffle, SlidersHorizontal } from 'lucide-react';
import { FoodPreference } from '@fitpro/constants';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { WEEKDAY_OPTIONS, getMealImageUrl } from '@/components/plans/meal-visuals';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type SlotType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

interface VisualOption {
  id: string;
  foodId: string;
  name: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  preference: string;
  tags: string[];
  imageUrl: string;
}

const SLOTS: { key: SlotType; label: string; time: string }[] = [
  { key: 'breakfast', label: 'Breakfast', time: '08:30 AM' },
  { key: 'lunch', label: 'Lunch', time: '01:30 PM' },
  { key: 'dinner', label: 'Dinner', time: '08:30 PM' },
  { key: 'snacks', label: 'Snack', time: '05:00 PM' },
];

interface VisualMealGeneratorProps {
  onBack?: () => void;
  onGenerated?: () => void;
  onSwitchToManual?: () => void;
}

export function VisualMealGenerator({
  onBack,
  onGenerated,
  onSwitchToManual,
}: VisualMealGeneratorProps) {
  const api = useApiClient();
  const [foods, setFoods] = useState<VisualOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [goalCalories, setGoalCalories] = useState<number>(1800);
  const [goalProtein, setGoalProtein] = useState<number>(110);
  const [planScope, setPlanScope] = useState<'daily' | 'weekly'>('weekly');

  const [filters, setFilters] = useState<Record<SlotType, string>>({
    breakfast: 'all',
    lunch: 'all',
    dinner: 'all',
    snacks: 'all',
  });

  const [selectedBySlot, setSelectedBySlot] = useState<Record<SlotType, VisualOption[]>>({
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  });
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const getQty = (slot: SlotType, id: string) => quantities[`${slot}:${id}`] ?? 1;
  const adjustQty = (slot: SlotType, id: string, delta: number) => {
    const key = `${slot}:${id}`;
    setQuantities((prev) => {
      const cur = prev[key] ?? 1;
      const next = Math.min(10, Math.max(0.5, Math.round((cur + delta) * 2) / 2));
      return { ...prev, [key]: next };
    });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([api.getFoods({ limit: 100 }), api.getMyGoals()])
      .then(([foodRes, goalRes]) => {
        if (!active) return;
        if (foodRes.status === 'fulfilled') {
          const list = (foodRes.value.data || []).map((f: any) => ({
            id: String(f._id || f.id),
            foodId: String(f._id || f.id),
            name: f.name,
            servingSize: f.servingSize || '1 serving',
            calories: Number(f.calories) || 0,
            protein: Number(f.protein) || 0,
            carbs: Number(f.carbs) || 0,
            fat: Number(f.fat) || 0,
            preference: f.preference || FoodPreference.VEG,
            tags: Array.isArray(f.tags) ? f.tags.map((t: string) => t.toLowerCase()) : [],
            imageUrl: getMealImageUrl(f.name, (f.tags || [])[0] || 'lunch', f.imageUrl),
          }));
          setFoods(list);
        }
        if (goalRes.status === 'fulfilled' && goalRes.value.data) {
          if (goalRes.value.data.dailyCalories) setGoalCalories(goalRes.value.data.dailyCalories);
          if (goalRes.value.data.dailyProteinG) setGoalProtein(goalRes.value.data.dailyProteinG);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [api]);

  const optionsBySlot = useMemo(() => {
    const out: Record<SlotType, VisualOption[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: [],
    };
    for (const slot of SLOTS) {
      const pref = filters[slot.key];
      const base = foods.filter((f) => (pref === 'all' ? true : f.preference === pref));
      // Put tag-matched items first so every carousel stays rich & appetizing
      const matched = base.filter(
        (f) =>
          f.tags.includes(slot.key) ||
          (slot.key === 'snacks' && (f.tags.includes('snack') || f.tags.includes('fruit') || f.tags.includes('nuts')))
      );
      const rest = base.filter((f) => !matched.includes(f));
      out[slot.key] = [...matched, ...rest];
    }
    return out;
  }, [foods, filters]);

  const togglePick = (slot: SlotType, opt: VisualOption) => {
    setSelectedBySlot((prev) => {
      const cur = prev[slot];
      const exists = cur.some((x) => x.id === opt.id);
      if (exists) {
        setQuantities((q) => {
          const next = { ...q };
          delete next[`${slot}:${opt.id}`];
          return next;
        });
        return { ...prev, [slot]: cur.filter((x) => x.id !== opt.id) };
      }
      if (cur.length >= 2) {
        toast.info('Pick up to 2 favorites per meal — unselect one to swap.');
        return prev;
      }
      return { ...prev, [slot]: [...cur, opt] };
    });
  };

  const handleGenerate = async () => {
    if (foods.length === 0) {
      toast.error('No foods loaded yet. Please try again in a moment.');
      return;
    }
    setGenerating(true);
    try {
      const toMealItem = (c: VisualOption, mult: number) => ({
        foodId: c.foodId,
        portionMultiplier: mult,
        cachedCalories: Math.round(c.calories * mult),
        cachedProtein: Number((c.protein * mult).toFixed(1)),
        cachedCarbs: Number((c.carbs * mult).toFixed(1)),
        cachedFat: Number((c.fat * mult).toFixed(1)),
      });

      const buildMealsForDay = (dayIdx: number) =>
        SLOTS.map((slot) => {
          const userPicks = selectedBySlot[slot.key];
          const pool = optionsBySlot[slot.key];
          let chosen: { opt: VisualOption; mult: number }[] = [];

          if (planScope === 'daily' || dayIdx % 2 === 0) {
            // Exact user picks + exact quantities on single-day or Mon/Wed/Fri/Sun
            if (userPicks.length > 0) {
              chosen = userPicks.map((opt) => ({ opt, mult: getQty(slot.key, opt.id) }));
            } else if (pool.length > 0) {
              const first = pool[dayIdx % pool.length];
              const second = pool.find((p) => p.id !== first.id);
              chosen = second
                ? [
                    { opt: first, mult: 1 },
                    { opt: second, mult: 1 },
                  ]
                : [{ opt: first, mult: 1 }];
            }
          } else {
            // Alternate days (Tue/Thu/Sat): keep 1 user favorite if picked, rotate side for real weekly variety
            if (userPicks.length > 0 && pool.length > 1) {
              const lead = userPicks[dayIdx % userPicks.length];
              const altPool = pool.filter((p) => p.id !== lead.id);
              const side = altPool[dayIdx % altPool.length];
              chosen = side
                ? [
                    { opt: lead, mult: getQty(slot.key, lead.id) },
                    { opt: side, mult: 1 },
                  ]
                : [{ opt: lead, mult: getQty(slot.key, lead.id) }];
            } else if (pool.length > 0) {
              const first = pool[(dayIdx * 2) % pool.length];
              const altPool = pool.filter((p) => p.id !== first.id);
              const second = altPool[dayIdx % Math.max(1, altPool.length)];
              chosen = second
                ? [
                    { opt: first, mult: 1 },
                    { opt: second, mult: 1 },
                  ]
                : [{ opt: first, mult: 1 }];
            }
          }

          return {
            mealType: slot.key,
            mealName: slot.label,
            time: slot.time,
            items: chosen.map(({ opt, mult }) => toMealItem(opt, mult)),
          };
        }).filter((m) => m.items.length > 0);

      if (planScope === 'weekly') {
        const days = WEEKDAY_OPTIONS.map((w, dayIdx) => ({
          dayOfWeek: w.dow,
          dayName: w.label,
          meals: buildMealsForDay(dayIdx),
        })).filter((d) => d.meals.length > 0);

        await api.createMyDietPlan({
          name: `My Weekly Meal Plan (${goalCalories} kcal)`,
          isTemplate: false,
          targetCalories: goalCalories,
          targetProteinG: goalProtein,
          waterGoalMl: 2500,
          meals: days[0]?.meals || [],
          days,
        });
        toast.success('Your 7-day weekly meal plan has been generated!');
      } else {
        const meals = buildMealsForDay(0);
        await api.createMyDietPlan({
          name: `My Meal Plan (${goalCalories} kcal)`,
          isTemplate: false,
          targetCalories: goalCalories,
          targetProteinG: goalProtein,
          waterGoalMl: 2500,
          meals,
        });
        toast.success('Your personalized meal plan has been generated!');
      }
      onGenerated?.();
    } catch (err: any) {
      toast.error(err.message || 'Could not generate meal plan');
    } finally {
      setGenerating(false);
    }
  };

  const totalPicked = Object.values(selectedBySlot).reduce((s, arr) => s + arr.length, 0);
  const pickedSummary = useMemo(() => {
    let kcal = 0;
    let protein = 0;
    for (const slot of SLOTS) {
      for (const opt of selectedBySlot[slot.key]) {
        const mult = quantities[`${slot.key}:${opt.id}`] ?? 1;
        kcal += opt.calories * mult;
        protein += opt.protein * mult;
      }
    }
    return { kcal: Math.round(kcal), protein: Math.round(protein) };
  }, [selectedBySlot, quantities]);

  return (
    <div className="relative space-y-6 pb-36 md:space-y-7 md:pb-24">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between sm:contents">
          {onBack ? (
            <button
              type="button"
              title="Go back"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 sm:order-1 dark:border-border dark:bg-card dark:text-foreground"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="hidden w-10 sm:order-1 sm:block" />
          )}

          {onSwitchToManual ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              title="Open the detailed manual diet builder with exact portions and custom substitutions"
              onClick={onSwitchToManual}
              className="rounded-full sm:order-3"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Manual</span>
            </Button>
          ) : (
            <div className="hidden w-10 sm:order-3 sm:block" />
          )}
        </div>

        <div className="text-center sm:order-2 sm:flex-1">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-foreground">
            Optional: Pick 1–2 recipes for each meal
          </h1>
          <p
            title="Choose favorites and quantities — empty meals auto-fill from the IFCT database"
            className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-muted-foreground"
          >
            <span>Your meal plan will be built around your choices</span>
            <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" />
          </p>
          <div className="mt-3 inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs shadow-sm dark:border-border dark:bg-card">
            <button
              type="button"
              title="Generate a varied 7-day Monday–Sunday meal plan built around your picks"
              onClick={() => setPlanScope('weekly')}
              className={cn(
                'min-h-[36px] rounded-full px-3.5 py-1.5 font-semibold transition-colors sm:min-h-0 sm:py-1',
                planScope === 'weekly'
                  ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                  : 'text-slate-600 dark:text-muted-foreground'
              )}
            >
              Full week (Mon–Sun)
            </button>
            <button
              type="button"
              title="Generate a single repeating daily meal plan"
              onClick={() => setPlanScope('daily')}
              className={cn(
                'min-h-[36px] rounded-full px-3.5 py-1.5 font-semibold transition-colors sm:min-h-0 sm:py-1',
                planScope === 'daily'
                  ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                  : 'text-slate-600 dark:text-muted-foreground'
              )}
            >
              Single day
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Carousels per Meal */}
      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-6 w-32 rounded-full" />
              <div className="flex gap-3 overflow-hidden">
                {[1, 2, 3, 4, 5].map((j) => (
                  <Skeleton key={j} className="h-52 w-36 shrink-0 rounded-2xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-7">
          {SLOTS.map((slot) => {
            const list = optionsBySlot[slot.key];
            const picked = selectedBySlot[slot.key];
            return (
              <section key={slot.key} className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-foreground">
                    {slot.label}
                  </h2>
                  <select
                    title={`Filter ${slot.label} options by dietary preference`}
                    value={filters[slot.key]}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [slot.key]: e.target.value }))
                    }
                    className="h-10 rounded-full border border-slate-200 bg-white px-3 text-base font-medium text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4ea854] sm:h-8 sm:text-xs dark:border-border dark:bg-card dark:text-foreground"
                  >
                    <option value="all">All</option>
                    <option value={FoodPreference.VEG}>Veg</option>
                    <option value={FoodPreference.NON_VEG}>Non-Veg</option>
                    <option value={FoodPreference.EGGETARIAN}>Eggetarian</option>
                    <option value={FoodPreference.VEGAN}>Vegan</option>
                  </select>
                  {picked.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#3e9447]">
                      {picked.length}/2 selected
                    </span>
                  )}
                </div>

                {/* Horizontally Scrollable Cards */}
                <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
                  {list.slice(0, 14).map((opt) => {
                    const isSelected = picked.some((x) => x.id === opt.id);
                    const qty = isSelected ? getQty(slot.key, opt.id) : 1;
                    const displayKcal = Math.round(opt.calories * qty);
                    const displayProtein = Number((opt.protein * qty).toFixed(1));
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          'group relative flex w-[148px] shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-left shadow-[0_6px_18px_-10px_rgba(15,23,42,0.14)] transition-all hover:-translate-y-0.5 sm:w-[158px] dark:bg-card',
                          isSelected
                            ? 'ring-2 ring-[#4ea854] ring-offset-2'
                            : 'ring-1 ring-slate-100 dark:ring-border'
                        )}
                      >
                        <button
                          type="button"
                          title={`${opt.name} — ${displayKcal} kcal | ${displayProtein}g P (${opt.servingSize} ×${qty}). Click to ${isSelected ? 'remove' : 'select'}.`}
                          onClick={() => togglePick(slot.key, opt)}
                          className="flex flex-1 flex-col text-left focus:outline-none"
                        >
                          <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={opt.imageUrl}
                              alt={opt.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            {isSelected && (
                              <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#4ea854] text-white shadow">
                                <Check className="h-3.5 w-3.5" />
                              </span>
                            )}
                            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums backdrop-blur-sm">
                              {displayKcal} cal
                            </span>
                          </div>
                          <div className="flex flex-1 flex-col justify-between p-2.5 pb-2">
                            <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-800 dark:text-foreground">
                              {opt.name}
                            </p>
                            <p className="mt-1 text-[10px] font-medium text-slate-500 tabular-nums">
                              {displayProtein}g P · {opt.servingSize}
                            </p>
                          </div>
                        </button>

                        {isSelected && (
                          <div className="flex items-center justify-between gap-1 border-t border-emerald-100 bg-emerald-50/70 px-2 py-1.5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                            <button
                              type="button"
                              title="Decrease portion by 0.5×"
                              onClick={() => adjustQty(slot.key, opt.id, -0.5)}
                              disabled={qty <= 0.5}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7 dark:bg-card dark:text-foreground"
                            >
                              <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                            </button>
                            <span
                              title={`Quantity: ${qty} serving(s) of ${opt.servingSize}`}
                              className="text-[11px] font-bold tabular-nums text-[#2e7d32] dark:text-emerald-300"
                            >
                              {qty}×
                            </span>
                            <button
                              type="button"
                              title="Increase portion by 0.5×"
                              onClick={() => adjustQty(slot.key, opt.id, 0.5)}
                              disabled={qty >= 10}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7 dark:bg-card dark:text-foreground"
                            >
                              <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Floating Bottom Emerald Generate Pill */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-20 flex justify-center px-4 md:bottom-6">
        <button
          type="button"
          disabled={generating || loading}
          onClick={handleGenerate}
          title="Generate and activate your personal meal plan built around your selected items"
          className="inline-flex h-12 w-full max-w-[340px] items-center justify-center gap-2 rounded-full bg-[#4ea854] px-5 text-xs font-bold text-white shadow-[0_12px_28px_-8px_rgba(78,168,84,0.65)] transition-all hover:bg-[#429248] hover:scale-[1.02] disabled:opacity-60 sm:w-auto sm:min-w-[240px] sm:max-w-none sm:px-8 sm:text-sm"
        >
          <Shuffle className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {generating
              ? 'Generating...'
              : totalPicked > 0
                ? `Generate ${planScope === 'weekly' ? '7-day' : 'daily'} (${totalPicked} · ${pickedSummary.kcal} cal · ${pickedSummary.protein}g P)`
                : planScope === 'weekly'
                  ? 'Generate 7-day plan'
                  : 'Generate'}
          </span>
        </button>
      </div>
    </div>
  );
}
