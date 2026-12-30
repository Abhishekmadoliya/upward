import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2, Search, Check } from 'lucide-react-native';
import { WorkoutCategory } from '@fitpro/constants';
import type { Exercise } from '@fitpro/shared-types';
import { Screen, Card, Button, Chip, Input, SheetModal } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { normalizeId } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

interface DraftExercise {
  exerciseId: string;
  name: string;
  setsCount: string;
  targetReps: string;
  restSeconds: string;
  notes?: string;
}

interface DraftDay {
  dayOfWeek: number;
  dayName: string;
  isRestDay: boolean;
  exercises: DraftExercise[];
}

export default function WorkoutPlanEditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const isEdit = Boolean(params.id);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>(WorkoutCategory.STRENGTH);
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [days, setDays] = useState<DraftDay[]>([
    { dayOfWeek: 1, dayName: 'Day 1 — Push', isRestDay: false, exercises: [] },
  ]);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [library, setLibrary] = useState<Exercise[]>([]);

  useEffect(() => {
    if (!params.id) return;
    (async () => {
      try {
        const res = await api.getMyWorkoutPlan(params.id!);
        const p = res.data;
        setName(p.name || '');
        if (p.category) setCategory(p.category);
        if (p.level) setLevel(p.level);
        if (p.days?.length) {
          setDays(
            p.days.map((d) => ({
              dayOfWeek: d.dayOfWeek,
              dayName: d.dayName,
              isRestDay: Boolean(d.isRestDay),
              exercises: (d.exercises || []).map((ex) => ({
                exerciseId: ex.exerciseId,
                name: ex.exercise?.name || 'Exercise',
                setsCount: String(ex.sets?.length || 3),
                targetReps: String(ex.sets?.[0]?.targetReps || 10),
                restSeconds: String(ex.restSeconds ?? 60),
                notes: ex.notes,
              })),
            }))
          );
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
    })();
  }, [api, params.id, showToast]);

  useEffect(() => {
    if (!pickerOpen) return;
    const t = setTimeout(async () => {
      try {
        const res = await api.getExercises({ q: libraryQuery.trim() || undefined, limit: 50 });
        setLibrary(res.data || []);
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(t);
  }, [api, libraryQuery, pickerOpen]);

  const currentDay = days[activeDayIdx] || days[0];

  const addDay = () => {
    if (days.length >= 7) return;
    const nextNum = days.length + 1;
    setDays((prev) => [
      ...prev,
      { dayOfWeek: nextNum, dayName: `Day ${nextNum}`, isRestDay: false, exercises: [] },
    ]);
    setActiveDayIdx(days.length);
  };

  const removeDay = (idx: number) => {
    if (days.length <= 1) return;
    setDays((prev) => prev.filter((_, i) => i !== idx).map((d, i) => ({ ...d, dayOfWeek: i + 1 })));
    setActiveDayIdx(Math.max(0, idx - 1));
  };

  const addExercise = (ex: Exercise) => {
    const id = normalizeId(ex);
    setDays((prev) =>
      prev.map((d, i) =>
        i !== activeDayIdx
          ? d
          : {
              ...d,
              isRestDay: false,
              exercises: [
                ...d.exercises,
                { exerciseId: id, name: ex.name, setsCount: '3', targetReps: '10', restSeconds: '60' },
              ],
            }
      )
    );
    showToast(`Added ${ex.name}`);
  };

  const updateEx = (exIdx: number, field: keyof DraftExercise, value: string) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i !== activeDayIdx
          ? d
          : {
              ...d,
              exercises: d.exercises.map((e, j) => (j === exIdx ? { ...e, [field]: value } : e)),
            }
      )
    );
  };

  const removeEx = (exIdx: number) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i !== activeDayIdx ? d : { ...d, exercises: d.exercises.filter((_, j) => j !== exIdx) }
      )
    );
  };

  const handleSave = async () => {
    if (name.trim().length < 2) {
      showToast('Enter a plan name.', 'error');
      return;
    }
    const payload = {
      name: name.trim(),
      category,
      level,
      isTemplate: false,
      days: days.map((d, i) => ({
        dayOfWeek: d.dayOfWeek || i + 1,
        dayName: d.dayName.trim() || `Day ${i + 1}`,
        isRestDay: d.isRestDay,
        exercises: d.isRestDay
          ? []
          : d.exercises.map((e) => {
              const count = Math.max(1, Math.min(12, Math.round(Number(e.setsCount) || 3)));
              const reps = Math.max(1, Math.round(Number(e.targetReps) || 10));
              return {
                exerciseId: e.exerciseId,
                exerciseType: 'reps' as const,
                restSeconds: Math.max(0, Math.round(Number(e.restSeconds) || 60)),
                notes: e.notes || undefined,
                sets: Array.from({ length: count }).map((_, sIdx) => ({
                  setNumber: sIdx + 1,
                  targetReps: reps,
                })),
              };
            }),
      })),
    };

    setSaving(true);
    try {
      if (isEdit) {
        await api.updateMyWorkoutPlan(params.id!, payload);
        showToast('Workout plan updated!');
      } else {
        await api.createMyWorkoutPlan(payload);
        showToast('Workout plan created!');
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
        title={isEdit ? 'Edit Workout Plan' : 'New Workout Plan'}
        subtitle="Multi-day builder"
        right={
          <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.saveIconBtn}>
            <Check size={19} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <Card theme={emeraldTheme}>
        <Input label="Plan name *" placeholder="Upper / Lower 4-Day Split" value={name} onChangeText={setName} theme={emeraldTheme} />
        <Text style={styles.label}>Level</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['beginner', 'intermediate', 'advanced'] as const).map((lv) => (
            <Chip key={lv} label={lv} selected={level === lv} onPress={() => setLevel(lv)} theme={emeraldTheme} />
          ))}
        </View>
      </Card>

      {/* Day Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14 }}>
        {days.map((d, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={() => setActiveDayIdx(idx)}
            style={[styles.dayPill, idx === activeDayIdx && styles.dayPillActive]}
          >
            <Text style={[styles.dayPillText, idx === activeDayIdx && { color: '#FFFFFF' }]}>
              {d.dayName || `Day ${idx + 1}`}
            </Text>
          </TouchableOpacity>
        ))}
        {days.length < 7 ? (
          <TouchableOpacity onPress={addDay} style={styles.addDayPill}>
            <Plus size={14} color={emeraldTheme.primaryDark} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: emeraldTheme.primaryDark }}>Day</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      {currentDay ? (
        <Card theme={emeraldTheme}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Input
              label="Day name"
              value={currentDay.dayName}
              onChangeText={(v) =>
                setDays((prev) => prev.map((d, i) => (i === activeDayIdx ? { ...d, dayName: v } : d)))
              }
              containerStyle={{ flex: 1, marginBottom: 0 }}
              theme={emeraldTheme}
            />
            {days.length > 1 ? (
              <TouchableOpacity onPress={() => removeDay(activeDayIdx)} style={[styles.delBtn, { marginTop: 18 }]}>
                <Trash2 size={16} color={emeraldTheme.danger} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.restToggleRow}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.inkSecondary }}>Rest day</Text>
            <Switch
              value={currentDay.isRestDay}
              onValueChange={(val) =>
                setDays((prev) => prev.map((d, i) => (i === activeDayIdx ? { ...d, isRestDay: val } : d)))
              }
              trackColor={{ false: '#DDE5DE', true: '#86EFAC' }}
              thumbColor={currentDay.isRestDay ? emeraldTheme.primary : '#FFFFFF'}
            />
          </View>

          {!currentDay.isRestDay ? (
            <>
              <View style={{ gap: 10, marginTop: 12 }}>
                {currentDay.exercises.map((ex, idx) => (
                  <View key={`${ex.exerciseId}-${idx}`} style={styles.exCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: emeraldTheme.ink, flex: 1 }}>
                        {idx + 1}. {ex.name}
                      </Text>
                      <TouchableOpacity onPress={() => removeEx(idx)}>
                        <Trash2 size={15} color={emeraldTheme.danger} />
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Input label="Sets" keyboardType="number-pad" value={ex.setsCount} onChangeText={(v) => updateEx(idx, 'setsCount', v)} containerStyle={{ flex: 1, marginBottom: 0 }} theme={emeraldTheme} />
                      <Input label="Reps" keyboardType="number-pad" value={ex.targetReps} onChangeText={(v) => updateEx(idx, 'targetReps', v)} containerStyle={{ flex: 1, marginBottom: 0 }} theme={emeraldTheme} />
                      <Input label="Rest (s)" keyboardType="number-pad" value={ex.restSeconds} onChangeText={(v) => updateEx(idx, 'restSeconds', v)} containerStyle={{ flex: 1, marginBottom: 0 }} theme={emeraldTheme} />
                    </View>
                  </View>
                ))}
              </View>
              <Button
                label="Add Exercise from Library"
                variant="secondary"
                icon={<Plus size={15} color={emeraldTheme.primaryDark} />}
                onPress={() => setPickerOpen(true)}
                style={{ marginTop: 14 }}
              />
            </>
          ) : null}
        </Card>
      ) : null}

      <Button label={isEdit ? 'Save Changes' : 'Create Workout Plan'} onPress={handleSave} loading={saving} size="lg" style={{ marginTop: 18 }} />

      <SheetModal visible={pickerOpen} onClose={() => setPickerOpen(false)} title="Pick Exercise" theme={emeraldTheme}>
        <Input
          placeholder="Search exercises..."
          value={libraryQuery}
          onChangeText={setLibraryQuery}
          left={<Search size={17} color={emeraldTheme.inkMuted} />}
          theme={emeraldTheme}
        />
        <View style={{ gap: 8 }}>
          {library.map((ex) => (
            <TouchableOpacity key={normalizeId(ex)} onPress={() => addExercise(ex)} style={styles.pickRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: emeraldTheme.ink }}>{ex.name}</Text>
                <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted }}>{ex.muscleGroup} • {ex.equipment}</Text>
              </View>
              <View style={styles.pickPlus}>
                <Plus size={16} color={emeraldTheme.primaryDark} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  saveIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: '#344054', marginBottom: 8 },
  dayPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECE6' },
  dayPillActive: { backgroundColor: '#101828', borderColor: '#101828' },
  dayPillText: { fontSize: 13, fontWeight: '700', color: '#344054' },
  addDayPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#E8F6E9' },
  delBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  restToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  exCard: { backgroundColor: '#F4F7F5', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#E4ECE6' },
  pickRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#E4ECE6', backgroundColor: '#FFFFFF' },
  pickPlus: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#E8F6E9', alignItems: 'center', justifyContent: 'center' },
});
