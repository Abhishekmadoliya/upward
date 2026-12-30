import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Check, Trash2, Edit3, Copy, Dumbbell, Utensils } from 'lucide-react-native';
import type { DietPlan, WorkoutPlan } from '@fitpro/shared-types';
import { Screen, Card, Badge, Button, SectionHeader, Skeleton } from '../../src/components/ui';
import { FadeInUp, PulseView } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern, VectorBowlArt, VectorDumbbellArt } from '../../src/components/visuals/VectorArt';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { normalizeId } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

export default function MyPlansScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<'workout' | 'diet'>(params.tab === 'diet' ? 'diet' : 'workout');
  const [loading, setLoading] = useState(true);
  const [myWorkouts, setMyWorkouts] = useState<WorkoutPlan[]>([]);
  const [workoutPrograms, setWorkoutPrograms] = useState<WorkoutPlan[]>([]);
  const [myDiets, setMyDiets] = useState<DietPlan[]>([]);
  const [dietPrograms, setDietPrograms] = useState<DietPlan[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mw, wp, md, dp] = await Promise.allSettled([
        api.getMyWorkoutPlans(),
        api.getWorkoutPrograms(),
        api.getMyDietPlans(),
        api.getDietPrograms(),
      ]);
      if (mw.status === 'fulfilled') setMyWorkouts(mw.value.data || []);
      if (wp.status === 'fulfilled') setWorkoutPrograms(wp.value.data || []);
      if (md.status === 'fulfilled') setMyDiets(md.value.data || []);
      if (dp.status === 'fulfilled') setDietPrograms(dp.value.data || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [api, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const activateWorkout = async (id: string) => {
    try {
      await api.activateMyWorkoutPlan(id);
      showToast('Workout plan activated!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const activateDiet = async (id: string) => {
    try {
      await api.activateMyDietPlan(id);
      showToast('Diet plan activated!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const cloneWorkout = async (id: string) => {
    try {
      await api.cloneWorkoutProgram(id);
      showToast('Starter workout added to My Plans!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const cloneDiet = async (id: string) => {
    try {
      await api.cloneDietProgram(id);
      showToast('Starter diet added to My Plans!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const deletePlan = (id: string, kind: 'workout' | 'diet') => {
    Alert.alert('Delete plan?', 'This removes the personal plan from your library.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (kind === 'workout') await api.deleteMyWorkoutPlan(id);
            else await api.deleteMyDietPlan(id);
            showToast('Plan deleted');
            void load();
          } catch (err) {
            showToast(extractErrorMessage(err), 'error');
          }
        },
      },
    ]);
  };

  return (
    <Screen theme={emeraldTheme} refreshing={loading} onRefresh={load}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader
        title="My Plans"
        subtitle="Create, edit & switch personal routines"
        right={
          <TouchableOpacity
            onPress={() =>
              router.push(
                tab === 'workout'
                  ? '/(client-stack)/workout-plan-editor'
                  : '/(client-stack)/diet-plan-editor'
              )
            }
            style={styles.addBtn}
          >
            <Plus size={19} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <View style={styles.tabSwitch}>
        <TouchableOpacity
          onPress={() => setTab('workout')}
          style={[styles.tabBtn, tab === 'workout' && styles.tabBtnActive]}
        >
          <Dumbbell size={15} color={tab === 'workout' ? '#101828' : '#667085'} />
          <Text style={[styles.tabText, tab === 'workout' && styles.tabTextActive]}>Workouts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTab('diet')}
          style={[styles.tabBtn, tab === 'diet' && styles.tabBtnActive]}
        >
          <Utensils size={15} color={tab === 'diet' ? '#101828' : '#667085'} />
          <Text style={[styles.tabText, tab === 'diet' && styles.tabTextActive]}>Diets</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <PulseView style={{ gap: 12 }}>
          <Skeleton height={110} radius={22} />
          <Skeleton height={110} radius={22} />
        </PulseView>
      ) : tab === 'workout' ? (
        <>
          <SectionHeader title={`My Workout Plans (${myWorkouts.length})`} theme={emeraldTheme} />
          {myWorkouts.length === 0 ? (
            <FadeInUp>
              <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 26 }}>
                <VectorDumbbellArt size={84} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink, marginTop: 10 }}>
                  No personal workout plans yet
                </Text>
                <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 4, maxWidth: 250 }}>
                  Build a multi-day routine from scratch or clone a starter program below.
                </Text>
                <Button
                  label="Build Workout Plan"
                  size="sm"
                  fullWidth={false}
                  style={{ marginTop: 14 }}
                  onPress={() => router.push('/(client-stack)/workout-plan-editor')}
                />
              </Card>
            </FadeInUp>
          ) : (
            <View style={{ gap: 10 }}>
              {myWorkouts.map((p) => {
                const pid = normalizeId(p);
                return (
                  <Card key={pid} theme={emeraldTheme} tinted={Boolean(p.isActive)}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink }}>{p.name}</Text>
                        <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                          {p.days?.length || 0} day{(p.days?.length || 0) === 1 ? '' : 's'} • {p.level || 'all levels'}
                        </Text>
                      </View>
                      {p.isActive ? <Badge label="Active" tone="success" theme={emeraldTheme} /> : null}
                    </View>
                    <View style={styles.actionRow}>
                      {!p.isActive ? (
                        <Button
                          label="Activate"
                          size="sm"
                          fullWidth={false}
                          icon={<Check size={13} color="#FFFFFF" />}
                          onPress={() => activateWorkout(pid)}
                        />
                      ) : null}
                      <Button
                        label="Edit"
                        size="sm"
                        variant="outline"
                        fullWidth={false}
                        icon={<Edit3 size={13} color={emeraldTheme.ink} />}
                        onPress={() => router.push(`/(client-stack)/workout-plan-editor?id=${pid}`)}
                      />
                      <TouchableOpacity onPress={() => deletePlan(pid, 'workout')} style={styles.delBtn}>
                        <Trash2 size={15} color={emeraldTheme.danger} />
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <SectionHeader title="Starter Programs" theme={emeraldTheme} />
          <View style={{ gap: 10 }}>
            {workoutPrograms.map((p) => {
              const pid = normalizeId(p);
              return (
                <Card key={pid} theme={emeraldTheme}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>{p.name}</Text>
                  <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                    {p.days?.length || 0} days • {p.category || 'strength'} • {p.level || 'beginner'}
                  </Text>
                  <Button
                    label="Clone to My Plans"
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    icon={<Copy size={13} color={emeraldTheme.primaryDark} />}
                    onPress={() => cloneWorkout(pid)}
                    style={{ marginTop: 10 }}
                  />
                </Card>
              );
            })}
          </View>
        </>
      ) : (
        <>
          <SectionHeader title={`My Diet Plans (${myDiets.length})`} theme={emeraldTheme} />
          {myDiets.length === 0 ? (
            <FadeInUp>
              <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 26 }}>
                <VectorBowlArt size={84} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink, marginTop: 10 }}>
                  No personal diet plans yet
                </Text>
                <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center', marginTop: 4, maxWidth: 250 }}>
                  Create a daily or weekly (Mon–Sun) Indian meal plan right on your phone.
                </Text>
                <Button
                  label="Build Diet Plan"
                  size="sm"
                  fullWidth={false}
                  style={{ marginTop: 14 }}
                  onPress={() => router.push('/(client-stack)/diet-plan-editor')}
                />
              </Card>
            </FadeInUp>
          ) : (
            <View style={{ gap: 10 }}>
              {myDiets.map((p) => {
                const pid = normalizeId(p);
                return (
                  <Card key={pid} theme={emeraldTheme} tinted={Boolean(p.isActive)}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ fontSize: 16, fontWeight: '800', color: emeraldTheme.ink }}>{p.name}</Text>
                        <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                          {Math.round(p.totalCalories || p.targetCalories || 0)} kcal •{' '}
                          {p.days?.length ? `Weekly (${p.days.length}d)` : 'Daily'}
                        </Text>
                      </View>
                      {p.isActive ? <Badge label="Active" tone="success" theme={emeraldTheme} /> : null}
                    </View>
                    <View style={styles.actionRow}>
                      {!p.isActive ? (
                        <Button
                          label="Activate"
                          size="sm"
                          fullWidth={false}
                          icon={<Check size={13} color="#FFFFFF" />}
                          onPress={() => activateDiet(pid)}
                        />
                      ) : null}
                      <Button
                        label="Edit"
                        size="sm"
                        variant="outline"
                        fullWidth={false}
                        icon={<Edit3 size={13} color={emeraldTheme.ink} />}
                        onPress={() => router.push(`/(client-stack)/diet-plan-editor?id=${pid}`)}
                      />
                      <TouchableOpacity onPress={() => deletePlan(pid, 'diet')} style={styles.delBtn}>
                        <Trash2 size={15} color={emeraldTheme.danger} />
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <SectionHeader title="Starter Diet Templates" theme={emeraldTheme} />
          <View style={{ gap: 10 }}>
            {dietPrograms.map((p) => {
              const pid = normalizeId(p);
              return (
                <Card key={pid} theme={emeraldTheme}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: emeraldTheme.ink }}>{p.name}</Text>
                  <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
                    {Math.round(p.totalCalories || p.targetCalories || 0)} kcal • P {Math.round(p.totalProtein || 0)}g
                  </Text>
                  <Button
                    label="Clone to My Plans"
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    icon={<Copy size={13} color={emeraldTheme.primaryDark} />}
                    onPress={() => cloneDiet(pid)}
                    style={{ marginTop: 10 }}
                  />
                </Card>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4EA854', alignItems: 'center', justifyContent: 'center' },
  tabSwitch: { flexDirection: 'row', backgroundColor: '#E5ECE7', borderRadius: 999, padding: 4, marginBottom: 8 },
  tabBtn: { flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 9, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#667085' },
  tabTextActive: { color: '#101828' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  delBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
});
