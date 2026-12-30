import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Dumbbell, Send, Utensils } from 'lucide-react-native';
import type { DietPlan, WorkoutPlan } from '@fitpro/shared-types';
import { emeraldTheme, forestTheme } from '../../theme/tokens';
import { SheetModal, Badge } from '../ui';
import { extractErrorMessage, useMobileApiClient } from '../../lib/api';
import { normalizeId } from '../../lib/date';
import { useAppStore } from '../../store/useAppStore';

function dedupeById<T>(plans: (T | null | undefined)[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const p of plans) {
    if (!p) continue;
    const id = normalizeId(p as any);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(p);
  }
  return out;
}

export function SharePlanSheet({
  visible,
  variant = 'trainer',
  onClose,
  onSelect,
}: {
  visible: boolean;
  variant?: 'client' | 'trainer';
  onClose: () => void;
  onSelect: (payload: {
    planType: 'workout' | 'diet';
    planId: string;
    assignToClient: boolean;
  }) => Promise<void>;
}) {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);
  const isTrainer = variant === 'trainer';
  const theme = isTrainer ? forestTheme : emeraldTheme;

  const [tab, setTab] = useState<'workout' | 'diet'>('workout');
  const [assignToClient, setAssignToClient] = useState(isTrainer);
  const [workouts, setWorkouts] = useState<WorkoutPlan[]>([]);
  const [diets, setDiets] = useState<DietPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    if (isTrainer) {
      Promise.allSettled([api.getWorkoutPlans(), api.getDietPlans()])
        .then(([wRes, dRes]) => {
          if (wRes.status === 'fulfilled') setWorkouts(wRes.value.data || []);
          if (dRes.status === 'fulfilled') setDiets(dRes.value.data || []);
        })
        .finally(() => setLoading(false));
    } else {
      Promise.allSettled([
        api.getMyWorkoutPlans(),
        api.getTodayWorkout(),
        api.getMyDietPlans(),
        api.getTodayDiet(),
      ])
        .then(([myW, todayW, myD, todayD]) => {
          const wList: (WorkoutPlan | null | undefined)[] = [];
          if (todayW.status === 'fulfilled') {
            wList.push(todayW.value.data?.coachPlan, todayW.value.data?.plan, todayW.value.data?.personalPlan);
          }
          if (myW.status === 'fulfilled' && Array.isArray(myW.value.data)) {
            wList.push(...myW.value.data);
          }
          setWorkouts(dedupeById(wList));

          const dList: (DietPlan | null | undefined)[] = [];
          if (todayD.status === 'fulfilled') {
            dList.push(todayD.value.data?.coachPlan, todayD.value.data?.plan, todayD.value.data?.personalPlan);
          }
          if (myD.status === 'fulfilled' && Array.isArray(myD.value.data)) {
            dList.push(...myD.value.data);
          }
          setDiets(dedupeById(dList));
        })
        .finally(() => setLoading(false));
    }
  }, [api, isTrainer, visible]);

  const handlePick = async (planType: 'workout' | 'diet', planId: string) => {
    setSendingId(planId);
    try {
      await onSelect({
        planType,
        planId,
        assignToClient: isTrainer ? assignToClient : false,
      });
      onClose();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not share plan.'), 'error');
    } finally {
      setSendingId(null);
    }
  };

  const items = tab === 'workout' ? workouts : diets;

  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      title={isTrainer ? 'Share coaching plan' : 'Share my plan'}
      subtitle={
        isTrainer
          ? 'Send an interactive card straight into the chat'
          : 'Send your workout or diet plan for your coach to review'
      }
      theme={theme}
    >
      <View style={[styles.tabSwitch, { backgroundColor: theme.surfaceMuted }]}>
        <TouchableOpacity
          onPress={() => setTab('workout')}
          style={[styles.tabBtn, tab === 'workout' && styles.tabBtnActive]}
        >
          <Dumbbell size={14} color={tab === 'workout' ? theme.ink : theme.inkMuted} />
          <Text style={[styles.tabText, { color: tab === 'workout' ? theme.ink : theme.inkMuted }]}>
            Workouts ({workouts.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTab('diet')}
          style={[styles.tabBtn, tab === 'diet' && styles.tabBtnActive]}
        >
          <Utensils size={14} color={tab === 'diet' ? theme.ink : theme.inkMuted} />
          <Text style={[styles.tabText, { color: tab === 'diet' ? theme.ink : theme.inkMuted }]}>
            Diets ({diets.length})
          </Text>
        </TouchableOpacity>
      </View>

      {isTrainer ? (
        <View style={styles.assignRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: forestTheme.ink }}>
              Also assign as client’s active plan
            </Text>
            <Text style={{ fontSize: 11.5, color: forestTheme.inkMuted, marginTop: 1 }}>
              Clones the template onto their Today screen immediately.
            </Text>
          </View>
          <Switch
            value={assignToClient}
            onValueChange={setAssignToClient}
            trackColor={{ false: '#CBD5E1', true: '#5EEAD4' }}
            thumbColor={assignToClient ? forestTheme.primary : '#FFFFFF'}
          />
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} style={{ marginVertical: 28 }} />
      ) : items.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme.inkMuted, textAlign: 'center', marginVertical: 24 }}>
          {isTrainer
            ? `No ${tab} plans found yet. Create one on Upward Web first.`
            : `No ${tab} plans yet. Create one in My Plans first or ask your coach to assign one.`}
        </Text>
      ) : (
        <View style={{ gap: 8, marginTop: 8 }}>
          {items.map((plan) => {
            const pid = normalizeId(plan);
            const busy = sendingId === pid;
            const summary =
              tab === 'workout'
                ? `${(plan as WorkoutPlan).days?.length || 0} day(s)`
                : `${Math.round((plan as DietPlan).targetCalories || (plan as DietPlan).totalCalories || 0)} kcal`;
            const isCoachAssigned = !isTrainer && (plan as any).ownerType === 'trainer';
            return (
              <TouchableOpacity
                key={pid}
                onPress={() => handlePick(tab, pid)}
                disabled={Boolean(sendingId)}
                style={[
                  styles.planRow,
                  { borderColor: theme.border, borderRadius: isTrainer ? 12 : 16 },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: '700', color: theme.ink }}>
                    {plan.name}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge label={summary} tone="neutral" theme={theme} />
                    {isTrainer && plan.isTemplate ? (
                      <Badge label="Template" tone="primary" theme={theme} />
                    ) : null}
                    {isCoachAssigned ? (
                      <Badge label="Coach Plan" tone="primary" theme={theme} />
                    ) : null}
                  </View>
                </View>
                <View style={[styles.sendCircle, { backgroundColor: theme.primary }]}>
                  {busy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Send size={14} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  tabSwitch: { flexDirection: 'row', borderRadius: 10, padding: 3, marginBottom: 12 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8 },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 13, fontWeight: '700' },
  assignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4F2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    padding: 12,
  },
  sendCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
