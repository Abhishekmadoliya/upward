import React, { useEffect, useMemo, useState } from 'react';
import { Image, ImageSourcePropType, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Check, Timer, X, Flag, Play } from 'lucide-react-native';
import { WorkoutLogSource, WorkoutLogStatus } from '@fitpro/constants';
import type { WorkoutPlan } from '@fitpro/shared-types';
import { Screen, Card, Button, Badge, SheetModal, Input, Skeleton } from '../../src/components/ui';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme, tabularNums } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { extractYouTubeThumbnail } from '../../src/lib/media';
import { getMuscleFallbackSource, resolveImageSource } from '../../src/lib/localMedia';
import { formatSeconds, getIsoWeekday, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

interface EditableSet {
  setNumber: number;
  targetReps: number;
  targetWeightKg?: number;
  actualReps: string;
  actualWeightKg: string;
  isCompleted: boolean;
}

interface EditableExercise {
  exerciseId: string;
  exerciseName: string;
  restSeconds: number;
  notes?: string;
  thumbnailSource: ImageSourcePropType;
  videoUrl?: string;
  sets: EditableSet[];
}

export default function WorkoutActiveScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string; dayIndex?: string }>();
  const api = useMobileApiClient();
  const activePlanSource = useAppStore((s) => s.activePlanSource);
  const showToast = useAppStore((s) => s.showToast);

  const date = params.date || toISODate();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [dayName, setDayName] = useState('Workout Session');
  const [exercises, setExercises] = useState<EditableExercise[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restTotal, setRestTotal] = useState(60);
  const [restSecLeft, setRestSecLeft] = useState(0);
  const [saving, setSaving] = useState(false);

  const [skipOpen, setSkipOpen] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  useEffect(() => {
    const iv = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (restSecLeft <= 0) return;
    const iv = setInterval(() => {
      setRestSecLeft((s) => {
        if (s <= 1) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [restSecLeft]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await api.getTodayWorkout(date, activePlanSource);
        const p = res.data.plan;
        setPlan(p);
        if (p?.days?.length) {
          const explicitIdx = params.dayIndex !== undefined ? Number(params.dayIndex) : -1;
          const wd = getIsoWeekday(date);
          const dayObj =
            explicitIdx >= 0 && p.days[explicitIdx]
              ? p.days[explicitIdx]
              : p.days.find((d) => d.dayOfWeek === wd) || p.days[0];
          setDayName(dayObj.dayName || p.name);
          setExercises(
            (dayObj.exercises || []).map((item, idx) => ({
              exerciseId: item.exerciseId,
              exerciseName: item.exercise?.name || `Exercise ${idx + 1}`,
              restSeconds: item.restSeconds || 60,
              notes: item.notes,
              thumbnailSource:
                resolveImageSource(item.videos?.[0]?.thumbnailUrl) ||
                resolveImageSource((item.exercise as any)?.imageUrl) ||
                resolveImageSource(item.exercise?.media?.thumbnailUrl) ||
                resolveImageSource(extractYouTubeThumbnail(item.videos?.[0]?.url || item.exercise?.videoUrl)) ||
                getMuscleFallbackSource(item.exercise?.muscleGroup),
              videoUrl: item.videos?.[0]?.url || item.exercise?.videoUrl,
              sets: (item.sets || []).map((s, sIdx) => ({
                setNumber: s.setNumber || sIdx + 1,
                targetReps: s.targetReps || 10,
                targetWeightKg: s.targetWeightKg,
                actualReps: String(s.targetReps || 10),
                actualWeightKg: s.targetWeightKg ? String(s.targetWeightKg) : '',
                isCompleted: false,
              })),
            }))
          );
        }
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [activePlanSource, api, date, params.dayIndex, showToast]);

  const completedSetsCount = useMemo(
    () => exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.isCompleted).length, 0),
    [exercises]
  );
  const totalSetsCount = useMemo(
    () => exercises.reduce((sum, ex) => sum + ex.sets.length, 0),
    [exercises]
  );

  const toggleSet = (exIdx: number, setIdx: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextSets = ex.sets.map((s, j) =>
          j === setIdx ? { ...s, isCompleted: !s.isCompleted } : s
        );
        if (!ex.sets[setIdx].isCompleted && ex.restSeconds > 0) {
          setRestTotal(ex.restSeconds);
          setRestSecLeft(ex.restSeconds);
        }
        return { ...ex, sets: nextSets };
      })
    );
  };

  const updateSetField = (exIdx: number, setIdx: number, field: 'actualReps' | 'actualWeightKg', value: string) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s)),
            }
      )
    );
  };

  const handleFinish = async (status: WorkoutLogStatus = WorkoutLogStatus.COMPLETED) => {
    setSaving(true);
    try {
      await api.logWorkout({
        planId: plan?.id || null,
        title: dayName,
        source: plan ? WorkoutLogSource.PLAN : WorkoutLogSource.QUICK,
        date,
        status,
        durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
        notes: sessionNotes.trim() || undefined,
        skipReason: status === WorkoutLogStatus.SKIPPED ? skipReason.trim() || 'Skipped' : undefined,
        exercises:
          status === WorkoutLogStatus.SKIPPED
            ? []
            : exercises.map((ex) => ({
                exerciseId: ex.exerciseId,
                exerciseName: ex.exerciseName,
                sets: ex.sets.map((s) => ({
                  setNumber: s.setNumber,
                  targetReps: s.targetReps,
                  targetWeightKg: s.targetWeightKg,
                  actualReps: Math.max(0, Number(s.actualReps) || 0),
                  actualWeightKg: s.actualWeightKg ? Number(s.actualWeightKg) : undefined,
                  isCompleted: s.isCompleted,
                })),
              })),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(status === WorkoutLogStatus.SKIPPED ? 'Session skipped logged' : 'Workout completed! Great job.');
      router.back();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware contentStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}>
      <StackHeader
        title={dayName}
        right={
          <TouchableOpacity onPress={() => setSkipOpen(true)} style={styles.skipBtn}>
            <Flag size={16} color={emeraldTheme.danger} />
          </TouchableOpacity>
        }
      />

      {/* Live Pill matching Screen 05 */}
      <View style={styles.livePillWrap}>
        <View style={styles.livePill}>
          <Text style={[styles.livePillText, tabularNums]}>
            {formatSeconds(elapsedSec)} · {completedSetsCount}/{totalSetsCount} sets
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={{ gap: 12, marginTop: 10 }}>
          <Skeleton height={180} radius={24} />
          <Skeleton height={180} radius={24} />
        </View>
      ) : exercises.length === 0 ? (
        <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink }}>No exercises scheduled</Text>
          <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 6 }}>
            Mark this quick session complete or pick a plan from My Plans.
          </Text>
          <Button
            label="Browse My Plans"
            variant="secondary"
            fullWidth={false}
            size="sm"
            style={{ marginTop: 14 }}
            onPress={() => router.replace('/(client-stack)/my-plans?tab=workout')}
          />
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {exercises.map((ex, exIdx) => {
            const doneCount = ex.sets.filter((s) => s.isCompleted).length;
            return (
              <Card key={`${ex.exerciseId}-${exIdx}`} theme={emeraldTheme} style={{ padding: 14 }}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => (ex.videoUrl ? Linking.openURL(ex.videoUrl).catch(() => {}) : undefined)}
                  style={styles.demoWrap}
                >
                  <Image source={ex.thumbnailSource} style={[StyleSheet.absoluteFill, styles.demoImg]} />
                  <View style={styles.demoPlay}>
                    <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                  <View style={styles.demoBadge}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>Demo</Text>
                  </View>
                </TouchableOpacity>

                <View style={styles.exHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink }}>
                      {exIdx + 1}. {ex.exerciseName}
                    </Text>
                    <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                      Rest {ex.restSeconds}s {ex.notes ? `· ${ex.notes}` : ''}
                    </Text>
                  </View>
                  <Badge
                    label={`${doneCount}/${ex.sets.length} done`}
                    tone={doneCount === ex.sets.length ? 'success' : 'neutral'}
                    theme={emeraldTheme}
                  />
                </View>

                <View style={styles.tableHeader}>
                  <Text style={[styles.colHead, { width: 34, textAlign: 'center' }]}>SET</Text>
                  <Text style={[styles.colHead, { flex: 1, textAlign: 'center' }]}>KG</Text>
                  <Text style={[styles.colHead, { flex: 1, textAlign: 'center' }]}>REPS</Text>
                  <Text style={[styles.colHead, { width: 42, textAlign: 'center' }]}>DONE</Text>
                </View>

                {ex.sets.map((s, sIdx) => (
                  <View
                    key={s.setNumber}
                    style={[
                      styles.setRow,
                      s.isCompleted && { backgroundColor: emeraldTheme.surfaceTint, borderRadius: 12 },
                    ]}
                  >
                    <Text style={[{ width: 34, fontSize: 13, fontWeight: '800', color: emeraldTheme.inkSecondary, textAlign: 'center' }, tabularNums]}>
                      {s.setNumber}
                    </Text>
                    <TextInput
                      style={[styles.numInput, tabularNums]}
                      keyboardType="decimal-pad"
                      placeholder={s.targetWeightKg ? String(s.targetWeightKg) : 'BW'}
                      placeholderTextColor="#94A3B8"
                      value={s.actualWeightKg}
                      onChangeText={(v) => updateSetField(exIdx, sIdx, 'actualWeightKg', v)}
                    />
                    <TextInput
                      style={[styles.numInput, tabularNums]}
                      keyboardType="number-pad"
                      placeholder={String(s.targetReps)}
                      placeholderTextColor="#94A3B8"
                      value={s.actualReps}
                      onChangeText={(v) => updateSetField(exIdx, sIdx, 'actualReps', v)}
                    />
                    <TouchableOpacity
                      onPress={() => toggleSet(exIdx, sIdx)}
                      style={[
                        styles.checkBox,
                        s.isCompleted && { backgroundColor: emeraldTheme.primary, borderColor: emeraldTheme.primary },
                      ]}
                    >
                      {s.isCompleted ? <Check size={16} color="#FFFFFF" strokeWidth={3} /> : null}
                    </TouchableOpacity>
                  </View>
                ))}
              </Card>
            );
          })}

          <Card theme={emeraldTheme} style={{ padding: 14 }}>
            <Input
              label="Session notes (optional)"
              placeholder="Felt strong today, slight soreness on left knee..."
              value={sessionNotes}
              onChangeText={setSessionNotes}
              multiline
              containerStyle={{ marginBottom: 0 }}
              theme={emeraldTheme}
            />
          </Card>

          <Button
            label="Finish & Save Workout"
            onPress={() => handleFinish(WorkoutLogStatus.COMPLETED)}
            loading={saving}
            size="lg"
            icon={<Check size={18} color="#FFFFFF" />}
          />
        </View>
      )}

      {/* Sticky Bottom Rest Timer Bar matching Screen 05 */}
      {restSecLeft > 0 ? (
        <View style={styles.restBar}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Timer size={16} color="#86EFAC" />
              <Text style={[{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }, tabularNums]}>
                Rest  {formatSeconds(restSecLeft)}
              </Text>
            </View>
            <View style={styles.restTrack}>
              <View
                style={[
                  styles.restFill,
                  { width: `${Math.min(100, Math.round((restSecLeft / Math.max(1, restTotal)) * 100))}%` },
                ]}
              />
            </View>
          </View>
          <TouchableOpacity onPress={() => setRestSecLeft((s) => s + 30)} style={styles.restChip}>
            <Text style={styles.restChipText}>+30s</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setRestSecLeft(0)} style={styles.restChip}>
            <Text style={styles.restChipText}>Skip</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <SheetModal
        visible={skipOpen}
        onClose={() => setSkipOpen(false)}
        title="Skip today’s workout"
        subtitle="Give your coach honest context so plans can adapt."
        theme={emeraldTheme}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['Knee / joint pain', 'Sick / unwell', 'Travel', 'Late at work', 'Need recovery'].map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setSkipReason(r)}
              style={[
                styles.reasonChip,
                skipReason === r && { backgroundColor: emeraldTheme.ink, borderColor: emeraldTheme.ink },
              ]}
            >
              <Text style={[{ fontSize: 12, fontWeight: '700', color: emeraldTheme.inkSecondary }, skipReason === r && { color: '#FFFFFF' }]}>
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input
          label="Details"
          placeholder="Add a brief note..."
          value={skipReason}
          onChangeText={setSkipReason}
          theme={emeraldTheme}
        />
        <Button
          label="Log as Skipped"
          variant="danger"
          loading={saving}
          onPress={() => handleFinish(WorkoutLogStatus.SKIPPED)}
        />
      </SheetModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  skipBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePillWrap: { alignItems: 'center', marginBottom: 12 },
  livePill: {
    backgroundColor: '#101828',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  livePillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  demoWrap: {
    height: 118,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: '#101828',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoImg: { opacity: 0.78 },
  demoPlay: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(16,24,40,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBadge: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    backgroundColor: 'rgba(16,24,40,0.76)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  exHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  tableHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, marginBottom: 6, gap: 8 },
  colHead: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.6 },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  numInput: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#101828',
  },
  checkBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#101828',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    elevation: 10,
  },
  restTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginTop: 6,
  },
  restFill: { height: 4, borderRadius: 2, backgroundColor: '#4EA854' },
  restChip: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  restChipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
});
