import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Search, Plus, ScanBarcode } from 'lucide-react-native';
import { FoodPreference } from '@fitpro/constants';
import type { FoodItem } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, Chip, Input, SheetModal, Skeleton } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getMealFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { normalizeId, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

const PREFS = ['all', 'veg', 'eggetarian', 'non_veg', 'vegan'];
const MEAL_TYPES = ['breakfast', 'lunch', 'snacks', 'dinner'] as const;

export default function DietLogFoodScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; mealType?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const date = params.date || toISODate();
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'snacks' | 'dinner'>(
    (MEAL_TYPES.includes(params.mealType as any) ? params.mealType : 'breakfast') as any
  );
  const [query, setQuery] = useState('');
  const [pref, setPref] = useState('all');
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [multiplier, setMultiplier] = useState('1');
  const [logging, setLogging] = useState(false);

  const [customOpen, setCustomOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cServing, setCServing] = useState('1 bowl (150g)');
  const [cGrams, setCGrams] = useState('150');
  const [cCal, setCCal] = useState('');
  const [cProt, setCProt] = useState('');
  const [cCarb, setCCarb] = useState('');
  const [cFat, setCFat] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getFoods({
        q: query.trim() || undefined,
        preference: pref === 'all' ? undefined : pref,
        limit: 60,
      });
      setFoods(res.data || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [api, pref, query, showToast]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const handleLog = async () => {
    if (!selectedFood) return;
    const m = Math.max(0.1, Number(multiplier) || 1);
    setLogging(true);
    try {
      await api.logFoodItem({
        date,
        mealType,
        foodId: normalizeId(selectedFood) || undefined,
        name: selectedFood.name,
        servingSize: selectedFood.servingSize,
        portionMultiplier: m,
        calories: Math.round(selectedFood.calories * m),
        protein: Math.round(selectedFood.protein * m * 10) / 10,
        carbs: Math.round(selectedFood.carbs * m * 10) / 10,
        fat: Math.round(selectedFood.fat * m * 10) / 10,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Added ${selectedFood.name} to ${mealType}`);
      setSelectedFood(null);
      router.back();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLogging(false);
    }
  };

  const handleCreateCustom = async () => {
    if (!cName.trim() || Number(cCal) < 0) {
      showToast('Enter food name and calories.', 'error');
      return;
    }
    setLogging(true);
    try {
      const res = await api.createMyFood({
        name: cName.trim(),
        servingSize: cServing.trim() || '1 serving',
        servingWeightGrams: Math.max(1, Number(cGrams) || 100),
        calories: Number(cCal) || 0,
        protein: Number(cProt) || 0,
        carbs: Number(cCarb) || 0,
        fat: Number(cFat) || 0,
        preference: FoodPreference.VEG,
      });
      setCustomOpen(false);
      setSelectedFood(res.data);
      setMultiplier('1');
      showToast('Custom food created!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLogging(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader
        title="Log Food / Swap"
        subtitle={`Adding to ${mealType} • ${date}`}
        right={
          <TouchableOpacity
            onPress={() => router.push(`/(client-stack)/diet-barcode?date=${date}&mealType=${mealType}`)}
            style={styles.scanBtn}
          >
            <ScanBarcode size={19} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      {/* Meal Slot Picker */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
        {MEAL_TYPES.map((m) => (
          <Chip
            key={m}
            label={m[0].toUpperCase() + m.slice(1)}
            selected={mealType === m}
            onPress={() => setMealType(m)}
            theme={emeraldTheme}
          />
        ))}
      </ScrollView>

      <Input
        placeholder="Search roti, paneer, dal, eggs, oats..."
        value={query}
        onChangeText={setQuery}
        left={<Search size={17} color={emeraldTheme.inkMuted} />}
        theme={emeraldTheme}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {PREFS.map((p) => (
            <Chip
              key={p}
              label={p === 'non_veg' ? 'Non-Veg' : p[0].toUpperCase() + p.slice(1)}
              selected={pref === p}
              onPress={() => setPref(p)}
              theme={emeraldTheme}
            />
          ))}
        </ScrollView>
      </View>

      <Button
        label="Create Custom Food"
        variant="secondary"
        size="sm"
        icon={<Plus size={15} color={emeraldTheme.primaryDark} />}
        onPress={() => setCustomOpen(true)}
        style={{ marginBottom: 14 }}
      />

      {loading ? (
        <View style={{ gap: 10 }}>
          <Skeleton height={72} radius={18} />
          <Skeleton height={72} radius={18} />
          <Skeleton height={72} radius={18} />
        </View>
      ) : (
        <View style={{ gap: 9 }}>
          {foods.map((food) => (
            <Card
              key={normalizeId(food) || food.name}
              theme={emeraldTheme}
              style={styles.foodRow}
              onPress={() => {
                setSelectedFood(food);
                setMultiplier('1');
              }}
            >
              <Image
                source={resolveImageSource(food.imageUrl) || getMealFallbackSource(mealType)}
                style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF4F2' }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>{food.name}</Text>
                <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                  {food.servingSize} • P {food.protein}g • C {food.carbs}g • F {food.fat}g
                </Text>
              </View>
              <Badge label={`${Math.round(food.calories)} kcal`} tone="primary" theme={emeraldTheme} />
            </Card>
          ))}
        </View>
      )}

      {/* Portion Multiplier Sheet */}
      <SheetModal
        visible={Boolean(selectedFood)}
        onClose={() => setSelectedFood(null)}
        title={selectedFood?.name || 'Add food'}
        subtitle={selectedFood?.servingSize}
        theme={emeraldTheme}
      >
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {['0.5', '1', '1.5', '2', '3'].map((v) => (
            <Chip key={v} label={`${v}×`} selected={multiplier === v} onPress={() => setMultiplier(v)} theme={emeraldTheme} />
          ))}
        </View>
        <Input
          label="Custom portion multiplier"
          keyboardType="decimal-pad"
          value={multiplier}
          onChangeText={setMultiplier}
          theme={emeraldTheme}
        />
        {selectedFood ? (
          <View style={styles.macroPreview}>
            <Text style={styles.macroPreviewText}>
              {Math.round(selectedFood.calories * (Number(multiplier) || 1))} kcal
            </Text>
            <Text style={{ fontSize: 12, color: emeraldTheme.inkSecondary, fontWeight: '600' }}>
              P {(selectedFood.protein * (Number(multiplier) || 1)).toFixed(1)}g • C{' '}
              {(selectedFood.carbs * (Number(multiplier) || 1)).toFixed(1)}g • F{' '}
              {(selectedFood.fat * (Number(multiplier) || 1)).toFixed(1)}g
            </Text>
          </View>
        ) : null}
        <Button label={`Add to ${mealType}`} onPress={handleLog} loading={logging} size="lg" />
      </SheetModal>

      {/* Custom Food Modal */}
      <SheetModal visible={customOpen} onClose={() => setCustomOpen(false)} title="New Custom Food" theme={emeraldTheme}>
        <Input label="Name *" placeholder="Homemade Paneer Bhurji" value={cName} onChangeText={setCName} theme={emeraldTheme} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Serving size" value={cServing} onChangeText={setCServing} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Weight (g)" keyboardType="number-pad" value={cGrams} onChangeText={setCGrams} containerStyle={{ width: 96 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Calories *" keyboardType="decimal-pad" value={cCal} onChangeText={setCCal} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Protein (g)" keyboardType="decimal-pad" value={cProt} onChangeText={setCProt} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Carbs (g)" keyboardType="decimal-pad" value={cCarb} onChangeText={setCCarb} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Fat (g)" keyboardType="decimal-pad" value={cFat} onChangeText={setCFat} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <Button label="Create & Select" onPress={handleCreateCustom} loading={logging} size="lg" />
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scanBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#101828', alignItems: 'center', justifyContent: 'center' },
  foodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, gap: 10 },
  macroPreview: {
    backgroundColor: '#E8F6E9',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    alignItems: 'center',
    gap: 4,
  },
  macroPreviewText: { fontSize: 22, fontWeight: '800', color: '#14532D' },
});
