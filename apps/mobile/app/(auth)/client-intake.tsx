import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FoodPreference } from '@fitpro/constants';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
import { Screen, Card, Button, Chip, Input } from '../../src/components/ui';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

const GOALS = ['Fat Loss', 'Muscle Gain', 'Body Recomposition', 'General Fitness', 'Strength & Mobility'];
const FOOD_PREFS: { value: FoodPreference; label: string }[] = [
  { value: FoodPreference.VEG, label: 'Vegetarian' },
  { value: FoodPreference.NON_VEG, label: 'Non-Veg' },
  { value: FoodPreference.EGGETARIAN, label: 'Eggetarian' },
  { value: FoodPreference.VEGAN, label: 'Vegan' },
];
const LIFESTYLES = ['Desk job (Sedentary)', 'Lightly active', 'Moderately active', 'Very active'];
const COMMON_ALLERGIES = ['Peanuts', 'Dairy', 'Gluten', 'Shellfish', 'Soy', 'Eggs'];
const COMMON_CONDITIONS = ['PCOS', 'Thyroid', 'Diabetes', 'Knee pain', 'Lower back pain', 'Hypertension'];

export default function ClientIntakeScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const setHealthProfile = useAppStore((s) => s.setHealthProfile);
  const showToast = useAppStore((s) => s.showToast);

  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState('Fat Loss');
  const [age, setAge] = useState('26');
  const [heightCm, setHeightCm] = useState('170');
  const [currentWeightKg, setCurrentWeightKg] = useState('72');
  const [targetWeightKg, setTargetWeightKg] = useState('65');
  const [foodPreference, setFoodPreference] = useState<FoodPreference>(FoodPreference.VEG);
  const [lifestyle, setLifestyle] = useState(LIFESTYLES[0]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleSubmit = async () => {
    const h = Number(heightCm);
    const w = Number(currentWeightKg);
    const tw = Number(targetWeightKg);
    const a = Number(age);
    if (!h || h < 80 || !w || w < 25) {
      showToast('Enter valid height (cm) and current weight (kg).', 'error');
      setStep(1);
      return;
    }

    setSaving(true);
    try {
      const res = await api.submitClientIntake({
        age: a >= 10 && a <= 110 ? Math.round(a) : undefined,
        goal,
        heightCm: h,
        currentWeightKg: w,
        targetWeightKg: tw > 0 ? tw : undefined,
        foodPreference,
        lifestyle,
        allergies,
        conditions,
      });
      setHealthProfile(res.data);
      showToast('Profile ready! Welcome to Upward.');
      router.replace('/(client)');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware contentStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
      {/* Progress Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (step > 1 ? setStep(step - 1) : router.replace('/(client)'))}
          style={styles.backBtn}
        >
          <ArrowLeft size={18} color={emeraldTheme.ink} />
        </TouchableOpacity>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
        </View>
        <Text style={styles.stepLabel}>{step}/3</Text>
      </View>

      {step === 1 ? (
        <View>
          <Text style={styles.title}>Your body & goal</Text>
          <Text style={styles.subtitle}>Helps calculate your daily calorie, macro, and workout targets.</Text>

          <Text style={styles.groupLabel}>Primary goal</Text>
          <View style={styles.wrapRow}>
            {GOALS.map((g) => (
              <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} theme={emeraldTheme} />
            ))}
          </View>

          <Card theme={emeraldTheme} style={{ marginTop: 18 }}>
            <View style={styles.gridRow}>
              <Input
                label="Age"
                keyboardType="number-pad"
                value={age}
                onChangeText={setAge}
                containerStyle={{ flex: 1 }}
                theme={emeraldTheme}
              />
              <Input
                label="Height (cm)"
                keyboardType="decimal-pad"
                value={heightCm}
                onChangeText={setHeightCm}
                containerStyle={{ flex: 1 }}
                theme={emeraldTheme}
              />
            </View>
            <View style={styles.gridRow}>
              <Input
                label="Current weight (kg)"
                keyboardType="decimal-pad"
                value={currentWeightKg}
                onChangeText={setCurrentWeightKg}
                containerStyle={{ flex: 1, marginBottom: 0 }}
                theme={emeraldTheme}
              />
              <Input
                label="Target weight (kg)"
                keyboardType="decimal-pad"
                value={targetWeightKg}
                onChangeText={setTargetWeightKg}
                containerStyle={{ flex: 1, marginBottom: 0 }}
                theme={emeraldTheme}
              />
            </View>
          </Card>

          <Button
            label="Next: Nutrition"
            onPress={() => setStep(2)}
            size="lg"
            icon={<ArrowRight size={18} color="#FFFFFF" />}
            style={{ marginTop: 22 }}
          />
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <Text style={styles.title}>Food & lifestyle</Text>
          <Text style={styles.subtitle}>So your meal plans and IFCT suggestions match what you actually eat.</Text>

          <Text style={styles.groupLabel}>Diet preference</Text>
          <View style={styles.wrapRow}>
            {FOOD_PREFS.map((p) => (
              <Chip
                key={p.value}
                label={p.label}
                selected={foodPreference === p.value}
                onPress={() => setFoodPreference(p.value)}
                theme={emeraldTheme}
              />
            ))}
          </View>

          <Text style={[styles.groupLabel, { marginTop: 22 }]}>Daily activity level</Text>
          <View style={{ gap: 10 }}>
            {LIFESTYLES.map((l) => {
              const active = lifestyle === l;
              return (
                <TouchableOpacity
                  key={l}
                  onPress={() => setLifestyle(l)}
                  style={[
                    styles.listOption,
                    active && { borderColor: emeraldTheme.primary, backgroundColor: emeraldTheme.surfaceTint },
                  ]}
                >
                  <Text style={[styles.listOptionText, active && { color: emeraldTheme.primaryDark }]}>{l}</Text>
                  {active ? <Check size={18} color={emeraldTheme.primaryDark} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <Button
            label="Next: Health safety"
            onPress={() => setStep(3)}
            size="lg"
            icon={<ArrowRight size={18} color="#FFFFFF" />}
            style={{ marginTop: 24 }}
          />
        </View>
      ) : null}

      {step === 3 ? (
        <View>
          <Text style={styles.title}>Allergies & conditions</Text>
          <Text style={styles.subtitle}>Optional — select any items so plans flag unsafe foods or exercises.</Text>

          <Text style={styles.groupLabel}>Food allergies</Text>
          <View style={styles.wrapRow}>
            {COMMON_ALLERGIES.map((a) => (
              <Chip
                key={a}
                label={a}
                selected={allergies.includes(a)}
                onPress={() => toggleItem(allergies, setAllergies, a)}
                theme={emeraldTheme}
              />
            ))}
          </View>

          <Text style={[styles.groupLabel, { marginTop: 22 }]}>Injuries / health notes</Text>
          <View style={styles.wrapRow}>
            {COMMON_CONDITIONS.map((c) => (
              <Chip
                key={c}
                label={c}
                selected={conditions.includes(c)}
                onPress={() => toggleItem(conditions, setConditions, c)}
                theme={emeraldTheme}
              />
            ))}
          </View>

          <Button
            label="Finish & Open Today"
            onPress={handleSubmit}
            loading={saving}
            size="lg"
            style={{ marginTop: 28 }}
          />
          <Button
            label="Skip for now"
            variant="ghost"
            onPress={() => router.replace('/(client)')}
            style={{ marginTop: 6 }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 24 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4ECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: { flex: 1, height: 7, borderRadius: 4, backgroundColor: '#DDE6DF', overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 4, backgroundColor: '#4EA854' },
  stepLabel: { fontSize: 13, fontWeight: '700', color: '#344054' },
  title: { fontSize: 26, fontWeight: '800', color: '#101828', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#667085', marginTop: 6, marginBottom: 22, lineHeight: 20 },
  groupLabel: { fontSize: 13, fontWeight: '700', color: '#344054', marginBottom: 10 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridRow: { flexDirection: 'row', gap: 12 },
  listOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4ECE6',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  listOptionText: { fontSize: 14, fontWeight: '600', color: '#101828' },
});
