import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Flame,
  Droplets,
  Dumbbell,
  Footprints,
  Play,
  Check,
  X,
  RefreshCw,
  Plus,
  Scale,
  ChevronRight,
  UserCircle,
  LayoutList,
  Timer,
} from 'lucide-react-native';
import { MealStatus } from '@fitpro/constants';
import type {
  ActivityLog,
  ClientGoal,
  DietPlan,
  MealLog,
  StreakSummary,
  WorkoutLog,
  WorkoutPlan,
} from '@fitpro/shared-types';
import {
  Screen,
  Card,
  Badge,
  Button,
  SheetModal,
  Input,
  SectionHeader,
  Skeleton,
} from '../../src/components/ui';
import { FadeInUp, PulseView, ScalePress } from '../../src/components/ui/Motion';
import {
  DarkPhotoScrim,
  UpwardBrandMark,
  SubtleHeaderPattern,
  VectorBowlArt,
} from '../../src/components/visuals/VectorArt';
import { GradientBackdrop, ProgressRing } from '../../src/components/charts/SvgCharts';
import { emeraldTheme, shadowCard, shadowHero, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import {
  getMealFallbackSource,
  getWorkoutHeroSource,
  resolveImageSource,
} from '../../src/lib/localMedia';
import {
  formatFriendlyDate,
  getDateStrip,
  getGreeting,
  getIsoWeekday,
  toISODate,
} from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

export default function ClientTodayScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const currentUser = useAppStore((s) => s.currentUser);
  const healthProfile = useAppStore((s) => s.healthProfile);
  const activePlanSource = useAppStore((s) => s.activePlanSource);
  const setActivePlanSource = useAppStore((s) => s.setActivePlanSource);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedDate, setSelectedDate] = useState(toISODate());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [workoutData, setWorkoutData] = useState<{
    plan: WorkoutPlan | null;
    coachPlan?: WorkoutPlan | null;
    personalPlan?: WorkoutPlan | null;
    todayLog: WorkoutLog | null;
  } | null>(null);
  const [dietData, setDietData] = useState<{
    plan: DietPlan | null;
    coachPlan?: DietPlan | null;
    personalPlan?: DietPlan | null;
    todayLogs: MealLog[];
    totalWaterMl: number;
  } | null>(null);
  const [goals, setGoals] = useState<ClientGoal | null>(null);
  const [streaks, setStreaks] = useState<StreakSummary | null>(null);
  const [activity, setActivity] = useState<ActivityLog | null>(null);
  const [latestWeight, setLatestWeight] = useState<number | null>(null);

  const [weightSheetOpen, setWeightSheetOpen] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);
  const [waterBusy, setWaterBusy] = useState(false);

  const dateStrip = useMemo(() => getDateStrip(selectedDate, 2, 2), [selectedDate]);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [wRes, dRes, gRes, sRes, aRes, pRes] = await Promise.allSettled([
          api.getTodayWorkout(selectedDate, activePlanSource),
          api.getTodayDiet(selectedDate, activePlanSource),
          api.getMyGoals(),
          api.getMyStreaks(),
          api.getActivityLogs(selectedDate, selectedDate),
          api.getMyProgress(),
        ]);
        if (wRes.status === 'fulfilled') setWorkoutData(wRes.value.data);
        if (dRes.status === 'fulfilled') setDietData(dRes.value.data);
        if (gRes.status === 'fulfilled') setGoals(gRes.value.data);
        if (sRes.status === 'fulfilled') setStreaks(sRes.value.data);
        if (aRes.status === 'fulfilled') setActivity(aRes.value.data?.[0] || null);
        if (pRes.status === 'fulfilled') {
          const entries = pRes.value.data?.entries || [];
          const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
          setLatestWeight(sorted[0]?.weightKg ?? null);
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activePlanSource, api, selectedDate, showToast]
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const hasCoachPlan = Boolean(
    workoutData?.coachPlan || dietData?.coachPlan || healthProfile?.trainerId
  );
  const firstName = (currentUser?.name || 'Athlete').split(/\s+/)[0];

  const totals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    for (const log of dietData?.todayLogs || []) {
      if (log.mealType === 'water') continue;
      calories += Number(log.totalCalories || 0);
      protein += Number(log.totalProtein || 0);
      carbs += Number(log.totalCarbs || 0);
      fat += Number(log.totalFat || 0);
    }
    return { calories, protein, carbs, fat };
  }, [dietData?.todayLogs]);

  const targetCalories = Math.round(
    goals?.dailyCalories || dietData?.plan?.targetCalories || dietData?.plan?.totalCalories || 1850
  );
  const targetProtein = Math.round(
    goals?.dailyProteinG || dietData?.plan?.targetProteinG || dietData?.plan?.totalProtein || 130
  );
  const targetCarbs = Math.round(dietData?.plan?.totalCarbs || (targetCalories * 0.45) / 4);
  const targetFat = Math.round(dietData?.plan?.totalFat || (targetCalories * 0.25) / 9);
  const waterGoal = goals?.dailyWaterMl || dietData?.plan?.waterGoalMl || 2500;
  const waterMl = dietData?.totalWaterMl || 0;
  const stepsGoal = goals?.dailySteps || 8000;
  const stepsCount = activity?.steps || 0;
  const stepsPct = Math.min(100, Math.round((stepsCount / Math.max(1, stepsGoal)) * 100));

  const caloriesLeft = Math.max(0, Math.round(targetCalories - totals.calories));
  const proteinLeft = Math.max(0, Math.round(targetProtein - totals.protein));

  const todayWorkoutDay = useMemo(() => {
    const plan = workoutData?.plan;
    if (!plan?.days?.length) return null;
    const wd = getIsoWeekday(selectedDate);
    return plan.days.find((d) => d.dayOfWeek === wd) || plan.days[0];
  }, [workoutData?.plan, selectedDate]);

  const plannedMeals = useMemo(() => {
    const plan = dietData?.plan;
    if (!plan) return [];
    const wd = getIsoWeekday(selectedDate);
    const dayObj = plan.days?.find((d) => d.dayOfWeek === wd);
    return dayObj?.meals || plan.meals || [];
  }, [dietData?.plan, selectedDate]);

  const logWater = async (deltaMl: number) => {
    if (waterBusy) return;
    setWaterBusy(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await api.setDailyWater(selectedDate, deltaMl);
      setDietData((prev) => (prev ? { ...prev, totalWaterMl: res.data.totalWaterMl } : prev));
      showToast(`+${deltaMl} ml logged`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setWaterBusy(false);
    }
  };

  const quickMealStatus = async (mealType: string, status: MealStatus) => {
    void Haptics.selectionAsync();
    try {
      await api.logMeal({ date: selectedDate, mealType, status });
      showToast(`${mealType[0].toUpperCase()}${mealType.slice(1)} marked ${status}`);
      void loadAll(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveWeight = async () => {
    const val = Number(weightInput);
    if (!val || val < 20 || val > 350) {
      showToast('Enter a valid weight in kg.', 'error');
      return;
    }
    setSavingWeight(true);
    try {
      await api.logProgress({ date: selectedDate, weightKg: val });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLatestWeight(val);
      setWeightSheetOpen(false);
      setWeightInput('');
      showToast(`Weight logged: ${val} kg`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingWeight(false);
    }
  };

  const workoutDone = workoutData?.todayLog?.status === 'completed';
  const isRestDay = Boolean(todayWorkoutDay?.isRestDay);

  return (
    <Screen
      theme={emeraldTheme}
      hasFloatingTabBar
      refreshing={refreshing}
      onRefresh={() => loadAll(true)}
    >
      {/* Subtle geometric background rings behind header */}
      <View style={styles.headerDecor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.1} />
      </View>

      {/* Brand Header */}
      <FadeInUp delay={0}>
        <View style={styles.brandRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <UpwardBrandMark size={30} />
            <Text style={styles.brandLabel}>Upward</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => router.push('/(client-stack)/my-plans')}
              style={[styles.iconCircle, shadowCard as ViewStyle]}
            >
              <LayoutList size={18} color={emeraldTheme.ink} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/(client-stack)/profile')}
              style={[styles.iconCircle, shadowCard as ViewStyle]}
            >
              <UserCircle size={20} color={emeraldTheme.ink} />
            </TouchableOpacity>
          </View>
        </View>
      </FadeInUp>

      {/* Heading + Source Switcher */}
      <FadeInUp delay={45}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>{formatFriendlyDate(selectedDate)}</Text>
            <Text style={styles.greetingSub}>
              {getGreeting()}, {firstName}
            </Text>
          </View>
          {hasCoachPlan ? (
            <View style={styles.sourceSwitch}>
              {(['trainer', 'self'] as const).map((src) => {
                const active = activePlanSource === src;
                return (
                  <TouchableOpacity
                    key={src}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setActivePlanSource(src);
                    }}
                    style={[styles.sourceBtn, active && styles.sourceBtnActive]}
                  >
                    <Text style={[styles.sourceText, active && styles.sourceTextActive]}>
                      {src === 'trainer' ? 'Coach Plan' : 'My Plans'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}
        </View>
      </FadeInUp>

      {/* Floating White 5-Day Date Strip */}
      <FadeInUp delay={90}>
        <View style={[styles.dateStripShell, shadowCard as ViewStyle]}>
          {dateStrip.map((d) => (
            <TouchableOpacity
              key={d.iso}
              onPress={() => {
                void Haptics.selectionAsync();
                setSelectedDate(d.iso);
              }}
              style={[styles.dateItem, d.isSelected && { backgroundColor: emeraldTheme.frame }]}
            >
              <Text style={[styles.dateDow, d.isSelected && { color: 'rgba(255,255,255,0.75)' }]}>
                {d.dayShort.toUpperCase()}
              </Text>
              <Text style={[styles.dateNum, tabularNums, d.isSelected && { color: '#FFFFFF' }]}>
                {d.dayNum}
              </Text>
              {d.isToday && !d.isSelected ? <View style={styles.todayDot} /> : null}
            </TouchableOpacity>
          ))}
        </View>
      </FadeInUp>

      {loading ? (
        <PulseView style={{ gap: 14, marginTop: 14 }}>
          <Skeleton height={232} radius={26} />
          <Skeleton height={164} radius={24} />
          <Skeleton height={102} radius={24} />
        </PulseView>
      ) : (
        <>
          {/* SIGNATURE EMERALD GRADIENT HERO CARD */}
          <FadeInUp delay={140}>
            <ScalePress onPress={() => router.push('/(client)/diet')}>
              <View style={[styles.heroCard, shadowHero as ViewStyle]}>
                <GradientBackdrop
                  startColor={emeraldTheme.gradientStart}
                  midColor={emeraldTheme.gradientMid}
                  endColor={emeraldTheme.gradientEnd}
                  borderRadius={26}
                />

                <View style={styles.heroTopRow}>
                  <View style={[styles.ringBubble, shadowCard as ViewStyle]}>
                    <ProgressRing
                      size={124}
                      strokeWidth={9.5}
                      progress={targetCalories > 0 ? totals.calories / targetCalories : 0}
                      color={emeraldTheme.primary}
                      trackColor="#E6ECE8"
                      centerValue={caloriesLeft.toLocaleString()}
                      centerLabel={totals.calories > targetCalories ? 'over goal' : 'calories left'}
                      textColor={emeraldTheme.ink}
                      mutedColor={emeraldTheme.inkMuted}
                    />
                  </View>

                  <View style={styles.heroPillsCol}>
                    <View style={styles.heroWhitePill}>
                      <Text style={styles.heroPillLabel}>Goal</Text>
                      <Text style={[styles.heroPillValue, tabularNums]}>
                        {targetCalories.toLocaleString()}
                      </Text>
                    </View>
                    <View style={styles.heroWhitePill}>
                      <Text style={styles.heroPillLabel}>Eaten</Text>
                      <Text style={[styles.heroPillValue, tabularNums]}>
                        {Math.round(totals.calories).toLocaleString()}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.macroCardsRow}>
                  <View style={styles.innerMacroCard}>
                    <View style={styles.macroDotRow}>
                      <View style={[styles.macroDot, { backgroundColor: emeraldTheme.macroProtein }]} />
                      <Text style={styles.macroName}>Protein</Text>
                    </View>
                    <Text style={[styles.macroVal, tabularNums]}>
                      {Math.round(totals.protein)}
                      <Text style={styles.macroDenom}>/{targetProtein}g</Text>
                    </Text>
                    <View style={styles.macroTrack}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            backgroundColor: emeraldTheme.macroProtein,
                            width: `${Math.min(100, Math.round((totals.protein / Math.max(1, targetProtein)) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroFoot}>
                      {proteinLeft > 0 ? `${proteinLeft}g left` : 'Goal hit!'}
                    </Text>
                  </View>

                  <View style={styles.innerMacroCard}>
                    <View style={styles.macroDotRow}>
                      <View style={[styles.macroDot, { backgroundColor: emeraldTheme.macroFat }]} />
                      <Text style={styles.macroName}>Fat</Text>
                    </View>
                    <Text style={[styles.macroVal, tabularNums]}>
                      {Math.round(totals.fat)}
                      <Text style={styles.macroDenom}>g</Text>
                    </Text>
                    <View style={styles.macroTrack}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            backgroundColor: emeraldTheme.macroFat,
                            width: `${Math.min(100, Math.round((totals.fat / Math.max(1, targetFat)) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroFoot}>Goal {targetFat}g</Text>
                  </View>

                  <View style={styles.innerMacroCard}>
                    <View style={styles.macroDotRow}>
                      <View style={[styles.macroDot, { backgroundColor: emeraldTheme.macroCarbs }]} />
                      <Text style={styles.macroName}>Carbs</Text>
                    </View>
                    <Text style={[styles.macroVal, tabularNums]}>
                      {Math.round(totals.carbs)}
                      <Text style={styles.macroDenom}>g</Text>
                    </Text>
                    <View style={styles.macroTrack}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            backgroundColor: emeraldTheme.macroCarbs,
                            width: `${Math.min(100, Math.round((totals.carbs / Math.max(1, targetCarbs)) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroFoot}>Goal {targetCarbs}g</Text>
                  </View>
                </View>
              </View>
            </ScalePress>
          </FadeInUp>

          {/* REAL PHOTO-BACKED WORKOUT HERO CARD */}
          <FadeInUp delay={200}>
            <ScalePress
              onPress={() =>
                todayWorkoutDay && !isRestDay
                  ? router.push(`/(client-stack)/workout-active?date=${selectedDate}`)
                  : router.push('/(client)/workout')
              }
            >
              <View style={[styles.workoutHero, shadowHero as ViewStyle]}>
                <Image
                  source={getWorkoutHeroSource(isRestDay, false)}
                  style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
                  resizeMode="cover"
                />
                <DarkPhotoScrim borderRadius={24} />

                <View style={styles.workoutHeroTop}>
                  <Badge
                    label={
                      workoutDone
                        ? 'Completed'
                        : isRestDay
                          ? 'Rest Day'
                          : `Today’s Workout${todayWorkoutDay?.dayOfWeek ? ` · Day ${todayWorkoutDay.dayOfWeek}` : ''}`
                    }
                    tone={workoutDone ? 'success' : 'accent'}
                    theme={emeraldTheme}
                    icon={
                      workoutDone ? (
                        <Check size={12} color={emeraldTheme.success} />
                      ) : (
                        <Dumbbell size={12} color={emeraldTheme.accent} />
                      )
                    }
                  />
                  <TouchableOpacity
                    onPress={() => router.push('/(client-stack)/timer')}
                    style={styles.timerChip}
                  >
                    <Timer size={13} color="#FFFFFF" />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Timer</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.workoutTitle}>
                  {workoutData?.plan
                    ? isRestDay
                      ? 'Active Recovery & Steps'
                      : todayWorkoutDay?.dayName || workoutData.plan.name
                    : 'Start Your First Routine'}
                </Text>
                <Text style={styles.workoutSub}>
                  {workoutData?.plan
                    ? isRestDay
                      ? 'Hydration, light mobility, and hitting your daily steps.'
                      : `${todayWorkoutDay?.exercises?.length || 0} exercises · ${workoutData.plan.name}`
                    : 'Pick a starter program or build your own multi-day split.'}
                </Text>

                <View style={styles.workoutPlayPill}>
                  <Play size={14} color={emeraldTheme.frame} fill={emeraldTheme.frame} />
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: emeraldTheme.frame }}>
                    {workoutData?.plan
                      ? workoutDone
                        ? 'View / Re-log'
                        : isRestDay
                          ? 'Open Workout Tab'
                          : 'Start Workout'
                      : 'Choose Plan'}
                  </Text>
                </View>
              </View>
            </ScalePress>
          </FadeInUp>

          {/* Streak Banner */}
          {(streaks?.workout.current || 0) > 0 || (streaks?.nutrition.current || 0) > 0 ? (
            <FadeInUp delay={240}>
              <View style={styles.streakBanner}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Flame size={18} color={emeraldTheme.streak} />
                  <Text style={styles.streakText}>
                    {streaks?.workout.current || 0}d workout streak · {streaks?.nutrition.current || 0}d nutrition
                  </Text>
                </View>
                <Badge
                  label={`${streaks?.workout.weeklyCompleted || 0}/${streaks?.workout.weeklyTarget || 4} wk`}
                  tone="warning"
                  theme={emeraldTheme}
                />
              </View>
            </FadeInUp>
          ) : null}

          {/* Water Intake Card */}
          <FadeInUp delay={280}>
            <Card theme={emeraldTheme} style={{ marginTop: 14 }}>
              <View style={styles.waterHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={styles.waterIconWrap}>
                    <Droplets size={18} color={emeraldTheme.water} />
                  </View>
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>
                      Water Intake
                    </Text>
                    <Text
                      style={[
                        { fontSize: 13, color: emeraldTheme.inkMuted, fontWeight: '600', marginTop: 1 },
                        tabularNums,
                      ]}
                    >
                      <Text style={{ color: emeraldTheme.ink, fontWeight: '800' }}>
                        {waterMl.toLocaleString()}
                      </Text>{' '}
                      / {waterGoal.toLocaleString()} ml
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => logWater(250)}
                    style={styles.waterBtn}
                    disabled={waterBusy}
                  >
                    <Text style={[styles.waterBtnText, tabularNums]}>+250</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => logWater(500)}
                    style={[styles.waterBtn, { backgroundColor: emeraldTheme.water }]}
                    disabled={waterBusy}
                  >
                    <Text style={[styles.waterBtnText, tabularNums, { color: '#FFFFFF' }]}>+500</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.waterTrack}>
                <View
                  style={[
                    styles.waterFill,
                    {
                      width: `${Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100))}%`,
                    },
                  ]}
                />
              </View>
            </Card>
          </FadeInUp>

          {/* Weight & Activity Bento Row */}
          <FadeInUp delay={320}>
            <View style={styles.quickGrid}>
              <Card
                theme={emeraldTheme}
                style={{ flex: 1, padding: 15 }}
                onPress={() => setWeightSheetOpen(true)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <View style={[styles.quickIcon, { backgroundColor: emeraldTheme.primarySoft }]}>
                    <Scale size={16} color={emeraldTheme.primaryDark} />
                  </View>
                  <Text style={styles.quickLabel}>Log Weight</Text>
                </View>
                <Text style={[styles.quickBig, tabularNums]}>
                  {latestWeight !== null ? `${latestWeight}` : '--'}
                  <Text style={styles.quickUnit}> kg</Text>
                </Text>
                <Text style={styles.quickSub}>Tap to update</Text>
              </Card>

              <Card
                theme={emeraldTheme}
                style={{ flex: 1, padding: 15 }}
                onPress={() => router.push('/(client-stack)/activity')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <View style={[styles.quickIcon, { backgroundColor: '#FEF3C7' }]}>
                    <Footprints size={16} color={emeraldTheme.warning} />
                  </View>
                  <Text style={styles.quickLabel}>Activity</Text>
                </View>
                <Text style={[styles.quickBig, tabularNums]}>
                  {stepsCount.toLocaleString()}
                  <Text style={styles.quickUnit}> steps</Text>
                </Text>
                <View style={styles.stepMiniTrack}>
                  <View style={[styles.stepMiniFill, { width: `${stepsPct}%` }]} />
                </View>
                <Text style={styles.quickSub}>
                  {stepsPct}% of {stepsGoal.toLocaleString()}
                </Text>
              </Card>
            </View>
          </FadeInUp>

          {/* Planned Meals Quick Check */}
          <FadeInUp delay={360}>
            <SectionHeader
              title="Today’s Meals"
              actionLabel="Open Diet"
              onAction={() => router.push('/(client)/diet')}
              theme={emeraldTheme}
            />

            {plannedMeals.length === 0 ? (
              <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 22 }}>
                <VectorBowlArt size={78} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink, marginTop: 10 }}>
                  No meal plan active yet
                </Text>
                <Text style={{ fontSize: 12.5, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 4, maxWidth: 260 }}>
                  Log individual Indian foods anytime or build your own multi-day diet plan.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <Button
                    label="Log Food"
                    size="sm"
                    fullWidth={false}
                    icon={<Plus size={14} color="#FFFFFF" />}
                    onPress={() =>
                      router.push(
                        `/(client-stack)/diet-log-food?date=${selectedDate}&mealType=breakfast`
                      )
                    }
                  />
                  <Button
                    label="My Plans"
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => router.push('/(client-stack)/my-plans?tab=diet')}
                  />
                </View>
              </Card>
            ) : (
              <View style={{ gap: 10 }}>
                {plannedMeals.map((meal) => {
                  const log = (dietData?.todayLogs || []).find((l) => l.mealType === meal.mealType);
                  const mealCals = meal.items.reduce(
                    (sum, i) => sum + Number(i.cachedCalories || 0),
                    0
                  );
                  const itemImg = resolveImageSource(
                    meal.items.find((i) => i.food?.imageUrl)?.food?.imageUrl
                  );
                  const thumbSource = itemImg || getMealFallbackSource(meal.mealType);

                  return (
                    <Card key={meal.mealType} theme={emeraldTheme} style={{ padding: 13 }}>
                      <View style={styles.mealTopRow}>
                        <Image source={thumbSource} style={styles.mealThumb} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14.5, fontWeight: '800', color: emeraldTheme.ink }}>
                            {meal.mealName || meal.mealType}
                          </Text>
                          <Text
                            style={[
                              { fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2, fontWeight: '600' },
                              tabularNums,
                            ]}
                          >
                            {Math.round(mealCals)} kcal · {meal.items.length} item
                            {meal.items.length === 1 ? '' : 's'}
                          </Text>
                          <View style={styles.mealActionRow}>
                            <TouchableOpacity
                              onPress={() => quickMealStatus(meal.mealType, MealStatus.EATEN)}
                              style={[
                                styles.mealPill,
                                log?.status === MealStatus.EATEN && {
                                  backgroundColor: emeraldTheme.primarySoft,
                                  borderColor: emeraldTheme.primary,
                                },
                              ]}
                            >
                              <Check
                                size={12}
                                color={
                                  log?.status === MealStatus.EATEN
                                    ? emeraldTheme.primaryDark
                                    : emeraldTheme.inkSecondary
                                }
                              />
                              <Text
                                style={[
                                  styles.mealPillText,
                                  log?.status === MealStatus.EATEN && {
                                    color: emeraldTheme.primaryDark,
                                  },
                                ]}
                              >
                                Eaten
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() =>
                                router.push(
                                  `/(client-stack)/diet-log-food?date=${selectedDate}&mealType=${meal.mealType}`
                                )
                              }
                              style={[
                                styles.mealPill,
                                log?.status === MealStatus.CHANGED && {
                                  backgroundColor: emeraldTheme.warningSoft,
                                  borderColor: emeraldTheme.warning,
                                },
                              ]}
                            >
                              <RefreshCw
                                size={11}
                                color={
                                  log?.status === MealStatus.CHANGED
                                    ? emeraldTheme.warning
                                    : emeraldTheme.inkSecondary
                                }
                              />
                              <Text
                                style={[
                                  styles.mealPillText,
                                  log?.status === MealStatus.CHANGED && {
                                    color: emeraldTheme.warning,
                                  },
                                ]}
                              >
                                Swap
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => quickMealStatus(meal.mealType, MealStatus.SKIPPED)}
                              style={[
                                styles.mealPill,
                                log?.status === MealStatus.SKIPPED && {
                                  backgroundColor: emeraldTheme.dangerSoft,
                                  borderColor: emeraldTheme.danger,
                                },
                              ]}
                            >
                              <X
                                size={12}
                                color={
                                  log?.status === MealStatus.SKIPPED
                                    ? emeraldTheme.danger
                                    : emeraldTheme.inkSecondary
                                }
                              />
                              <Text
                                style={[
                                  styles.mealPillText,
                                  log?.status === MealStatus.SKIPPED && {
                                    color: emeraldTheme.danger,
                                  },
                                ]}
                              >
                                Skip
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}

            {/* Weekly Check-in Banner */}
            <Card
              theme={emeraldTheme}
              tinted
              style={{
                marginTop: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
              onPress={() => router.push('/(client-stack)/check-in')}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>
                  Weekly Check-in
                </Text>
                <Text style={{ fontSize: 12, color: emeraldTheme.inkSecondary, marginTop: 2 }}>
                  Log energy, sleep, stress & read coach feedback
                </Text>
              </View>
              <ChevronRight size={20} color={emeraldTheme.primaryDark} />
            </Card>
          </FadeInUp>
        </>
      )}

      <SheetModal
        visible={weightSheetOpen}
        onClose={() => setWeightSheetOpen(false)}
        title="Log body weight"
        subtitle={`Recording for ${formatFriendlyDate(selectedDate)}`}
        theme={emeraldTheme}
      >
        <Input
          label="Weight (kg)"
          placeholder="70.5"
          keyboardType="decimal-pad"
          value={weightInput}
          onChangeText={setWeightInput}
          autoFocus
          theme={emeraldTheme}
        />
        <Button label="Save Weight" onPress={handleSaveWeight} loading={savingWeight} size="lg" />
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerDecor: {
    position: 'absolute',
    top: -12,
    left: -16,
    right: -16,
    height: 190,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  brandLabel: { fontSize: 17, fontWeight: '900', color: '#101828', letterSpacing: -0.4 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  pageTitle: { fontSize: 30, fontWeight: '800', color: '#101828', letterSpacing: -0.7 },
  greetingSub: { fontSize: 13, fontWeight: '600', color: '#667085', marginTop: 1 },
  sourceSwitch: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    padding: 3,
  },
  sourceBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999 },
  sourceBtnActive: { backgroundColor: '#FFFFFF' },
  sourceText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  sourceTextActive: { color: '#101828' },
  dateStripShell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 5,
    marginTop: 14,
  },
  dateItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 999 },
  dateDow: { fontSize: 9.5, fontWeight: '700', color: '#64748B', letterSpacing: 0.4 },
  dateNum: { fontSize: 15, fontWeight: '800', color: '#101828', marginTop: 1 },
  todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#4EA854', marginTop: 2 },
  heroCard: {
    borderRadius: 26,
    padding: 16,
    marginTop: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  ringBubble: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPillsCol: { flex: 1, gap: 10 },
  heroWhitePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  heroPillLabel: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  heroPillValue: { fontSize: 15, fontWeight: '800', color: '#101828' },
  macroCardsRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  innerMacroCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 10 },
  macroDotRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  macroDot: { width: 7, height: 7, borderRadius: 3.5 },
  macroName: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  macroVal: { fontSize: 16, fontWeight: '800', color: '#101828', marginTop: 4 },
  macroDenom: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  macroTrack: { height: 4.5, borderRadius: 3, backgroundColor: '#EEF2F6', marginTop: 6, overflow: 'hidden' },
  macroFill: { height: 4.5, borderRadius: 3 },
  macroFoot: { fontSize: 10, fontWeight: '600', color: '#64748B', marginTop: 4 },
  workoutHero: {
    borderRadius: 24,
    padding: 18,
    marginTop: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#101828',
  },
  workoutHeroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  workoutTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 18, letterSpacing: -0.4 },
  workoutSub: { fontSize: 13, color: '#E2E8F0', marginTop: 4, lineHeight: 18 },
  workoutPlayPill: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 14,
  },
  streakText: { fontSize: 13, fontWeight: '700', color: '#9A3412' },
  waterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  waterIconWrap: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#E0F2FE', alignItems: 'center', justifyContent: 'center' },
  waterBtn: { backgroundColor: '#E0F2FE', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  waterBtnText: { fontSize: 12, fontWeight: '800', color: '#0369A1' },
  waterTrack: { height: 8, borderRadius: 4, backgroundColor: '#E0F2FE', overflow: 'hidden', marginTop: 12 },
  waterFill: { height: 8, borderRadius: 4, backgroundColor: '#0284C7' },
  quickGrid: { flexDirection: 'row', gap: 12, marginTop: 14 },
  quickIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '800', color: '#101828' },
  quickBig: { fontSize: 22, fontWeight: '800', color: '#101828', marginTop: 10, letterSpacing: -0.4 },
  quickUnit: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  quickSub: { fontSize: 11, color: '#64748B', marginTop: 4, fontWeight: '600' },
  stepMiniTrack: { height: 5, borderRadius: 3, backgroundColor: '#FEF3C7', overflow: 'hidden', marginTop: 6 },
  stepMiniFill: { height: 5, borderRadius: 3, backgroundColor: '#F59E0B' },
  mealTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mealThumb: { width: 66, height: 66, borderRadius: 16, backgroundColor: '#EFF4F2' },
  mealActionRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  mealPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  mealPillText: { fontSize: 11.5, fontWeight: '700', color: '#344054' },
});
