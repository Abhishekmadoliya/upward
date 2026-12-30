import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ScanBarcode,
  Plus,
  ChefHat,
  Layers,
  Check,
  X,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import { MealStatus } from '@fitpro/constants';
import type { ClientGoal, DietPlan, MealLog } from '@fitpro/shared-types';
import { Screen, Card, SectionHeader, Skeleton } from '../../src/components/ui';
import { FadeInUp, PulseView, ScalePress } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { MacroDonutRing, MacroBar } from '../../src/components/charts/SvgCharts';
import { emeraldTheme, shadowCard, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getMealFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { formatFriendlyDate, getDateStrip, getIsoWeekday, normalizeId, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

const MEAL_SLOTS: { key: 'breakfast' | 'lunch' | 'snacks' | 'dinner'; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'snacks', label: 'Snacks' },
  { key: 'dinner', label: 'Dinner' },
];

export default function ClientDietTab() {
  const router = useRouter();
  const api = useMobileApiClient();
  const activePlanSource = useAppStore((s) => s.activePlanSource);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedDate, setSelectedDate] = useState(toISODate());
  const [unitMode, setUnitMode] = useState<'g' | '%' | 'cals'>('g');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [goals, setGoals] = useState<ClientGoal | null>(null);

  const dateStrip = useMemo(() => getDateStrip(selectedDate, 2, 2), [selectedDate]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [dRes, gRes] = await Promise.allSettled([
          api.getTodayDiet(selectedDate, activePlanSource),
          api.getMyGoals(),
        ]);
        if (dRes.status === 'fulfilled') {
          setPlan(dRes.value.data.plan);
          setLogs(dRes.value.data.todayLogs || []);
        }
        if (gRes.status === 'fulfilled') setGoals(gRes.value.data);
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
    void load();
  }, [load]);

  const totals = useMemo(() => {
    let calories = 0, protein = 0, carbs = 0, fat = 0;
    for (const l of logs) {
      if (l.mealType === 'water') continue;
      calories += Number(l.totalCalories || 0);
      protein += Number(l.totalProtein || 0);
      carbs += Number(l.totalCarbs || 0);
      fat += Number(l.totalFat || 0);
    }
    return { calories, protein, carbs, fat };
  }, [logs]);

  const targetCalories = Math.round(goals?.dailyCalories || plan?.targetCalories || plan?.totalCalories || 1850);
  const targetProtein = Math.round(goals?.dailyProteinG || plan?.targetProteinG || plan?.totalProtein || 130);
  const targetCarbs = Math.round(plan?.totalCarbs || (targetCalories * 0.45) / 4);
  const targetFat = Math.round(plan?.totalFat || (targetCalories * 0.25) / 9);
  const macroTotalCals = Math.max(1, totals.protein * 4 + totals.carbs * 4 + totals.fat * 9);

  const fmtMacro = (val: number, tgt: number, kcalPerG: number) => {
    if (unitMode === 'cals') return { v: `${Math.round(val * kcalPerG)}`, t: `${Math.round(tgt * kcalPerG)} cal` };
    if (unitMode === '%') return { v: `${Math.round(((val * kcalPerG) / macroTotalCals) * 100)}%`, t: 'share' };
    return { v: `${Math.round(val)}`, t: `${tgt}g` };
  };

  const plannedMeals = useMemo(() => {
    if (!plan) return [];
    const wd = getIsoWeekday(selectedDate);
    const dayObj = plan.days?.find((d) => d.dayOfWeek === wd);
    return dayObj?.meals || plan.meals || [];
  }, [plan, selectedDate]);

  const markMeal = async (mealType: string, status: MealStatus) => {
    void Haptics.selectionAsync();
    try {
      await api.logMeal({ date: selectedDate, mealType, status });
      void load(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const removeItem = async (mealLogId: string, itemId: string) => {
    try {
      await api.removeLoggedFoodItem(mealLogId, itemId);
      showToast('Food removed');
      void load(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const pFmt = fmtMacro(totals.protein, targetProtein, 4);
  const cFmt = fmtMacro(totals.carbs, targetCarbs, 4);
  const fFmt = fmtMacro(totals.fat, targetFat, 9);

  return (
    <Screen
      theme={emeraldTheme}
      hasFloatingTabBar
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <View style={styles.headerDecor} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>

      <FadeInUp delay={0}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Diet</Text>
            <Text style={styles.subtitle}>
              {formatFriendlyDate(selectedDate)} · {plan?.name || 'Flexible logging'}
            </Text>
          </View>
          <ScalePress onPress={() => router.push(`/(client-stack)/diet-barcode?date=${selectedDate}`)}>
            <View style={styles.scanBtn}>
              <ScanBarcode size={20} color="#FFFFFF" />
            </View>
          </ScalePress>
        </View>
      </FadeInUp>

      <FadeInUp delay={50}>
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
            </TouchableOpacity>
          ))}
        </View>
      </FadeInUp>

      <FadeInUp delay={90}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 14 }}
        >
          {[
            { label: 'Scan Barcode', icon: ScanBarcode, route: `/(client-stack)/diet-barcode?date=${selectedDate}`, bg: '#E0F2FE', color: '#0284C7' },
            { label: 'Recipes', icon: ChefHat, route: `/(client-stack)/recipes?date=${selectedDate}`, bg: '#FEF3C7', color: '#D97706' },
            { label: 'My Diet Plans', icon: Layers, route: '/(client-stack)/my-plans?tab=diet', bg: emeraldTheme.primarySoft, color: emeraldTheme.primaryDark },
            { label: 'New Plan', icon: Plus, route: '/(client-stack)/diet-plan-editor', bg: '#E6F4F2', color: '#0D8075' },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.push(item.route as any)}
              style={styles.toolChip}
            >
              <View style={[styles.toolIcon, { backgroundColor: item.bg }]}>
                <item.icon size={14} color={item.color} />
              </View>
              <Text style={styles.toolLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </FadeInUp>

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={162} radius={24} />
          <Skeleton height={120} radius={24} />
          <Skeleton height={120} radius={24} />
        </PulseView>
      ) : (
        <>
          <FadeInUp delay={130}>
            <Card theme={emeraldTheme}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
                <View style={styles.unitSwitch}>
                  {(['g', '%', 'cals'] as const).map((u) => (
                    <TouchableOpacity
                      key={u}
                      onPress={() => setUnitMode(u)}
                      style={[styles.unitBtn, unitMode === u && styles.unitBtnActive]}
                    >
                      <Text style={[styles.unitText, unitMode === u && styles.unitTextActive]}>{u}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MacroDonutRing
                  size={118}
                  strokeWidth={11}
                  proteinG={totals.protein}
                  carbsG={totals.carbs}
                  fatG={totals.fat}
                  centerValue={Math.round(totals.calories).toLocaleString()}
                  centerLabel={`of ${targetCalories.toLocaleString()}`}
                />
                <View style={{ flex: 1, marginLeft: 16 }}>
                  <MacroBar label="Protein" value={totals.protein} target={targetProtein} color={emeraldTheme.macroProtein} displayValue={pFmt.v} displayTarget={pFmt.t} />
                  <MacroBar label="Carbs" value={totals.carbs} target={targetCarbs} color={emeraldTheme.macroCarbs} displayValue={cFmt.v} displayTarget={cFmt.t} />
                  <MacroBar label="Fat" value={totals.fat} target={targetFat} color={emeraldTheme.macroFat} displayValue={fFmt.v} displayTarget={fFmt.t} />
                </View>
              </View>
            </Card>
          </FadeInUp>

          <SectionHeader title="Meals" theme={emeraldTheme} />

          <View style={{ gap: 12 }}>
            {MEAL_SLOTS.map((slot, idx) => {
              const planned = plannedMeals.find((m) => m.mealType === slot.key);
              const log = logs.find((l) => l.mealType === slot.key);
              const loggedItems = log?.items || [];
              const mealLogId = normalizeId(log);
              const itemImg = resolveImageSource(
                planned?.items.find((i) => i.food?.imageUrl)?.food?.imageUrl
              );
              const thumbSource = itemImg || getMealFallbackSource(slot.key);

              return (
                <FadeInUp key={slot.key} delay={170 + idx * 45}>
                  <Card theme={emeraldTheme} style={{ padding: 13 }}>
                    <View style={styles.mealHeader}>
                      <Image source={thumbSource} style={styles.mealThumb} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15.5, fontWeight: '800', color: emeraldTheme.ink }}>
                          {planned?.mealName || slot.label}
                        </Text>
                        <Text style={[{ fontSize: 12, color: emeraldTheme.inkMuted, fontWeight: '600', marginTop: 2 }, tabularNums]}>
                          {Math.round(log?.totalCalories || 0)} kcal logged
                          {planned
                            ? ` · ${Math.round(planned.items.reduce((s, i) => s + i.cachedCalories, 0))} planned`
                            : ''}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          router.push(`/(client-stack)/diet-log-food?date=${selectedDate}&mealType=${slot.key}`)
                        }
                        style={styles.addFoodPill}
                      >
                        <Plus size={13} color={emeraldTheme.primaryDark} />
                        <Text style={{ fontSize: 12, fontWeight: '800', color: emeraldTheme.primaryDark }}>Log</Text>
                      </TouchableOpacity>
                    </View>

                    {planned?.items?.length ? (
                      <View style={styles.plannedBox}>
                        {planned.items.map((pi, pIdx) => (
                          <Text key={pIdx} style={styles.plannedLine}>
                            • {pi.food?.name || 'Food item'} × {pi.portionMultiplier} ({Math.round(pi.cachedCalories)} kcal)
                          </Text>
                        ))}
                      </View>
                    ) : null}

                    {loggedItems.length > 0 ? (
                      <View style={{ marginTop: 10, gap: 6 }}>
                        {loggedItems.map((it, iIdx) => {
                          const itId = normalizeId(it);
                          return (
                            <View key={itId || iIdx} style={styles.loggedRow}>
                              <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.ink }}>
                                  {it.name} × {it.portionMultiplier}
                                </Text>
                                <Text style={[{ fontSize: 11, color: emeraldTheme.inkMuted }, tabularNums]}>
                                  {Math.round(it.calories)} kcal · P {Math.round(it.protein)}g · C {Math.round(it.carbs)}g · F {Math.round(it.fat)}g
                                </Text>
                              </View>
                              {mealLogId && itId ? (
                                <TouchableOpacity onPress={() => removeItem(mealLogId, itId)} hitSlop={8}>
                                  <Trash2 size={15} color={emeraldTheme.inkMuted} />
                                </TouchableOpacity>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    ) : null}

                    <View style={styles.statusRow}>
                      <TouchableOpacity
                        onPress={() => markMeal(slot.key, MealStatus.EATEN)}
                        style={[
                          styles.statusBtn,
                          log?.status === MealStatus.EATEN && {
                            backgroundColor: emeraldTheme.primarySoft,
                            borderColor: emeraldTheme.primary,
                          },
                        ]}
                      >
                        <Check size={12} color={log?.status === MealStatus.EATEN ? emeraldTheme.primaryDark : emeraldTheme.inkSecondary} />
                        <Text style={[styles.statusText, log?.status === MealStatus.EATEN && { color: emeraldTheme.primaryDark }]}>
                          Eaten
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          router.push(`/(client-stack)/diet-log-food?date=${selectedDate}&mealType=${slot.key}`)
                        }
                        style={[
                          styles.statusBtn,
                          log?.status === MealStatus.CHANGED && {
                            backgroundColor: emeraldTheme.warningSoft,
                            borderColor: emeraldTheme.warning,
                          },
                        ]}
                      >
                        <RefreshCw size={11} color={log?.status === MealStatus.CHANGED ? emeraldTheme.warning : emeraldTheme.inkSecondary} />
                        <Text style={[styles.statusText, log?.status === MealStatus.CHANGED && { color: emeraldTheme.warning }]}>
                          Swap
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => markMeal(slot.key, MealStatus.SKIPPED)}
                        style={[
                          styles.statusBtn,
                          log?.status === MealStatus.SKIPPED && {
                            backgroundColor: emeraldTheme.dangerSoft,
                            borderColor: emeraldTheme.danger,
                          },
                        ]}
                      >
                        <X size={12} color={log?.status === MealStatus.SKIPPED ? emeraldTheme.danger : emeraldTheme.inkSecondary} />
                        <Text style={[styles.statusText, log?.status === MealStatus.SKIPPED && { color: emeraldTheme.danger }]}>
                          Skip
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                </FadeInUp>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerDecor: { position: 'absolute', top: -12, left: -16, right: -16, height: 180 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  title: { fontSize: 28, fontWeight: '800', color: '#101828', letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: '#667085', fontWeight: '600', marginTop: 1 },
  scanBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#101828', alignItems: 'center', justifyContent: 'center' },
  dateStripShell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 5,
    marginTop: 12,
  },
  dateItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 999 },
  dateDow: { fontSize: 9.5, fontWeight: '700', color: '#64748B', letterSpacing: 0.4 },
  dateNum: { fontSize: 15, fontWeight: '800', color: '#101828', marginTop: 1 },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 13,
    borderRadius: 999,
  },
  toolIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  toolLabel: { fontSize: 12.5, fontWeight: '700', color: '#101828' },
  unitSwitch: { flexDirection: 'row', backgroundColor: '#EFF4F2', borderRadius: 999, padding: 2 },
  unitBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  unitBtnActive: { backgroundColor: '#101828' },
  unitText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  unitTextActive: { color: '#FFFFFF' },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mealThumb: { width: 56, height: 56, borderRadius: 15, backgroundColor: '#EFF4F2' },
  addFoodPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#E8F6E9', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999 },
  plannedBox: { marginTop: 10, backgroundColor: '#F2F6F9', borderRadius: 12, padding: 10, gap: 3 },
  plannedLine: { fontSize: 12, color: '#344054', fontWeight: '600' },
  loggedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  statusText: { fontSize: 12, fontWeight: '700', color: '#344054' },
});
