import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Play, Pause, RotateCcw } from 'lucide-react-native';
import { Screen, Card, Button, Chip } from '../../src/components/ui';
import { FadeInUp } from '../../src/components/ui/Motion';
import { SubtleHeaderPattern } from '../../src/components/visuals/VectorArt';
import { StackHeader } from '../../src/components/ui/StackHeader';
import { ProgressRing } from '../../src/components/charts/SvgCharts';
import { emeraldTheme } from '../../src/theme/tokens';
import { formatSeconds } from '../../src/lib/date';

type Mode = 'rest' | 'hiit' | 'stopwatch';

export default function TimerScreen() {
  const [mode, setMode] = useState<Mode>('rest');
  const [running, setRunning] = useState(false);

  // Rest countdown
  const [restPreset, setRestPreset] = useState(60);
  const [restLeft, setRestLeft] = useState(60);

  // HIIT
  const [workSec, setWorkSec] = useState(30);
  const [breakSec, setBreakSec] = useState(15);
  const [rounds, setRounds] = useState(6);
  const [hiitPhase, setHiitPhase] = useState<'work' | 'rest'>('work');
  const [hiitRound, setHiitRound] = useState(1);
  const [hiitLeft, setHiitLeft] = useState(30);

  // Stopwatch
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsed((e) => e + 1);
      } else if (mode === 'rest') {
        setRestLeft((r) => {
          if (r <= 1) {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setRunning(false);
            return 0;
          }
          return r - 1;
        });
      } else {
        setHiitLeft((l) => {
          if (l > 1) return l - 1;
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          if (hiitPhase === 'work') {
            setHiitPhase('rest');
            return breakSec;
          } else if (hiitRound < rounds) {
            setHiitRound((r) => r + 1);
            setHiitPhase('work');
            return workSec;
          } else {
            setRunning(false);
            setHiitPhase('work');
            setHiitRound(1);
            return workSec;
          }
        });
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [running, mode, hiitPhase, hiitRound, rounds, workSec, breakSec]);

  const reset = () => {
    setRunning(false);
    setRestLeft(restPreset);
    setHiitPhase('work');
    setHiitRound(1);
    setHiitLeft(workSec);
    setElapsed(0);
  };

  const displayTime =
    mode === 'stopwatch'
      ? formatSeconds(elapsed)
      : mode === 'rest'
        ? formatSeconds(restLeft)
        : formatSeconds(hiitLeft);

  const ringProgress =
    mode === 'stopwatch'
      ? (elapsed % 60) / 60
      : mode === 'rest'
        ? restLeft / Math.max(1, restPreset)
        : hiitLeft / Math.max(1, hiitPhase === 'work' ? workSec : breakSec);

  return (
    <Screen theme={emeraldTheme} contentStyle={{ paddingHorizontal: 16 }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 170 }} pointerEvents="none">
        <SubtleHeaderPattern color="#4EA854" opacity={0.09} />
      </View>
      <StackHeader title="Workout Timers" subtitle="Rest, HIIT intervals & stopwatch" />
      <FadeInUp delay={40}>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
        {(['rest', 'hiit', 'stopwatch'] as Mode[]).map((m) => (
          <Chip
            key={m}
            label={m === 'rest' ? 'Rest' : m === 'hiit' ? 'HIIT' : 'Stopwatch'}
            selected={mode === m}
            onPress={() => {
              setRunning(false);
              setMode(m);
            }}
            theme={emeraldTheme}
          />
        ))}
      </View>

      <Card theme={emeraldTheme} style={{ alignItems: 'center', paddingVertical: 34, borderRadius: 28 }}>
        <ProgressRing
          size={220}
          strokeWidth={14}
          progress={ringProgress}
          color={mode === 'hiit' && hiitPhase === 'rest' ? '#2563EB' : emeraldTheme.primary}
          centerValue={displayTime}
          centerLabel={
            mode === 'hiit'
              ? `${hiitPhase.toUpperCase()} • Round ${hiitRound}/${rounds}`
              : mode === 'rest'
                ? 'Rest countdown'
                : 'Elapsed time'
          }
        />

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 28 }}>
          <TouchableOpacity onPress={reset} style={styles.circleSecondary}>
            <RotateCcw size={22} color={emeraldTheme.ink} />
          </TouchableOpacity>
          <Button
            label={running ? 'Pause' : 'Start'}
            icon={running ? <Pause size={18} color="#FFFFFF" /> : <Play size={18} color="#FFFFFF" fill="#FFFFFF" />}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setRunning((r) => !r);
            }}
            size="lg"
            fullWidth={false}
            style={{ minWidth: 160 }}
          />
        </View>
      </Card>
      </FadeInUp>

      {mode === 'rest' ? (
        <Card theme={emeraldTheme} style={{ marginTop: 14 }}>
          <Text style={styles.cardLabel}>Quick Rest Presets</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {[30, 45, 60, 90, 120, 180].map((sec) => (
              <Chip
                key={sec}
                label={sec >= 60 ? `${sec / 60}m` : `${sec}s`}
                selected={restPreset === sec}
                onPress={() => {
                  setRunning(false);
                  setRestPreset(sec);
                  setRestLeft(sec);
                }}
                theme={emeraldTheme}
              />
            ))}
          </View>
        </Card>
      ) : null}

      {mode === 'hiit' ? (
        <Card theme={emeraldTheme} style={{ marginTop: 14, gap: 12 }}>
          <Text style={styles.cardLabel}>Interval Config</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.cfgText}>Work: {workSec}s</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[20, 30, 45].map((v) => (
                <Chip key={v} label={`${v}s`} selected={workSec === v} onPress={() => { setWorkSec(v); setHiitLeft(v); }} />
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.cfgText}>Rest: {breakSec}s</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[10, 15, 20, 30].map((v) => (
                <Chip key={v} label={`${v}s`} selected={breakSec === v} onPress={() => setBreakSec(v)} />
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.cfgText}>Rounds: {rounds}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[4, 6, 8, 10].map((v) => (
                <Chip key={v} label={`${v}`} selected={rounds === v} onPress={() => setRounds(v)} />
              ))}
            </View>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  circleSecondary: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#EEF3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: { fontSize: 13, fontWeight: '800', color: '#101828' },
  cfgText: { fontSize: 13, fontWeight: '700', color: '#344054', alignSelf: 'center' },
});
