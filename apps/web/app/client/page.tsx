"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Info,
  MessageSquare,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ScanBarcode,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { MealStatus } from "@fitpro/constants";
import type { StreakSummary } from "@fitpro/shared-types";
import { toast } from "sonner";
import { useApiClient } from "@/hooks/useApiClient";
import { BarcodeScannerModal } from "@/components/plans/BarcodeScannerModal";
import {
  FoodPickerModal,
  PickerFood,
} from "@/components/plans/FoodPickerModal";
import { mapWeekdayToPlanDayIndex } from "@/components/workout/workout-visuals";
import { FluidCalorieBackground } from "@/components/client/FluidCalorieBackground";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ClientTodayPage() {
  const api = useApiClient();
  const todayStr = useMemo(() => formatLocalDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [workoutData, setWorkoutData] = useState<any>(null);
  const [dietData, setDietData] = useState<any>(null);
  const [goals, setGoals] = useState<any>(null);
  const [streaks, setStreaks] = useState<StreakSummary | null>(null);
  const [activityLog, setActivityLog] = useState<any>(null);
  const [latestWeight, setLatestWeight] = useState<number | null>(null);
  const [waterMl, setWaterMl] = useState(0);
  const [foods, setFoods] = useState<PickerFood[]>([]);

  // Inline modals & quick inputs
  const [foodPickerOpen, setFoodPickerOpen] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [savingWeight, setSavingWeight] = useState(false);

  // Activity quick modal state
  const [actSteps, setActSteps] = useState("");
  const [actDistance, setActDistance] = useState("");
  const [actCalories, setActCalories] = useState("");
  const [actMinutes, setActMinutes] = useState("");
  const [savingActivity, setSavingActivity] = useState(false);

  // Inline meal substitution state
  const [editingMealType, setEditingMealType] = useState<string | null>(null);
  const [subNote, setSubNote] = useState("");
  const [fluidPaused, setFluidPaused] = useState(false);

  const dateStrip = useMemo(() => {
    const base = new Date(`${todayStr}T12:00:00`);
    const list: { dateStr: string; dow: string; day: number; label: string }[] =
      [];
    for (let offset = -2; offset <= 2; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      list.push({
        dateStr: formatLocalDate(d),
        dow: d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
        day: d.getDate(),
        label: d.toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }),
      });
    }
    return list;
  }, [todayStr]);

  const loadDay = useCallback(async () => {
    setLoading(true);
    try {
      const [
        profileRes,
        workoutRes,
        dietRes,
        goalRes,
        streakRes,
        actRes,
        progRes,
        foodRes,
      ] = await Promise.allSettled([
        api.getMyHealthProfile(),
        api.getTodayWorkout(selectedDate),
        api.getTodayDiet(selectedDate),
        api.getMyGoals(),
        api.getMyStreaks(),
        api.getActivityLogs(selectedDate, selectedDate),
        api.getMyProgress(),
        api.getFoods({ limit: 100 }),
      ]);

      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (workoutRes.status === "fulfilled")
        setWorkoutData(workoutRes.value.data);
      if (dietRes.status === "fulfilled") {
        setDietData(dietRes.value.data);
        setWaterMl(dietRes.value.data?.totalWaterMl || 0);
      }
      if (goalRes.status === "fulfilled") setGoals(goalRes.value.data);
      if (streakRes.status === "fulfilled") setStreaks(streakRes.value.data);
      if (actRes.status === "fulfilled") {
        const entry = (actRes.value.data || [])[0] || null;
        setActivityLog(entry);
        setActSteps(entry ? String(entry.steps || "") : "");
        setActDistance(entry ? String(entry.distanceKm || "") : "");
        setActCalories(entry ? String(entry.caloriesBurned || "") : "");
        setActMinutes(entry ? String(entry.activeMinutes || "") : "");
      }
      if (progRes.status === "fulfilled") {
        const latest = progRes.value.data?.entries?.[0];
        setLatestWeight(latest?.weightKg ?? null);
      }
      if (foodRes.status === "fulfilled") {
        setFoods((foodRes.value.data as unknown as PickerFood[]) || []);
      }
    } finally {
      setLoading(false);
    }
  }, [api, selectedDate]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  const handleMealStatus = async (
    mealType: string,
    status: MealStatus,
    substituteDescription?: string,
  ) => {
    try {
      await api.logMeal({
        date: selectedDate,
        mealType,
        status,
        ...(substituteDescription ? { substituteDescription } : {}),
      });
      toast.success(`Meal marked as ${status}`);
      await loadDay();
    } catch (err: any) {
      toast.error(err.message || "Could not update meal");
    }
  };

  const handleFoodsLogged = async (selected: PickerFood[]) => {
    try {
      for (const f of selected) {
        await api.logFoodItem({
          date: selectedDate,
          mealType: "snacks",
          foodId: f._id || f.id,
          name: f.name,
          servingSize: f.servingSize,
          portionMultiplier: 1,
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          micronutrients: (f as any).micronutrients || {},
        });
      }
      toast.success(`Logged ${selected.length} food item(s)`);
      await loadDay();
    } catch (err: any) {
      toast.error(err.message || "Could not log food");
    }
  };

  const handleWaterDelta = async (deltaMl: number) => {
    try {
      const res = await api.setDailyWater(selectedDate, deltaMl);
      setWaterMl(res.data?.totalWaterMl ?? Math.max(0, waterMl + deltaMl));
      toast.success(
        deltaMl > 0 ? `+${deltaMl} ml logged` : `${deltaMl} ml adjusted`,
      );
    } catch (err: any) {
      toast.error(err.message || "Could not update water");
    }
  };

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val <= 0) {
      toast.error("Enter a valid body weight in kg");
      return;
    }
    setSavingWeight(true);
    try {
      await api.logProgress({ date: selectedDate, weightKg: val });
      setLatestWeight(val);
      setWeightInput("");
      toast.success(`Weight logged: ${val} kg`);
      await loadDay();
    } catch (err: any) {
      toast.error(err.message || "Could not log weight");
    } finally {
      setSavingWeight(false);
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingActivity(true);
    try {
      await api.upsertActivityLog(selectedDate, {
        steps: Math.max(0, Math.round(Number(actSteps) || 0)),
        distanceKm: Math.max(0, Number(actDistance) || 0),
        caloriesBurned: Math.max(0, Math.round(Number(actCalories) || 0)),
        activeMinutes: Math.max(0, Math.round(Number(actMinutes) || 0)),
        source: "manual",
      });
      toast.success("Activity saved");
      setActivityOpen(false);
      await loadDay();
    } catch (err: any) {
      toast.error(err.message || "Could not save activity");
    } finally {
      setSavingActivity(false);
    }
  };

  const hasTrainer = Boolean(profile?.trainerId);
  const dietPlan = dietData?.plan;
  const meals: any[] = dietPlan?.meals || [];
  const todayLogs: any[] = dietData?.todayLogs || [];
  const logsByMeal = new Map<string, any>(
    todayLogs.map((l) => [l.mealType, l]),
  );
  const extraFoodLogs = todayLogs.filter(
    (l) => l.mealType !== "water" && (l.items || []).length > 0,
  );
  const eatenMealsCount = todayLogs.filter(
    (l) =>
      l.mealType !== "water" &&
      (l.status === MealStatus.EATEN || l.status === MealStatus.CHANGED),
  ).length;

  const planTotals = meals.reduce(
    (acc, m) => {
      for (const it of m.items || []) {
        acc.kcal += Number(it.cachedCalories) || 0;
        acc.p += Number(it.cachedProtein) || 0;
        acc.c += Number(it.cachedCarbs) || 0;
        acc.f += Number(it.cachedFat) || 0;
      }
      return acc;
    },
    { kcal: 0, p: 0, c: 0, f: 0 },
  );

  const dailyTotals = dietData?.dailyTotals || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  };
  const targetKcal = Math.round(
    dietPlan?.targetCalories || goals?.dailyCalories || planTotals.kcal || 1750,
  );
  const eatenKcal = Math.round(dailyTotals.calories || 0);
  const caloriesLeft = Math.max(0, targetKcal - eatenKcal);
  const kcalPct = Math.min(
    100,
    Math.max(0, (eatenKcal / Math.max(1, targetKcal)) * 100),
  );
  const caloriesLeftPct = Math.min(
    100,
    Math.max(0, (caloriesLeft / Math.max(1, targetKcal)) * 100),
  );
  // Show a ~20% living fluid baseline when 100% of the target is still left,
  // and fill smoothly toward 100% as the user logs calories toward their goal.
  const fluidFillPct = 20 + (kcalPct / 100) * 80;

  const targetProtein = Math.round(
    dietPlan?.targetProteinG || goals?.dailyProteinG || planTotals.p || 140,
  );
  const proteinNeeded = Math.max(
    0,
    Math.round(targetProtein - (dailyTotals.protein || 0)),
  );
  const waterGoal = goals?.dailyWaterMl || dietPlan?.waterGoalMl || 2500;
  const stepsGoal = goals?.dailySteps || 8000;

  // Ring geometry
  const ringRadius = 52;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (kcalPct / 100) * ringCirc;

  // Today's workout summary
  const workoutPlan = workoutData?.plan;
  const workoutDayIdx = mapWeekdayToPlanDayIndex(
    workoutPlan,
    new Date(`${selectedDate}T12:00:00`),
  );
  const workoutDay =
    workoutDayIdx !== null ? workoutPlan?.days?.[workoutDayIdx] : null;
  const isRestDay =
    !workoutPlan || !workoutDay || Boolean(workoutDay.isRestDay);
  const workoutHeadline = isRestDay
    ? "Rest day"
    : workoutDay?.dayName || workoutPlan?.name || "Training day";
  const workoutSub = workoutPlan
    ? isRestDay
      ? "Active recovery & steps"
      : `${workoutDay?.exercises?.length || 0} exercise(s) · ${workoutData?.activeSource === "self" ? "Personal" : "Coach"}`
    : "No plan assigned — log a quick workout";

  const headingLabel =
    selectedDate === todayStr
      ? "Today"
      : new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });

  return (
    <div className="space-y-5">
      {/* Header Row: Title + 5-Day Date Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-foreground">
            {headingLabel}
          </h1>
          {!profile && !loading && (
            <Link
              href="/client/onboarding"
              title="Complete your age, height, weight, allergies & goal for accurate targets"
              className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Finish setup →
            </Link>
          )}
        </div>

        <div
          className="flex w-full items-center justify-between gap-1 rounded-full border border-slate-200/80 bg-white p-1.5 shadow-[0_6px_18px_-8px_rgba(15,23,42,0.1)] sm:inline-flex sm:w-fit dark:border-border dark:bg-card"
          role="tablist"
          aria-label="Choose day"
        >
          {dateStrip.map((d) => {
            const active = d.dateStr === selectedDate;
            return (
              <button
                key={d.dateStr}
                type="button"
                role="tab"
                aria-selected={active}
                title={`View meals, workout, activity & weight for ${d.label}`}
                onClick={() => setSelectedDate(d.dateStr)}
                className={cn(
                  "flex h-12 w-12 flex-col items-center justify-center rounded-full text-center transition-all sm:h-12 sm:w-12",
                  active
                    ? "bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-muted-foreground dark:hover:bg-muted",
                )}
              >
                <span className="text-[9px] font-semibold tracking-wider opacity-80">
                  {d.dow}
                </span>
                <span className="text-sm font-bold leading-tight tabular-nums">
                  {d.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hero Fluid Calorie & Macro Banner */}
      <section
        aria-label={`Daily calories summary: ${eatenKcal.toLocaleString()} of ${targetKcal.toLocaleString()} calories eaten, ${caloriesLeft.toLocaleString()} left (${Math.round(caloriesLeftPct)}% remaining)`}
        className="relative overflow-hidden rounded-[26px] border border-slate-200/70 bg-white shadow-[0_12px_30px_-14px_rgba(15,23,42,0.14)] dark:border-border dark:bg-card"
      >
        <FluidCalorieBackground
          fillPercent={fluidFillPct}
          paused={fluidPaused}
        />

        {/* Subtle pause/play control for continuous fluid motion (WCAG 2.2.2) */}
        <button
          type="button"
          onClick={() => setFluidPaused((p) => !p)}
          aria-label={
            fluidPaused
              ? "Play fluid background animation"
              : "Pause fluid background animation"
          }
          title={fluidPaused ? "Play wave animation" : "Pause wave animation"}
          className={cn(
            "absolute right-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
            fluidFillPct >= 92
              ? "border-white/30 bg-white/15 text-white/90 hover:bg-white/25 focus-visible:ring-white"
              : "border-slate-200/80 bg-white/80 text-slate-500 hover:bg-white hover:text-slate-800 focus-visible:ring-slate-400 dark:border-border dark:bg-card/80 dark:text-muted-foreground",
          )}
        >
          {fluidPaused ? (
            <Play className="h-3 w-3 fill-current" />
          ) : (
            <Pause className="h-3 w-3" />
          )}
        </button>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Calorie & Macro Panel */}
          <div className="relative flex flex-col items-center gap-5 px-5 py-6 sm:flex-row sm:px-7 lg:col-span-8 lg:pr-8">
            {/* Calorie Ring */}
            <Link
              href="/client/diet"
              title={`Daily goal: ${targetKcal} kcal | Eaten: ${eatenKcal} kcal (${Math.round(caloriesLeftPct)}% left) | Click to open meal tracker`}
              className="relative flex h-[132px] w-[132px] shrink-0 items-center justify-center rounded-full border border-slate-200/70 bg-white shadow-[0_6px_18px_-6px_rgba(15,23,42,0.16)] transition-transform hover:scale-[1.03]"
            >
              <svg
                className="h-[124px] w-[124px] -rotate-90"
                viewBox="0 0 120 120"
              >
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="#e6ece8"
                  strokeWidth="9"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="#4ea854"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
                  {caloriesLeft.toLocaleString()}
                </span>
                <span className="mt-1 text-[11px] font-medium text-slate-500">
                  {eatenKcal > targetKcal ? "over goal" : "calories left"}
                </span>
              </div>
            </Link>

            {/* Goal / Eaten Pills */}
            <div className="flex flex-row gap-2 sm:flex-col">
              <div
                title="Target daily calories from your active plan or Goals settings"
                className="flex items-center justify-between gap-3 rounded-full border border-slate-200/70 bg-white/95 px-3.5 py-1.5 text-xs shadow-sm"
              >
                <span className="font-medium text-slate-500">Goal</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {targetKcal.toLocaleString()}
                </span>
              </div>
              <div
                title="Total calories logged from planned meals, barcode scans, recipes & extra foods"
                className="flex items-center justify-between gap-3 rounded-full border border-slate-200/70 bg-white/95 px-3.5 py-1.5 text-xs shadow-sm"
              >
                <span className="font-medium text-slate-500">Eaten</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {eatenKcal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 3 White Inner Macro Cards */}
            <div className="grid w-full flex-1 grid-cols-3 gap-1.5 sm:gap-2.5">
              <div
                title={`Protein logged: ${Math.round(dailyTotals.protein)}g of ${targetProtein}g target`}
                className="min-w-0 rounded-2xl border border-slate-200/70 bg-white p-2.5 text-slate-900 shadow-sm sm:p-3"
              >
                <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 sm:gap-1.5 sm:text-[11px]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#4ea854]" />
                  <span className="truncate">Protein</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold leading-tight tabular-nums sm:text-lg">
                  {Math.round(dailyTotals.protein)}
                  <span className="block text-[10px] font-medium text-slate-400 sm:inline sm:text-xs">
                    {" "}
                    / {targetProtein}g
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#4ea854] transition-all"
                    style={{
                      width: `${Math.min(100, (dailyTotals.protein / Math.max(1, targetProtein)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 text-[10px] text-slate-500">
                  {proteinNeeded > 0
                    ? `${proteinNeeded}g still needed`
                    : "Goal hit!"}
                </div>
              </div>

              <div
                title="Dietary fat logged today — flexible guideline based on your plan"
                className="min-w-0 rounded-2xl border border-slate-200/70 bg-white p-2.5 text-slate-900 shadow-sm sm:p-3"
              >
                <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 sm:gap-1.5 sm:text-[11px]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                  <span className="truncate">Fat</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold leading-tight tabular-nums sm:text-lg">
                  {Math.round(dailyTotals.fat)}
                  <span className="text-[10px] font-medium text-slate-400 sm:text-xs">
                    g
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{
                      width: `${Math.min(100, (dailyTotals.fat / Math.max(1, planTotals.f || 65)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 text-[10px] text-slate-500">
                  Flexible
                </div>
              </div>

              <div
                title="Carbohydrates logged today — flexible guideline based on your plan"
                className="min-w-0 rounded-2xl border border-slate-200/70 bg-white p-2.5 text-slate-900 shadow-sm sm:p-3"
              >
                <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 sm:gap-1.5 sm:text-[11px]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                  <span className="truncate">Carbs</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold leading-tight tabular-nums sm:text-lg">
                  {Math.round(dailyTotals.carbs)}
                  <span className="text-[10px] font-medium text-slate-400 sm:text-xs">
                    g
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all"
                    style={{
                      width: `${Math.min(100, (dailyTotals.carbs / Math.max(1, planTotals.c || 220)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1.5 text-[10px] text-slate-500">
                  Flexible
                </div>
              </div>
            </div>
          </div>

          {/* Right Workout Summary Panel (crisp surface keeps text legible over any fluid fill level) */}
          <div className="flex items-center px-5 pb-5 pt-0 lg:col-span-4 lg:p-5 lg:pl-2">
            <Link
              href="/client/workout"
              title="Click to open today's workout, timer, or log an ad-hoc session"
              className="flex w-full flex-col justify-center rounded-2xl border border-slate-200/70 bg-white/95 px-5 py-4 shadow-[0_6px_18px_-8px_rgba(15,23,42,0.12)] transition-colors hover:bg-white lg:h-full dark:border-border dark:bg-card/95 dark:hover:bg-card"
            >
              <span className="text-xs font-medium text-slate-500 dark:text-muted-foreground">
                Today&apos;s workout
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                  {workoutHeadline}
                </span>
                {isRestDay && (
                  <span className="text-sm text-slate-400">zZz</span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-muted-foreground">
                {workoutSub}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Main 2-Column Bento Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-44 w-full rounded-[24px]" />
          <Skeleton className="h-56 w-full rounded-[24px]" />
          <Skeleton className="h-64 w-full rounded-[24px]" />
          <Skeleton className="h-44 w-full rounded-[24px]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Food log card */}
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                  <Flame className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-foreground">
                  Food log
                </h2>
              </div>

              {eatenMealsCount === 0 && extraFoodLogs.length === 0 ? (
                <div className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-muted/50 dark:text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
                  <span>
                    Nothing logged yet. Log a planned meal below, or add other
                    food.
                  </span>
                </div>
              ) : (
                <div className="mt-4 space-y-2 text-xs">
                  <p className="text-slate-600 dark:text-muted-foreground">
                    Logged{" "}
                    <strong className="text-foreground">
                      {eatenMealsCount}
                    </strong>{" "}
                    planned meal(s) and{" "}
                    <strong className="text-foreground">
                      {extraFoodLogs.reduce(
                        (s, l) => s + (l.items?.length || 0),
                        0,
                      )}
                    </strong>{" "}
                    extra food item(s) —{" "}
                    <strong className="tabular-nums text-foreground">
                      {eatenKcal} kcal
                    </strong>{" "}
                    total.
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  title="Search the IFCT database or add a custom food item to today's log"
                  onClick={() => setFoodPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-border dark:bg-background dark:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5 text-[#4ea854]" />
                  Other food
                </button>
                <button
                  type="button"
                  title="Scan a packaged food barcode with your camera or type EAN digits to auto-fill macros"
                  onClick={() => setBarcodeOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-border dark:bg-background dark:text-foreground"
                >
                  <ScanBarcode className="h-3.5 w-3.5 text-[#4ea854]" />
                  Barcode
                </button>
              </div>
            </div>

            {/* Planned meals card */}
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-[#3e9447]">
                    <UtensilsCrossed className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-foreground">
                    Planned meals
                  </h2>
                </div>
                <Link
                  href="/client/diet"
                  title="Open full meal plan, micronutrients breakdown & extra food logs"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#3e9447] hover:underline"
                >
                  Full plan
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!dietPlan || meals.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-9 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
                    <UtensilsCrossed className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-slate-900 dark:text-foreground">
                    This week&apos;s meals haven&apos;t been created yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Build your own Indian meal plan or choose a ready-made
                    starter diet.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Link
                      href="/client/plans/new?tab=diet"
                      title="Open the diet plan builder to create your own meal plan"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#4ea854] px-5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#429248]"
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      Meal plan
                    </Link>
                    <Link
                      href="/client/plans"
                      title="Browse pre-built starter diet plans and recipes"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-border dark:text-foreground"
                    >
                      Starter diets
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {meals.map((meal: any, idx: number) => {
                    const log = logsByMeal.get(meal.mealType);
                    const status: MealStatus | undefined = log?.status;
                    const mealKcal = (meal.items || []).reduce(
                      (s: number, it: any) =>
                        s + (Number(it.cachedCalories) || 0),
                      0,
                    );
                    const itemsText = (meal.items || [])
                      .map(
                        (it: any) =>
                          `${it.food?.name || "Food"} ×${it.portionMultiplier || 1}`,
                      )
                      .join(", ");

                    return (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 dark:border-border dark:bg-muted/30"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-foreground">
                              {meal.mealName || meal.mealType}
                            </div>
                            <div className="truncate text-xs text-slate-500">
                              {itemsText}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700 shadow-sm dark:bg-card dark:text-foreground">
                            {Math.round(mealKcal)} kcal
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            title="Mark this planned meal as eaten as prescribed"
                            onClick={() =>
                              handleMealStatus(meal.mealType, MealStatus.EATEN)
                            }
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                              status === MealStatus.EATEN
                                ? "bg-[#4ea854] text-white"
                                : "bg-white text-slate-600 hover:bg-emerald-50 dark:bg-card dark:text-muted-foreground",
                            )}
                          >
                            <Check className="h-3 w-3" /> Eaten
                          </button>
                          <button
                            type="button"
                            title="Mark this meal as changed and record what you ate instead"
                            onClick={() => {
                              setEditingMealType(
                                editingMealType === meal.mealType
                                  ? null
                                  : meal.mealType,
                              );
                              setSubNote(log?.substituteDescription || "");
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                              status === MealStatus.CHANGED
                                ? "bg-amber-500 text-white"
                                : "bg-white text-slate-600 hover:bg-amber-50 dark:bg-card dark:text-muted-foreground",
                            )}
                          >
                            <RefreshCw className="h-3 w-3" /> Changed
                          </button>
                          <button
                            type="button"
                            title="Mark this meal as skipped today"
                            onClick={() =>
                              handleMealStatus(
                                meal.mealType,
                                MealStatus.SKIPPED,
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                              status === MealStatus.SKIPPED
                                ? "bg-rose-500 text-white"
                                : "bg-white text-slate-600 hover:bg-rose-50 dark:bg-card dark:text-muted-foreground",
                            )}
                          >
                            <X className="h-3 w-3" /> Skip
                          </button>
                        </div>
                        {editingMealType === meal.mealType && (
                          <div className="mt-2 flex gap-2">
                            <Input
                              value={subNote}
                              onChange={(e) => setSubNote(e.target.value)}
                              title="Describe the meal you substituted"
                              placeholder="What did you eat instead?"
                              className="h-8 rounded-full bg-white text-xs"
                            />
                            <Button
                              size="sm"
                              className="h-8 rounded-full bg-[#4ea854] px-3 text-xs hover:bg-[#429248]"
                              onClick={async () => {
                                await handleMealStatus(
                                  meal.mealType,
                                  MealStatus.CHANGED,
                                  subNote.trim() || "Substituted meal",
                                );
                                setEditingMealType(null);
                              }}
                            >
                              Save
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">
            {/* Workout Visual Banner Card */}
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <Dumbbell className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-foreground">
                    Workout
                  </h2>
                </div>
                <Link
                  href="/client/timers"
                  title="Open HIIT, Tabata, Rest countdown & Stopwatch timers"
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
                >
                  <Timer className="h-3 w-3" /> Timers
                </Link>
              </div>

              <div className="relative mt-4 h-[155px] overflow-hidden rounded-[20px] bg-gradient-to-r from-[#1e3a6e] via-[#1c325c] to-[#0f172a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/client-workout-hero.jpg"
                  alt="Workout hero banner"
                  className="h-full w-full object-cover object-right opacity-90"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display =
                      "none";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#1e3a8a]/85 via-[#1e3a8a]/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <div className="min-w-0 text-white">
                    <p className="truncate text-xs font-medium text-white/75">
                      {workoutSub}
                    </p>
                    <p className="truncate text-xl font-extrabold tracking-tight">
                      {workoutHeadline}
                    </p>
                  </div>
                  <Link
                    href="/client/workout"
                    title={
                      workoutPlan
                        ? "Open today's workout logger"
                        : "Log a quick ad-hoc workout session"
                    }
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-slate-900 shadow-md transition-transform hover:scale-105"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {workoutPlan ? "Start" : "Quick log"}
                  </Link>
                </div>
              </div>
            </div>

            {/* Activity Card */}
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-500">
                    <Footprints className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-foreground">
                    Activity
                  </h2>
                </div>
                <Link
                  href="/client/activity"
                  title="Open full Activity page with 7-day and 30-day step charts"
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-muted-foreground"
                >
                  Charts →
                </Link>
              </div>

              {!activityLog ||
              (activityLog.steps === 0 &&
                activityLog.activeMinutes === 0 &&
                activityLog.caloriesBurned === 0) ? (
                <div className="mt-4 flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-muted/50 dark:text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
                  <span>
                    Nothing logged today. Walks, runs and classes count toward
                    calories burned.
                  </span>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  <div className="min-w-0 rounded-2xl bg-slate-50 p-2.5 dark:bg-muted/40">
                    <div className="truncate font-bold text-slate-900 dark:text-foreground">
                      {(activityLog.steps || 0).toLocaleString()}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      / {stepsGoal.toLocaleString()} steps
                    </div>
                  </div>
                  <div className="min-w-0 rounded-2xl bg-slate-50 p-2.5 dark:bg-muted/40">
                    <div className="truncate font-bold text-slate-900 dark:text-foreground">
                      {activityLog.activeMinutes || 0} min
                    </div>
                    <div className="text-[10px] text-slate-500">active</div>
                  </div>
                  <div className="min-w-0 rounded-2xl bg-slate-50 p-2.5 dark:bg-muted/40">
                    <div className="truncate font-bold text-slate-900 dark:text-foreground">
                      {activityLog.caloriesBurned || 0} kcal
                    </div>
                    <div className="text-[10px] text-slate-500">burned</div>
                  </div>
                </div>
              )}

              <button
                type="button"
                title="Log steps, distance, active minutes, or calories burned for this date"
                onClick={() => setActivityOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-border dark:bg-background dark:text-foreground"
              >
                <Plus className="h-3.5 w-3.5 text-[#4ea854]" />
                Log activity
              </button>
            </div>

            {/* Weight Quick Log Pill Card */}
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-foreground">
                    Weight
                  </h2>
                </div>
                {latestWeight && (
                  <span
                    title="Most recently recorded body weight"
                    className="text-xs font-medium text-slate-500 tabular-nums"
                  >
                    Last: {latestWeight} kg
                  </span>
                )}
              </div>

              <form
                onSubmit={handleSaveWeight}
                className="mt-4 flex items-center gap-2.5"
              >
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="350"
                  placeholder="kg"
                  title="Enter today's body weight in kilograms (e.g., 74.5)"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="h-11 flex-1 rounded-full bg-[#e6eaf0] px-4 text-center text-sm font-medium text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4ea854] dark:bg-muted dark:text-foreground"
                />
                <button
                  type="submit"
                  disabled={savingWeight}
                  title="Save your body weight entry for the selected date"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#4ea854] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#429248] disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  {savingWeight ? "..." : "Log"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Compact Secondary Row: Water, Streaks & Quick Tools, Coach Status */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Water */}
        <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
                <Droplets className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                  Water
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {waterMl} / {waterGoal} ml
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-muted">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{
                width: `${Math.min(100, (waterMl / Math.max(1, waterGoal)) * 100)}%`,
              }}
            />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              title="Subtract 250 ml from today's water total"
              onClick={() => handleWaterDelta(-250)}
              className="inline-flex min-h-[38px] items-center justify-center gap-0.5 rounded-full border border-slate-200 px-1.5 py-1.5 text-[11px] font-semibold hover:bg-slate-50 sm:text-xs dark:border-border"
            >
              <Minus className="h-3 w-3" /> 250
            </button>
            <button
              type="button"
              title="Add one glass (+250 ml) of water"
              onClick={() => handleWaterDelta(250)}
              className="inline-flex min-h-[38px] items-center justify-center gap-0.5 rounded-full bg-sky-500 px-1.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-600 sm:text-xs"
            >
              <Plus className="h-3 w-3" /> 250ml
            </button>
            <button
              type="button"
              title="Add one bottle (+500 ml) of water"
              onClick={() => handleWaterDelta(500)}
              className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-sky-50 px-1.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100 sm:text-xs"
            >
              +500ml
            </button>
          </div>
        </div>

        {/* Streaks & Quick Links */}
        <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                Streaks
              </div>
              <div className="text-xs text-slate-500">
                Keep your momentum going
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            <div
              title="Consecutive days with a completed workout"
              className="rounded-xl bg-slate-50 p-2 dark:bg-muted/40"
            >
              <div className="font-bold text-slate-900 dark:text-foreground">
                {streaks?.workout.current ?? 0}d
              </div>
              <div className="text-[10px] text-slate-500">Workout</div>
            </div>
            <div
              title="Consecutive days hitting your water goal"
              className="rounded-xl bg-slate-50 p-2 dark:bg-muted/40"
            >
              <div className="font-bold text-slate-900 dark:text-foreground">
                {streaks?.water.current ?? 0}d
              </div>
              <div className="text-[10px] text-slate-500">Water</div>
            </div>
            <div
              title="Consecutive days hitting your daily steps goal"
              className="rounded-xl bg-slate-50 p-2 dark:bg-muted/40"
            >
              <div className="font-bold text-slate-900 dark:text-foreground">
                {streaks?.steps.current ?? 0}d
              </div>
              <div className="text-[10px] text-slate-500">Steps</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Link
              href="/client/classes"
              title="Browse guided video & live classes"
              className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
            >
              Classes
            </Link>
            <Link
              href="/client/recipes"
              title="Browse healthy recipes & log in one click"
              className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
            >
              Recipes
            </Link>
            <Link
              href="/client/plans"
              title="Browse starter programs & manage personal plans"
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground"
            >
              <Sparkles className="h-3 w-3" /> Programs
            </Link>
          </div>
        </div>

        {/* Coach / Self-Guided Mode */}
        <div className="flex flex-col justify-between rounded-[24px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#3e9447]">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-foreground">
                {hasTrainer ? profile.trainerId.name : "Self-Guided Mode"}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {hasTrainer
                  ? "Connected with your coach. Both your coach plan and personal plans are supported."
                  : "Managing on your own. All your plans, PRs & logs stay intact if you add a coach later."}
              </p>
            </div>
          </div>
          {hasTrainer ? (
            <Link
              href="/client/messages"
              title="Open direct messages with your coach"
              className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-slate-200 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-border dark:text-foreground"
            >
              Message Coach
            </Link>
          ) : (
            <button
              type="button"
              disabled
              title="Marketplace search to hire a trainer is coming soon"
              className="mt-4 w-full rounded-full border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-400"
            >
              Find a Coach (Coming Soon)
            </button>
          )}
        </div>
      </div>

      {/* Inline Food Picker Modal */}
      <FoodPickerModal
        open={foodPickerOpen}
        onOpenChange={setFoodPickerOpen}
        foods={foods}
        mode="self"
        onFoodsSelected={handleFoodsLogged}
        onFoodCreated={(created) => setFoods((prev) => [created, ...prev])}
      />

      {/* Inline Barcode Scanner Modal */}
      <BarcodeScannerModal
        open={barcodeOpen}
        onOpenChange={setBarcodeOpen}
        date={selectedDate}
        onLogged={loadDay}
      />

      {/* Inline Quick Activity Log Modal */}
      <Dialog open={activityOpen} onOpenChange={setActivityOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Log Activity ({headingLabel})</DialogTitle>
            <DialogDescription>
              Walks, runs, sports, and classes count toward your daily movement
              goals and streaks.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveActivity} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Steps</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="8500"
                  title="Total steps walked or run today"
                  value={actSteps}
                  onChange={(e) => setActSteps(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Distance (km)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="6.0"
                  title="Approximate distance covered in kilometers"
                  value={actDistance}
                  onChange={(e) => setActDistance(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Calories Burned</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="320"
                  title="Estimated active calories burned today"
                  value={actCalories}
                  onChange={(e) => setActCalories(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Active Minutes</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="45"
                  title="Minutes spent in moderate or vigorous movement"
                  value={actMinutes}
                  onChange={(e) => setActMinutes(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActivityOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingActivity}
                className="rounded-full bg-[#4ea854] hover:bg-[#429248]"
              >
                {savingActivity ? "Saving..." : "Save Activity"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
