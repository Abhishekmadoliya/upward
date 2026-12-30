import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Footprints } from 'lucide-react-native';
import type { ActivityLog } from '@fitpro/shared-types';
import { Screen, Card, Button, Input, SectionHeader } from '../../src/components/ui';
import { FadeInUp } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { addDays, toISODate } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

export default function ActivityScreen() {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const today = toISODate();
  const [steps, setSteps] = useState('0');
  const [distanceKm, setDistanceKm] = useState('0');
  const [activeMinutes, setActiveMinutes] = useState('0');
  const [caloriesBurned, setCaloriesBurned] = useState('0');
  const [goalSteps, setGoalSteps] = useState(8000);
  const [recent, setRecent] = useState<ActivityLog[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [aRes, gRes] = await Promise.allSettled([
        api.getActivityLogs(addDays(today, -6), today),
        api.getMyGoals(),
      ]);
      if (aRes.status === 'fulfilled') {
        const list = aRes.value.data || [];
        setRecent(list);
        const t = list.find((l) => l.date === today);
        if (t) {
          setSteps(String(t.steps || 0));
          setDistanceKm(String(t.distanceKm || 0));
          setActiveMinutes(String(t.activeMinutes || 0));
          setCaloriesBurned(String(t.caloriesBurned || 0));
        }
      }
      if (gRes.status === 'fulfilled' && gRes.value.data?.dailySteps) {
        setGoalSteps(gRes.value.data.dailySteps);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.upsertActivityLog(today, {
        steps: Math.max(0, Math.round(Number(steps) || 0)),
        distanceKm: Math.max(0, Number(distanceKm) || 0),
        activeMinutes: Math.max(0, Math.round(Number(activeMinutes) || 0)),
        caloriesBurned: Math.max(0, Number(caloriesBurned) || 0),
        source: 'manual',
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Activity saved!');
      void load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const pct = Math.min(100, Math.round(((Number(steps) || 0) / Math.max(1, goalSteps)) * 100));

  return (
    <Screen theme={emeraldTheme} keyboardAware>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Daily Activity" subtitle={`Goal: ${goalSteps.toLocaleString()} steps`} />
      <FadeInUp delay={30}>

      <Card theme={emeraldTheme} style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.iconWrap}>
            <Footprints size={24} color="#D97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: emeraldTheme.ink }}>
              {(Number(steps) || 0).toLocaleString()}
            </Text>
            <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, fontWeight: '600' }}>
              {pct}% of today’s step goal
            </Text>
          </View>
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {[1000, 2500, 5000].map((add) => (
            <TouchableOpacity
              key={add}
              onPress={() => {
                void Haptics.selectionAsync();
                setSteps(String((Number(steps) || 0) + add));
              }}
              style={styles.quickBtn}
            >
              <Text style={styles.quickBtnText}>+{add}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>
      </FadeInUp>

      <Card theme={emeraldTheme}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Steps" keyboardType="number-pad" value={steps} onChangeText={setSteps} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Distance (km)" keyboardType="decimal-pad" value={distanceKm} onChangeText={setDistanceKm} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Active minutes" keyboardType="number-pad" value={activeMinutes} onChangeText={setActiveMinutes} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Calories burned" keyboardType="number-pad" value={caloriesBurned} onChangeText={setCaloriesBurned} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <Button label="Save Today’s Activity" onPress={handleSave} loading={saving} size="lg" />
      </Card>

      <SectionHeader title="Last 7 Days" theme={emeraldTheme} />
      <Card theme={emeraldTheme}>
        <View style={styles.weekChart}>
          {Array.from({ length: 7 }).map((_, i) => {
            const iso = addDays(today, -(6 - i));
            const row = recent.find((r) => r.date === iso);
            const hPct = Math.min(100, Math.round(((row?.steps || 0) / Math.max(1, goalSteps)) * 100));
            return (
              <View key={iso} style={{ alignItems: 'center', flex: 1 }}>
                <View style={styles.colTrack}>
                  <View style={[styles.colFill, { height: `${Math.max(4, hPct)}%` }]} />
                </View>
                <Text style={{ fontSize: 10, fontWeight: '700', color: emeraldTheme.inkMuted, marginTop: 6 }}>
                  {iso.slice(8)}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: '#FEF3C7', overflow: 'hidden', marginTop: 14 },
  barFill: { height: 10, borderRadius: 5, backgroundColor: '#D97706' },
  quickBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F4F7F5',
    borderWidth: 1,
    borderColor: '#E4ECE6',
    alignItems: 'center',
  },
  quickBtnText: { fontSize: 13, fontWeight: '800', color: '#101828' },
  weekChart: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 8 },
  colTrack: { width: 22, height: 96, borderRadius: 11, backgroundColor: '#EEF3F0', justifyContent: 'flex-end', overflow: 'hidden' },
  colFill: { width: '100%', backgroundColor: '#4EA854', borderRadius: 11 },
});
