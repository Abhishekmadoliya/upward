import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import * as Clipboard from 'expo-clipboard';
import { Download, Trash2, LogOut, ShieldCheck, Flame, Target, Droplets, Footprints } from 'lucide-react-native';
import { Screen, Card, Button, Input, Avatar, SectionHeader } from '../../src/components/ui';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { FadeInUp } from '../../src/components/ui/Motion';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { useAppStore } from '../../src/store/useAppStore';

export default function ClientProfileScreen() {
  const router = useRouter();
  const api = useMobileApiClient();
  const { signOut } = useAuth();
  const currentUser = useAppStore((s) => s.currentUser);
  const healthProfile = useAppStore((s) => s.healthProfile);
  const resetSession = useAppStore((s) => s.resetSession);
  const showToast = useAppStore((s) => s.showToast);

  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [dailyCalories, setDailyCalories] = useState('2000');
  const [dailyProteinG, setDailyProteinG] = useState('120');
  const [dailyWaterMl, setDailyWaterMl] = useState('2500');
  const [dailySteps, setDailySteps] = useState('8000');
  const [weeklyWorkoutDays, setWeeklyWorkoutDays] = useState('4');

  const [workoutEnabled, setWorkoutEnabled] = useState(true);
  const [mealEnabled, setMealEnabled] = useState(true);
  const [waterEnabled, setWaterEnabled] = useState(false);
  const [weighInEnabled, setWeighInEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getMyGoals();
        const g = res.data;
        if (g) {
          if (g.targetWeightKg) setTargetWeightKg(String(g.targetWeightKg));
          if (g.dailyCalories) setDailyCalories(String(g.dailyCalories));
          if (g.dailyProteinG) setDailyProteinG(String(g.dailyProteinG));
          setDailyWaterMl(String(g.dailyWaterMl || 2500));
          setDailySteps(String(g.dailySteps || 8000));
          setWeeklyWorkoutDays(String(g.weeklyWorkoutDays || 4));
          if (g.reminders) {
            setWorkoutEnabled(Boolean(g.reminders.workoutEnabled));
            setMealEnabled(Boolean(g.reminders.mealEnabled));
            setWaterEnabled(Boolean(g.reminders.waterEnabled));
            setWeighInEnabled(Boolean(g.reminders.weighInEnabled));
          }
        }
      } catch {
        // ignore
      }
    })();
  }, [api]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateMyGoals({
        targetWeightKg: Number(targetWeightKg) > 0 ? Number(targetWeightKg) : undefined,
        dailyCalories: Number(dailyCalories) > 0 ? Number(dailyCalories) : undefined,
        dailyProteinG: Number(dailyProteinG) > 0 ? Number(dailyProteinG) : undefined,
        dailyWaterMl: Math.max(500, Number(dailyWaterMl) || 2500),
        dailySteps: Math.max(1000, Number(dailySteps) || 8000),
        dailyActiveMinutes: 30,
        weeklyWorkoutDays: Math.min(7, Math.max(1, Number(weeklyWorkoutDays) || 4)),
        reminders: {
          workoutEnabled,
          workoutTime: '07:00',
          mealEnabled,
          waterEnabled,
          waterIntervalMin: 90,
          weighInEnabled,
          weighInDay: 'sunday',
        },
      });
      showToast('Goals & reminders saved!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.exportMyData();
      await Clipboard.setStringAsync(JSON.stringify(res.data, null, 2));
      showToast('DPDP data export copied to clipboard.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteRequest = () => {
    Alert.alert(
      'Request account deletion?',
      'Under India’s DPDP Act, this logs a deletion request for your health data and profile.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Request',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.requestAccountDeletion('Requested from Upward mobile app');
              showToast('Deletion request submitted.');
            } catch (err) {
              showToast(extractErrorMessage(err), 'error');
            }
          },
        },
      ]
    );
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Goals & Profile" subtitle="Targets, reminders & DPDP privacy" />
      <FadeInUp delay={30}>

      <Card theme={emeraldTheme} style={styles.identityCard}>
        <Avatar name={currentUser?.name} size={52} theme={emeraldTheme} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: emeraldTheme.ink }}>
            {currentUser?.name || 'Upward Athlete'}
          </Text>
          <Text style={{ fontSize: 12, color: emeraldTheme.inkMuted, marginTop: 2 }}>
            {healthProfile?.goal || 'General Fitness'} • {healthProfile?.foodPreference || 'veg'}
          </Text>
          <Text style={{ fontSize: 11, color: emeraldTheme.primaryDark, fontWeight: '700', marginTop: 3 }}>
            {healthProfile?.trainerId ? 'Connected to Coach' : 'Self-Guided Mode'}
          </Text>
        </View>
      </Card>
      </FadeInUp>

      <SectionHeader title="Daily Targets" theme={emeraldTheme} />
      {/* 2x2 Daily Targets Bento Summary Grid matching Screen 13 */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        {[
          { label: 'Calories', value: `${Number(dailyCalories || 0).toLocaleString()} kcal`, Icon: Flame, bg: '#FFF7ED', color: '#EA580C' },
          { label: 'Protein', value: `${dailyProteinG || 0} g`, Icon: Target, bg: '#E8F6E9', color: '#2E7D32' },
          { label: 'Water', value: `${Number(dailyWaterMl || 0).toLocaleString()} ml`, Icon: Droplets, bg: '#E0F2FE', color: '#0284C7' },
          { label: 'Steps', value: `${Number(dailySteps || 0).toLocaleString()} / day`, Icon: Footprints, bg: '#FEF3C7', color: '#D97706' },
        ].map((t) => (
          <Card key={t.label} theme={emeraldTheme} style={{ width: '48%', padding: 13 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
                <t.Icon size={14} color={t.color} />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: emeraldTheme.inkMuted }}>{t.label}</Text>
            </View>
            <Text style={{ fontSize: 17, fontWeight: '800', color: emeraldTheme.ink, marginTop: 8, fontVariant: ['tabular-nums'] }}>
              {t.value}
            </Text>
          </Card>
        ))}
      </View>

      <Card theme={emeraldTheme}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Calories (kcal)" keyboardType="number-pad" value={dailyCalories} onChangeText={setDailyCalories} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Protein (g)" keyboardType="number-pad" value={dailyProteinG} onChangeText={setDailyProteinG} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Water (ml)" keyboardType="number-pad" value={dailyWaterMl} onChangeText={setDailyWaterMl} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Steps" keyboardType="number-pad" value={dailySteps} onChangeText={setDailySteps} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input label="Target Weight (kg)" keyboardType="decimal-pad" value={targetWeightKg} onChangeText={setTargetWeightKg} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
          <Input label="Workouts / wk" keyboardType="number-pad" value={weeklyWorkoutDays} onChangeText={setWeeklyWorkoutDays} containerStyle={{ flex: 1 }} theme={emeraldTheme} />
        </View>
      </Card>

      <SectionHeader title="Reminders" theme={emeraldTheme} />
      <Card theme={emeraldTheme} style={{ gap: 12 }}>
        {[
          { label: 'Workout reminder (7:00 AM)', val: workoutEnabled, set: setWorkoutEnabled },
          { label: 'Meal check-in reminders', val: mealEnabled, set: setMealEnabled },
          { label: 'Hydration pings (90 min)', val: waterEnabled, set: setWaterEnabled },
          { label: 'Weekly weigh-in (Sunday)', val: weighInEnabled, set: setWeighInEnabled },
        ].map((r) => (
          <View key={r.label} style={styles.switchRow}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: emeraldTheme.ink }}>{r.label}</Text>
            <Switch
              value={r.val}
              onValueChange={r.set}
              trackColor={{ false: '#DDE5DE', true: '#86EFAC' }}
              thumbColor={r.val ? emeraldTheme.primary : '#FFFFFF'}
            />
          </View>
        ))}
      </Card>

      <Button label="Save Goals & Reminders" onPress={handleSave} loading={saving} size="lg" style={{ marginTop: 16 }} />

      <SectionHeader title="Privacy (DPDP Act)" theme={emeraldTheme} />
      <Card theme={emeraldTheme} style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={18} color={emeraldTheme.primaryDark} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.ink }}>
            Your health data belongs to you
          </Text>
        </View>
        <Button
          label="Export My Data (JSON)"
          variant="outline"
          size="sm"
          icon={<Download size={15} color={emeraldTheme.ink} />}
          onPress={handleExport}
        />
        <Button
          label="Request Account Deletion"
          variant="danger"
          size="sm"
          icon={<Trash2 size={15} color={emeraldTheme.danger} />}
          onPress={handleDeleteRequest}
        />
      </Card>

      <Button
        label="Sign Out"
        variant="dark"
        icon={<LogOut size={16} color="#FFFFFF" />}
        style={{ marginTop: 18, marginBottom: 12 }}
        onPress={async () => {
          await signOut();
          resetSession();
          router.replace('/(auth)/sign-in');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
