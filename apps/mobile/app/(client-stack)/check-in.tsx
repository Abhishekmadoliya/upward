import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { CheckIn } from '@fitpro/shared-types';
import { Screen, Card, Button, Input, SectionHeader } from '../../src/components/ui';
import { FadeInUp } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { emeraldTheme } from '../../src/theme/tokens';
import { extractErrorMessage, useMobileApiClient } from '../../src/lib/api';
import { getMondayOfWeek } from '../../src/lib/date';
import { useAppStore } from '../../src/store/useAppStore';

function ScorePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: emeraldTheme.inkSecondary }}>{label}</Text>
        <Text style={{ fontSize: 13, fontWeight: '800', color: emeraldTheme.primaryDark }}>{value}/5</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n;
          return (
            <TouchableOpacity
              key={n}
              onPress={() => {
                void Haptics.selectionAsync();
                onChange(n);
              }}
              style={[
                styles.scoreBtn,
                active && { backgroundColor: emeraldTheme.primary, borderColor: emeraldTheme.primary },
              ]}
            >
              <Text style={[styles.scoreText, active && { color: '#FFFFFF' }]}>{n}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function CheckInScreen() {
  const api = useMobileApiClient();
  const showToast = useAppStore((s) => s.showToast);

  const [energy, setEnergy] = useState(4);
  const [sleep, setSleep] = useState(4);
  const [stress, setStress] = useState(2);
  const [hunger, setHunger] = useState(3);
  const [adherence, setAdherence] = useState(4);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<CheckIn[]>([]);

  const loadHistory = async () => {
    try {
      const res = await api.getMyProgress();
      setHistory(res.data.checkIns || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await api.submitCheckIn({
        weekOf: getMondayOfWeek(),
        energyLevel: energy,
        sleepQuality: sleep,
        stressLevel: stress,
        hungerLevel: hunger,
        planAdherenceSelfScore: adherence,
        notes: notes.trim() || undefined,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setNotes('');
      showToast('Weekly check-in submitted!');
      void loadHistory();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen theme={emeraldTheme} keyboardAware>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Weekly Check-in" subtitle={`Week of ${getMondayOfWeek()}`} />
      <FadeInUp delay={40}>

      <Card theme={emeraldTheme}>
        <ScorePicker label="Energy level" value={energy} onChange={setEnergy} />
        <ScorePicker label="Sleep quality" value={sleep} onChange={setSleep} />
        <ScorePicker label="Stress level (1 = low)" value={stress} onChange={setStress} />
        <ScorePicker label="Hunger level" value={hunger} onChange={setHunger} />
        <ScorePicker label="Plan adherence" value={adherence} onChange={setAdherence} />

        <Input
          label="Notes for your week"
          placeholder="Wins, struggles, aches, travel, cravings..."
          value={notes}
          onChangeText={setNotes}
          multiline
          theme={emeraldTheme}
        />
        <Button label="Submit Check-in" onPress={handleSubmit} loading={saving} size="lg" />
      </Card>
      </FadeInUp>

      <SectionHeader title="Past Check-ins & Feedback" theme={emeraldTheme} />
      {history.length === 0 ? (
        <Card theme={emeraldTheme}>
          <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, textAlign: 'center' }}>
            Your weekly check-ins and coach replies will appear here.
          </Text>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {history.map((c) => (
            <Card key={c.id} theme={emeraldTheme} tinted={Boolean(c.trainerFeedback)}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: emeraldTheme.ink }}>
                Week of {c.weekOf}
              </Text>
              <Text style={{ fontSize: 12, color: emeraldTheme.inkSecondary, marginTop: 4 }}>
                Energy {c.energyLevel} • Sleep {c.sleepQuality} • Stress {c.stressLevel} • Hunger {c.hungerLevel} • Adherence {c.planAdherenceSelfScore}
              </Text>
              {c.notes ? (
                <Text style={{ fontSize: 13, color: emeraldTheme.inkMuted, marginTop: 6 }}>{c.notes}</Text>
              ) : null}
              {c.trainerFeedback ? (
                <View style={styles.replyBox}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: emeraldTheme.primaryDark, marginBottom: 2 }}>
                    COACH REPLY
                  </Text>
                  <Text style={{ fontSize: 13, color: emeraldTheme.ink, lineHeight: 19 }}>
                    {c.trainerFeedback}
                  </Text>
                </View>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scoreBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE5DE',
    backgroundColor: '#F4F7F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: { fontSize: 15, fontWeight: '800', color: '#344054' },
  replyBox: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#CFE5D2',
  },
});
