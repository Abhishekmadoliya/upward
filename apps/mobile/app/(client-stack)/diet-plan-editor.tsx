import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2, Search, Check } from 'lucide-react-native';
import type { FoodItem } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, Chip, Input, SheetModal } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { normalizeId } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

type MealType = 'breakfast' | 'lunch' | 'snacks' | 'dinner';

interface DraftFoodItem {
  foodId: string;
  name: string;
  portionMultiplier: string;
  baseCal: number;
  baseP: number;
  baseC: number;
  baseF: number;
}

interface DraftMeal {
  mealType: MealType;
  mealName: string;
  items: DraftFoodItem[];
}

interface DraftDietDay {
  dayOfWeek: number;
  dayName: string;
  meals: DraftMeal[];
}

const WEEK_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function makeDefaultMeals(): DraftMeal[] {
  return [
    { mealType: 'breakfast', mealName: 'Breakfast', items: [] },
    { mealType: 'lunch', mealName: 'Lunch', items: [] },
    { mealType: 'snacks', mealName: 'Snacks', items: [] },
    { mealType: 'dinner', mealName: 'Dinner', items: [] },
  ];
}

export default function DietPlanEditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const isEdit = Boolean(params.id);
  const [name, setName] = useState('');
  const [waterGoalMl, setWaterGoalMl] = useState('2500');
  const [scheduleMode, setScheduleMode] = useState<'daily' | 'weekly'>('daily');
  const [days, setDays] = useState<DraftDietDay[]>([
    { dayOfWeek: 1, dayName: 'Daily Plan', meals: makeDefaultMeals() },
  ]);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const [pickerMealIdx, setPickerMealIdx] = useState<number | null>(null);
  const [foodQuery, setFoodQuery] = useState('');
  const [foods, setFoods] = useState<FoodItem[]>([]);

  useEffect(() => {
    if (!params.id) return;
    (async () => {
      try {
        const res = await api.getMyDietPlan(params.id!);
        const p = res.data;
        setName(p.name || '');
        setWaterGoalMl(String(p.waterGoalMl || 2500));
        if (p.days?.length) {
          setScheduleMode('weekly');
          setDays(
            p.days.map((d) => ({
              dayOfWeek: d.dayOfWeek,
              dayName: d.dayName,
              meals: d.meals.map((m) => ({
                mealType: m.mealType,
                mealName: m.mealName,
                items: m.items.map((it) => ({
                  foodId: it.foodId,
                  name: it.food?.name || 'Food item',
                  portionMultiplier: String(it.portionMultiplier || 1),
                  baseCal: (it.cachedCalories || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseP: (it.cachedProtein || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseC: (it.cachedCarbs || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseF: (it.cachedFat || 0) / Math.max(0.1, it.portionMultiplier || 1),
                })),
              })),
            }))
          );
        } else if (p.meals?.length) {
          setScheduleMode('daily');
          setDays([
            {
              dayOfWeek: 1,
              dayName: 'Daily Plan',
              meals: p.meals.map((m) => ({
                mealType: m.mealType,
                mealName: m.mealName,
                items: m.items.map((it) => ({
                  foodId: it.foodId,
                  name: it.food?.name || 'Food item',
                  portionMultiplier: String(it.portionMultiplier || 1),
                  baseCal: (it.cachedCalories || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseP: (it.cachedProtein || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseC: (it.cachedCarbs || 0) / Math.max(0.1, it.portionMultiplier || 1),
                  baseF: (it.cachedFat || 0) / Math.max(0.1, it.portionMultiplier || 1),
                })),
              })),
            },
          ]);
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
    })();
  }, [api, params.id, showToast]);

  useEffect(() => {
    if (pickerMealIdx === null) return;
    const t = setTimeout(async () => {
      try {
        const res = await api.getFoods({ q: foodQuery.trim() || undefined, limit: 50 });
        setFoods(res.data || []);
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(t);
  }, [api, foodQuery, pickerMealIdx]);

  const switchMode = (mode: 'daily' | 'weekly') => {
    setScheduleMode(mode);
    if (mode === 'weekly' && days.length === 1) {
      const seed = days[0].meals;
      setDays(
        WEEK_NAMES.map((wn, idx) => ({
          dayOfWeek: idx + 1,
          dayName: wn,
          meals: seed.map((m) => ({ ...m, items: m.items.map((i) => ({ ...i })) })),
        }))
      );
      setActiveDayIdx(0);
    } else if (mode === 'daily') {
      setDays([{ dayOfWeek: 1, dayName: 'Daily Plan', meals: days[0]?.meals || makeDefaultMeals() }]);
      setActiveDayIdx(0);
    }
  };

  const currentDay = days[activeDayIdx] || days[0];

  const dayTotals = useMemo(() => {
    let cal = 0, p = 0, c = 0, f = 0;
    for (const m of currentDay?.meals || []) {
      for (const it of m.items) {
        const mult = Math.max(0.1, Number(it.portionMultiplier) || 1);
        cal += it.baseCal * mult;
        p += it.baseP * mult;
        c += it.baseC * mult;
        f += it.baseF * mult;
      }
    }
    return { cal: Math.round(cal), p: Math.round(p), c: Math.round(c), f: Math.round(f) };
  }, [currentDay]);

  const addFoodToMeal = (food: FoodItem) => {
    if (pickerMealIdx === null) return;
    setDays((prev) =>
      prev.map((d, di) =>
        di !== activeDayIdx
          ? d
          : {
              ...d,
              meals: d.meals.map((m, mi) =>
                mi !== pickerMealIdx
                  ? m
                  : {
                      ...m,
                      items: [
                        ...m.items,
                        {
                          foodId: normalizeId(food),
                          name: food.name,
                          portionMultiplier: '1',
                          baseCal: food.calories,
                          baseP: food.protein,
                          baseC: food.carbs,
                          baseF: food.fat,
                        },
                      ],
                    }
              ),
            }
      )
    );
    showToast(`Added ${food.name}`);
  };

  const removeFood = (mealIdx: number, itemIdx: number) => {
    setDays((prev) =>
      prev.map((d, di) =>
        di !== activeDayIdx
          ? d
          : {
              ...d,
              meals: d.meals.map((m, mi) =>
                mi !== mealIdx ? m : { ...m, items: m.items.filter((_, ii) => ii !== itemIdx) }
              ),
            }
      )
    );
  };

  const updatePortion = (mealIdx: number, itemIdx: number, val: string) => {
    setDays((prev) =>
      prev.map((d, di) =>
        di !== activeDayIdx
          ? d
          : {
              ...d,
              meals: d.meals.map((m, mi) =>
                mi !== mealIdx
                  ? m
                  : {
                      ...m,
                      items: m.items.map((it, ii) =>
                        ii === itemIdx ? { ...it, portionMultiplier: val } : it
                      ),
                    }
              ),
            }
      )
    );
  };

  const serializeMeals = (meals: DraftMeal[]) =>
    meals
      .filter((m) => m.items.length > 0)
      .map((m) => ({
        mealType: m.mealType,
        mealName: m.mealName,
        items: m.items.map((it) => {
          const mult = Math.max(0.1, Number(it.portionMultiplier) || 1);
          return {
            foodId: it.foodId,
            portionMultiplier: mult,
            cachedCalories: Math.round(it.baseCal * mult),
            cachedProtein: Math.round(it.baseP * mult * 10) / 10,
            cachedCarbs: Math.round(it.baseC * mult * 10) / 10,
            cachedFat: Math.round(it.baseF * mult * 10) / 10,
          };
        }),
      }));

  const handleSave = async () => {
    if (name.trim().length < 2) {
      showToast('Enter a plan name.', 'error');
      return;
    }
    const serializedDays = days
      .map((d) => ({ dayOfWeek: d.dayOfWeek, dayName: d.dayName, meals: serializeMeals(d.meals) }))
      .filter((d) => d.meals.length > 0);
    if (serializedDays.length === 0) {
      showToast('Add at least one food item to save this plan.', 'error');
      return;
    }

    const payload = {
      name: name.trim(),
      isTemplate: false,
      waterGoalMl: Math.max(500, Number(waterGoalMl) || 2500),
      targetCalories: dayTotals.cal,
      targetProteinG: dayTotals.p,
      meals: serializedDays[0].meals,
      ...(scheduleMode === 'weekly' ? { days: serializedDays } : {}),
    };

    setSaving(true);
    try {
      if (isEdit) {
        await api.updateMyDietPlan(params.id!, payload);
        showToast('Diet plan updated!');
      } else {
        await api.createMyDietPlan(payload);
        showToast('Diet plan created!');
      }
      router.back();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware contentStyle={{ paddingHorizontal: 16, paddingBottom: 48 }}>
      <StackHeader
        title={isEdit ? 'Edit Diet Plan' : 'New Diet Plan'}
        subtitle="Daily or weekly Indian plan"
        right={
          <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.saveIconBtn}>
            <Check size={19} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      {/* Dark #101828 live macro total pill banner matching Screen 09 */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 10,
          backgroundColor: '#101828',
          borderRadius: 999,
          paddingVertical: 10,
          paddingHorizontal: 14,
          marginBottom: 12,
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
          {dayTotals.cal.toLocaleString()} kcal
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#4EA854' }} />
          <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            P {dayTotals.p}g
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#3B82F6' }} />
          <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            C {dayTotals.c}g
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F59E0B' }} />
          <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            F {dayTotals.f}g
          </Text>
        </View>
      </View>

      <Card theme={emeraldTheme}>
        <Input label="Plan name *" placeholder="High-Protein Veg Cut" value={name} onChangeText={setName} theme={emeraldTheme} />
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Input label="Water goal (ml)" keyboardType="number-pad" value={waterGoalMl} onChangeText={setWaterGoalMl} containerStyle={{ flex: 1, marginBottom: 0 }} theme={emeraldTheme} />
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 18 }}>
            <Chip label="Daily" selected={scheduleMode === 'daily'} onPress={() => switchMode('daily')} theme={emeraldTheme} />
            <Chip label="Weekly" selected={scheduleMode === 'weekly'} onPress={() => switchMode('weekly')} theme={emeraldTheme} />
          </View>
        </View>
      </Card>

      {scheduleMode === 'weekly' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
          {days.map((d, idx) => (
            <TouchableOpacity
              key={d.dayOfWeek}
              onPress={() => setActiveDayIdx(idx)}
              style={[styles.dayPill, idx === activeDayIdx && styles.dayPillActive]}
            >
              <Text style={[styles.dayPillText, idx === activeDayIdx && { color: '#FFFFFF' }]}>
                {d.dayName.slice(0, 3)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: 12 }} />
      )}

      <View style={{ gap: 12 }}>
        {currentDay?.meals.map((m, mi) => (
          <Card key={m.mealType} theme={emeraldTheme} style={{ padding: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>{m.mealName}</Text>
              <TouchableOpacity onPress={() => setPickerMealIdx(mi)} style={styles.addFoodBtn}>
                <Plus size={14} color={emeraldTheme.primaryDark} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: emeraldTheme.primaryDark }}>Food</Text>
              </TouchableOpacity>
            </View>
            {m.items.length === 0 ? (
              <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted }}>No foods added yet.</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {m.items.map((it, ii) => (
                  <View key={`${it.foodId}-${ii}`} style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.ink }}>{it.name}</Text>
                      <Text style={{ fontSize: 11, color: emeraldTheme.inkMuted }}>
                        {Math.round(it.baseCal * (Number(it.portionMultiplier) || 1))} kcal
                      </Text>
                    </View>
                    <Input
                      value={it.portionMultiplier}
                      onChangeText={(v) => updatePortion(mi, ii, v)}
                      keyboardType="decimal-pad"
                      containerStyle={{ width: 58, marginBottom: 0 }}
                      style={{ textAlign: 'center', paddingVertical: 4 }}
                      theme={emeraldTheme}
                    />
                    <TouchableOpacity onPress={() => removeFood(mi, ii)}>
                      <Trash2 size={15} color={emeraldTheme.danger} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </Card>
        ))}
      </View>

      <Button label={isEdit ? 'Save Diet Plan' : 'Create Diet Plan'} onPress={handleSave} loading={saving} size="lg" style={{ marginTop: 18 }} />

      <SheetModal visible={pickerMealIdx !== null} onClose={() => setPickerMealIdx(null)} title="Add IFCT Food" theme={emeraldTheme}>
        <Input
          placeholder="Search paneer, roti, dal, eggs..."
          value={foodQuery}
          onChangeText={setFoodQuery}
          left={<Search size={17} color={emeraldTheme.inkMuted} />}
          theme={emeraldTheme}
        />
        <View style={{ gap: 8 }}>
          {foods.map((f) => (
            <TouchableOpacity key={normalizeId(f)} onPress={() => addFoodToMeal(f)} style={styles.pickRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: emeraldTheme.ink }}>{f.name}</Text>
                <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted }}>{f.servingSize} • P {f.protein}g</Text>
              </View>
              <Badge label={`${Math.round(f.calories)} kcal`} tone="primary" theme={emeraldTheme} />
            </TouchableOpacity>
          ))}
        </View>
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  saveIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  dayPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECE6' },
  dayPillActive: { backgroundColor: '#101828', borderColor: '#101828' },
  dayPillText: { fontSize: 13, fontWeight: '700', color: '#344054' },
  addFoodBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8F6E9', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F4F7F5', padding: 10, borderRadius: 12 },
  pickRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#E4ECE6', backgroundColor: '#FFFFFF', gap: 8 },
});
