'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

function playBeep(freq = 880, durationMs = 180) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, durationMs);
  } catch {
    // ignore audio block
  }
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ClientTimersPage() {
  const [mode, setMode] = useState<'interval' | 'rest' | 'stopwatch'>('interval');
  const [soundOn, setSoundOn] = useState(true);

  const [restTarget, setRestTarget] = useState(60);
  const [restLeft, setRestLeft] = useState(60);
  const [restRunning, setRestRunning] = useState(false);

  const [swElapsed, setSwElapsed] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  const [workSec, setWorkSec] = useState(40);
  const [hiitRestSec, setHiitRestSec] = useState(20);
  const [totalRounds, setTotalRounds] = useState(6);
  const [hiitRound, setHiitRound] = useState(1);
  const [hiitPhase, setHiitPhase] = useState<'work' | 'rest' | 'done'>('work');
  const [hiitLeft, setHiitLeft] = useState(40);
  const [hiitRunning, setHiitRunning] = useState(false);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  useEffect(() => {
    if (!restRunning) return;
    const id = setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          if (soundRef.current) playBeep(980, 350);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning]);

  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => setSwElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!hiitRunning || hiitPhase === 'done') return;
    const id = setInterval(() => {
      setHiitLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (soundRef.current) playBeep(hiitPhase === 'work' ? 660 : 980, 260);
        if (hiitPhase === 'work') {
          if (hiitRestSec > 0) {
            setHiitPhase('rest');
            return hiitRestSec;
          }
          if (hiitRound >= totalRounds) {
            setHiitPhase('done');
            setHiitRunning(false);
            return 0;
          }
          setHiitRound((r) => r + 1);
          return workSec;
        } else {
          if (hiitRound >= totalRounds) {
            setHiitPhase('done');
            setHiitRunning(false);
            return 0;
          }
          setHiitRound((r) => r + 1);
          setHiitPhase('work');
          return workSec;
        }
      });
    }, 1000);
    return () => clearInterval(id);
  }, [hiitRunning, hiitPhase, hiitRound, totalRounds, workSec, hiitRestSec]);

  const resetHiit = (w = workSec, r = hiitRestSec) => {
    setHiitRunning(false);
    setHiitPhase('work');
    setHiitRound(1);
    setHiitLeft(w);
    setWorkSec(w);
    setHiitRestSec(r);
  };

  const hiitPct =
    hiitPhase === 'done'
      ? 100
      : hiitPhase === 'work'
        ? ((workSec - hiitLeft) / Math.max(1, workSec)) * 100
        : ((hiitRestSec - hiitLeft) / Math.max(1, hiitRestSec)) * 100;

  const restPct = ((restTarget - restLeft) / Math.max(1, restTarget)) * 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Tabata, HIIT intervals, rest countdowns &amp; lap stopwatch
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Timers
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:self-auto dark:border-border dark:bg-card dark:text-foreground"
        >
          {soundOn ? <Volume2 className="h-4 w-4 text-[#4ea854]" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          {soundOn ? 'Sound on' : 'Muted'}
        </button>
      </div>

      {/* Pill Mode Switcher */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { value: 'interval', label: 'HIIT / Interval' },
          { value: 'rest', label: 'Rest countdown' },
          { value: 'stopwatch', label: 'Stopwatch' },
        ].map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setMode(t.value as any)}
            className={cn(
              'min-h-[40px] rounded-full px-5 py-2 text-xs font-semibold transition-all sm:min-h-0',
              mode === t.value
                ? 'bg-[#101828] text-white shadow-sm dark:bg-primary dark:text-primary-foreground'
                : 'bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-card dark:text-muted-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {mode === 'interval' && (
        <div className="mx-auto max-w-xl space-y-6 rounded-[28px] bg-white p-4 text-center shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14)] sm:p-8 dark:bg-card">
          <div className="flex justify-center">
            <span
              className={cn(
                'rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wide',
                hiitPhase === 'done'
                  ? 'bg-emerald-100 text-[#2e7d32]'
                  : hiitPhase === 'work'
                    ? 'bg-[#101828] text-white'
                    : 'bg-blue-100 text-blue-700'
              )}
            >
              {hiitPhase === 'done'
                ? 'Workout complete'
                : hiitPhase === 'work'
                  ? `Round ${hiitRound}/${totalRounds} · Work`
                  : `Round ${hiitRound}/${totalRounds} · Rest`}
            </span>
          </div>

          <div className="text-6xl font-extrabold tabular-nums tracking-tight text-slate-900 sm:text-7xl dark:text-foreground">
            {fmt(hiitLeft)}
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-muted">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                hiitPhase === 'rest' ? 'bg-blue-500' : 'bg-[#4ea854]'
              )}
              style={{ width: `${Math.min(100, Math.max(0, hiitPct))}%` }}
            />
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (hiitPhase === 'done') resetHiit();
                setHiitRunning((r) => !r);
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4ea854] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-10px_rgba(78,168,84,0.7)] hover:bg-[#429248] sm:px-8"
            >
              {hiitRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
              {hiitRunning ? 'Pause' : 'Start interval'}
            </button>
            <button
              type="button"
              onClick={() => resetHiit()}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:px-6 dark:border-border dark:bg-card dark:text-foreground"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {[
              { label: 'Tabata 20/10 × 8', w: 20, r: 10, n: 8 },
              { label: 'HIIT 40/20 × 6', w: 40, r: 20, n: 6 },
              { label: 'EMOM 60s × 10', w: 60, r: 0, n: 10 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setTotalRounds(p.n);
                  resetHiit(p.w, p.r);
                }}
                className="min-h-[38px] rounded-full bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 sm:min-h-0 sm:py-1.5 dark:bg-muted dark:text-foreground"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 text-left sm:gap-3 dark:border-border">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Work (s)</Label>
              <Input
                type="number"
                min="5"
                className="rounded-xl bg-slate-50 px-2.5 tabular-nums sm:px-3 dark:bg-muted/40"
                value={workSec}
                onChange={(e) => resetHiit(Math.max(5, Number(e.target.value) || 30), hiitRestSec)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Rest (s)</Label>
              <Input
                type="number"
                min="0"
                className="rounded-xl bg-slate-50 px-2.5 tabular-nums sm:px-3 dark:bg-muted/40"
                value={hiitRestSec}
                onChange={(e) => resetHiit(workSec, Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600">Rounds</Label>
              <Input
                type="number"
                min="1"
                max="50"
                className="rounded-xl bg-slate-50 px-2.5 tabular-nums sm:px-3 dark:bg-muted/40"
                value={totalRounds}
                onChange={(e) => setTotalRounds(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>
        </div>
      )}

      {mode === 'rest' && (
        <div className="mx-auto max-w-md space-y-6 rounded-[28px] bg-white p-4 text-center shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14)] sm:p-8 dark:bg-card">
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 dark:text-muted-foreground">
            <Timer className="h-4 w-4 text-[#4ea854]" />
            Rest countdown
          </div>
          <div className="text-6xl font-extrabold tabular-nums text-slate-900 sm:text-7xl dark:text-foreground">
            {fmt(restLeft)}
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-muted">
            <div
              className="h-full rounded-full bg-[#4ea854] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, restPct))}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {[30, 45, 60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setRestTarget(sec);
                  setRestLeft(sec);
                  setRestRunning(true);
                }}
                className={cn(
                  'min-h-[38px] rounded-full px-3.5 py-2 text-xs font-bold tabular-nums transition-colors sm:min-h-0 sm:py-1.5',
                  restTarget === sec
                    ? 'bg-[#101828] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-muted dark:text-foreground'
                )}
              >
                {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRestRunning((r) => !r)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#4ea854] px-7 text-sm font-bold text-white hover:bg-[#429248]"
            >
              {restRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
              {restRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRestRunning(false);
                setRestLeft(restTarget);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      )}

      {mode === 'stopwatch' && (
        <div className="mx-auto max-w-md space-y-6 rounded-[28px] bg-white p-4 text-center shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14)] sm:p-8 dark:bg-card">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-foreground">
              Session stopwatch
            </h2>
            <p className="text-xs text-slate-500">Track total workout time or AMRAP rounds.</p>
          </div>
          <div className="text-6xl font-extrabold tabular-nums text-slate-900 sm:text-7xl dark:text-foreground">
            {fmt(swElapsed)}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setSwRunning((r) => !r)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#4ea854] px-5 text-sm font-bold text-white hover:bg-[#429248] sm:px-7"
            >
              {swRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
              {swRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              disabled={swElapsed === 0}
              onClick={() => setLaps((prev) => [swElapsed, ...prev])}
              className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:px-5 dark:border-border dark:bg-card dark:text-foreground"
            >
              Lap
            </button>
            <button
              type="button"
              onClick={() => {
                setSwRunning(false);
                setSwElapsed(0);
                setLaps([]);
              }}
              className="inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-slate-500 hover:bg-slate-100"
            >
              Reset
            </button>
          </div>
          {laps.length > 0 && (
            <div className="max-h-44 divide-y overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/70 text-left dark:border-border dark:bg-muted/30">
              {laps.map((l, idx) => (
                <div key={idx} className="flex justify-between px-4 py-2 text-xs tabular-nums">
                  <span className="font-medium text-slate-500">Lap {laps.length - idx}</span>
                  <span className="font-bold text-slate-900 dark:text-foreground">{fmt(l)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
