'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Footprints,
  Pencil,
  Plus,
  Route,
  Save,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

function addDaysISO(dateStr: string, offset: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ClientActivityPage() {
  const api = useApiClient();
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [rangeDays, setRangeDays] = useState<'7' | '30'>('7');
  const [chartMetric, setChartMetric] = useState<'steps' | 'calories' | 'minutes'>('steps');
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [goalSteps, setGoalSteps] = useState(8000);
  const [goalActiveMin, setGoalActiveMin] = useState(30);

  const [steps, setSteps] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [caloriesBurned, setCaloriesBurned] = useState('');
  const [activeMinutes, setActiveMinutes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [actRes, goalRes] = await Promise.allSettled([
        api.getActivityLogs(),
        api.getMyGoals(),
      ]);
      if (actRes.status === 'fulfilled') {
        const list = actRes.value.data || [];
        setLogs(list);
        const cur = list.find((l: any) => l.date === selectedDate);
        setSteps(cur ? String(cur.steps || 0) : '');
        setDistanceKm(cur ? String(cur.distanceKm || 0) : '');
        setCaloriesBurned(cur ? String(cur.caloriesBurned || 0) : '');
        setActiveMinutes(cur ? String(cur.activeMinutes || 0) : '');
      }
      if (goalRes.status === 'fulfilled' && goalRes.value.data) {
        setGoalSteps(goalRes.value.data.dailySteps || 8000);
        setGoalActiveMin(goalRes.value.data.dailyActiveMinutes || 30);
      }
    } finally {
      setLoading(false);
    }
  }, [api, selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.upsertActivityLog(selectedDate, {
        steps: Math.max(0, Math.round(Number(steps) || 0)),
        distanceKm: Math.max(0, Number(distanceKm) || 0),
        caloriesBurned: Math.max(0, Math.round(Number(caloriesBurned) || 0)),
        activeMinutes: Math.max(0, Math.round(Number(activeMinutes) || 0)),
        source: 'manual',
      });
      toast.success(`Activity saved for ${selectedDate}`);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || 'Could not save activity');
    } finally {
      setSaving(false);
    }
  };

  const quickAddSteps = (delta: number) => {
    const nextSteps = Math.max(0, (Number(steps) || 0) + delta);
    setSteps(String(nextSteps));
    setDistanceKm((nextSteps * 0.00075).toFixed(2));
    if (!caloriesBurned || Number(caloriesBurned) < nextSteps * 0.03) {
      setCaloriesBurned(String(Math.round(nextSteps * 0.04)));
    }
  };

  const chartData = useMemo(() => {
    const count = Number(rangeDays);
    const byDate = new Map(logs.map((l) => [l.date, l]));
    const rows: { date: string; label: string; steps: number; calories: number; minutes: number }[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      const item = byDate.get(ds);
      rows.push({
        date: ds,
        label: count === 7 ? d.toLocaleDateString('en-US', { weekday: 'short' }) : ds.slice(5),
        steps: item?.steps || 0,
        calories: item?.caloriesBurned || 0,
        minutes: item?.activeMinutes || 0,
      });
    }
    return rows;
  }, [logs, rangeDays]);

  const metricStats = useMemo(() => {
    const values = chartData.map((r) => r[chartMetric]);
    const total = values.reduce((s, v) => s + v, 0);
    const avg = values.length ? Math.round(total / values.length) : 0;
    const best = values.length ? Math.max(...values) : 0;
    return { total, avg, best };
  }, [chartData, chartMetric]);

  const curSteps = Number(steps) || 0;
  const curDistance = Number(distanceKm) || 0;
  const curCalories = Math.round(Number(caloriesBurned) || 0);
  const curActive = Number(activeMinutes) || 0;
  const stepPct = Math.min(100, Math.round((curSteps / Math.max(1, goalSteps)) * 100));
  const activePct = Math.min(100, Math.round((curActive / Math.max(1, goalActiveMin)) * 100));

  const ringSize = 148;
  const strokeWidth = 12;
  const radius = (ringSize - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - stepPct / 100);

  const barColor =
    chartMetric === 'steps' ? '#4ea854' : chartMetric === 'calories' ? '#f97316' : '#3b82f6';
  const metricUnit = chartMetric === 'steps' ? 'steps' : chartMetric === 'calories' ? 'kcal' : 'min';

  const recentLogs = useMemo(
    () => [...logs].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 7),
    [logs]
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-1 shadow-sm dark:border-border dark:bg-card">
              <button
                type="button"
                title="Previous day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 sm:h-7 sm:w-7 dark:hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4ea854]" />
              <input
                type="date"
                title="Choose date to view or log activity"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="min-w-0 bg-transparent text-base font-semibold text-slate-700 focus:outline-none sm:text-xs dark:text-foreground"
              />
              <button
                type="button"
                title="Next day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 sm:h-7 sm:w-7 dark:hover:bg-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {selectedDate !== todayStr && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="min-h-[36px] rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-[#2e7d32] hover:bg-emerald-100 sm:min-h-0 sm:py-1"
              >
                Back to Today
              </button>
            )}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-foreground">
            Activity
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/client/profile"
            title="Update daily step and active minute goals"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 sm:min-h-0 dark:border-border dark:bg-card dark:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5 text-[#4ea854]" />
            Edit goals
          </Link>
          <a
            href="#log-activity"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#4ea854] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#429248] sm:min-h-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Log movement
          </a>
        </div>
      </div>

      {/* Hero Green Gradient Summary Banner (Matches Home Dashboard!) */}
      {loading && logs.length === 0 ? (
        <Skeleton className="h-44 w-full rounded-[28px]" />
      ) : (
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#4ea854] via-[#459c4d] to-[#347f42] p-5 text-white shadow-[0_16px_36px_-14px_rgba(78,168,84,0.55)] sm:p-6">
          <div className="flex flex-col items-center gap-5 md:flex-row md:justify-between md:gap-6">
            {/* Circular Steps Ring */}
            <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-5 sm:text-left">
              <div className="relative flex shrink-0 items-center justify-center" style={{ width: ringSize, height: ringSize }}>
                <svg className="-rotate-90" width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth={strokeWidth}
                  />
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={strokeWidth}
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <Footprints className="mb-0.5 h-4 w-4 text-white/85" />
                  <span className="text-2xl font-extrabold leading-none tabular-nums">
                    {curSteps.toLocaleString()}
                  </span>
                  <span className="mt-1 text-[10px] font-medium text-white/80 tabular-nums">
                    of {goalSteps.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-sm">
                  {stepPct >= 100 ? 'Goal hit!' : `${stepPct}% of step goal`}
                </span>
                <p className="text-sm font-bold">
                  {selectedDate === todayStr ? 'Today’s movement' : selectedDate}
                </p>
                <p className="max-w-[190px] text-xs text-white/80">
                  {curSteps >= goalSteps
                    ? 'Great consistency — daily target reached.'
                    : `${(goalSteps - curSteps).toLocaleString()} steps left to reach your daily target.`}
                </p>
              </div>
            </div>

            {/* 3 White Bento Stat Cards */}
            <div className="grid w-full grid-cols-3 gap-1.5 sm:gap-2.5 md:w-auto md:min-w-[390px]">
              <div className="min-w-0 rounded-2xl bg-white p-2.5 text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
                <div className="flex flex-col items-start gap-1 text-[10px] font-semibold text-slate-500 sm:flex-row sm:items-center sm:gap-1.5 sm:text-[11px]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <Route className="h-3 w-3" />
                  </span>
                  <span className="truncate">Distance</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold tabular-nums sm:mt-2 sm:text-xl">
                  {curDistance.toFixed(1)}
                  <span className="ml-0.5 text-[10px] font-medium text-slate-400 sm:text-xs">km</span>
                </div>
                <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">Walk / Run</p>
              </div>

              <div className="min-w-0 rounded-2xl bg-white p-2.5 text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
                <div className="flex flex-col items-start gap-1 text-[10px] font-semibold text-slate-500 sm:flex-row sm:items-center sm:gap-1.5 sm:text-[11px]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                    <Flame className="h-3 w-3" />
                  </span>
                  <span className="truncate">Burned</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold tabular-nums sm:mt-2 sm:text-xl">
                  {curCalories}
                  <span className="ml-0.5 text-[10px] font-medium text-slate-400 sm:text-xs">cal</span>
                </div>
                <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">Active burn</p>
              </div>

              <div className="min-w-0 rounded-2xl bg-white p-2.5 text-slate-900 shadow-sm sm:p-3.5 dark:bg-card dark:text-foreground">
                <div className="flex flex-col items-start gap-1 text-[10px] font-semibold text-slate-500 sm:flex-row sm:items-center sm:gap-1.5 sm:text-[11px]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#4ea854]">
                    <Clock className="h-3 w-3" />
                  </span>
                  <span className="truncate">Active</span>
                </div>
                <div className="mt-1.5 text-sm font-extrabold tabular-nums sm:mt-2 sm:text-xl">
                  {curActive}
                  <span className="ml-0.5 text-[10px] font-medium text-slate-400 sm:text-xs">/{goalActiveMin}m</span>
                </div>
                <Progress value={activePct} className="mt-1.5 h-1.5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Log Daily Activity Card */}
        <form
          id="log-activity"
          onSubmit={handleSave}
          className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 lg:col-span-5 dark:bg-card"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                Log daily movement
              </h2>
              <p className="text-xs text-slate-500 dark:text-muted-foreground">
                {selectedDate === todayStr ? 'Updating today’s log' : `Editing ${selectedDate}`}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-[#4ea854]">
              <Footprints className="h-5 w-5" />
            </span>
          </div>

          {/* Quick Add Step Chips */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500">Quick add steps</p>
            <div className="flex flex-wrap gap-1.5">
              {[1000, 2500, 5000].map((val) => (
                <button
                  key={val}
                  type="button"
                  title={`Add ${val.toLocaleString()} steps and auto-estimate distance & burn`}
                  onClick={() => quickAddSteps(val)}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold tabular-nums text-slate-700 transition-colors hover:bg-emerald-50 hover:text-[#2e7d32] dark:bg-muted dark:text-foreground"
                >
                  +{val.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Steps</Label>
              <Input
                type="number"
                min="0"
                placeholder="8500"
                title="Total steps walked or run (auto-estimates distance)"
                value={steps}
                onChange={(e) => {
                  setSteps(e.target.value);
                  const s = Number(e.target.value);
                  if (s > 0 && !distanceKm) {
                    setDistanceKm((s * 0.00075).toFixed(2));
                  }
                }}
                className="h-10 rounded-xl tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Distance (km)</Label>
              <Input
                type="number"
                min="0"
                step="0.1"
                placeholder="6.4"
                title="Total distance covered in kilometers"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="h-10 rounded-xl tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Calories Burned</Label>
              <Input
                type="number"
                min="0"
                placeholder="320"
                title="Estimated active calories burned"
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
                className="h-10 rounded-xl tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Active Minutes</Label>
              <Input
                type="number"
                min="0"
                placeholder="45"
                title="Minutes of brisk walking, running, or exercise"
                value={activeMinutes}
                onChange={(e) => setActiveMinutes(e.target.value)}
                className="h-10 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-full bg-[#4ea854] text-sm font-bold hover:bg-[#429248]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save activity log'}
          </Button>
        </form>

        {/* Right: Trends + Recent History */}
        <div className="space-y-5 lg:col-span-7">
          {/* Trend Chart Card */}
          <div className="space-y-4 rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] sm:p-6 dark:bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-foreground">
                Activity trend
              </h2>
              <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-muted">
                {(['7', '30'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRangeDays(r)}
                    className={cn(
                      'min-h-[34px] rounded-full px-3.5 py-1.5 transition-all sm:min-h-0 sm:px-3 sm:py-1',
                      rangeDays === r
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground'
                        : 'text-slate-500 dark:text-muted-foreground'
                    )}
                  >
                    {r} Days
                  </button>
                ))}
              </div>
            </div>

            {/* Metric Selector Pills */}
            <div className="flex flex-wrap gap-1.5">
              {([
                { key: 'steps', label: 'Steps' },
                { key: 'calories', label: 'Calories Burned' },
                { key: 'minutes', label: 'Active Minutes' },
              ] as const).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setChartMetric(m.key)}
                  className={cn(
                    'min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 sm:py-1',
                    chartMetric === m.key
                      ? 'bg-[#101828] text-white dark:bg-primary dark:text-primary-foreground'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-muted dark:text-muted-foreground'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Mini Summary Tiles */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
              <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-2.5 text-center sm:px-3 dark:bg-muted/40">
                <div className="truncate text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-foreground">
                  {metricStats.total.toLocaleString()}
                </div>
                <div className="truncate text-[10px] font-medium text-slate-500">
                  Total ({rangeDays}d)
                </div>
              </div>
              <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-2.5 text-center sm:px-3 dark:bg-muted/40">
                <div className="truncate text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-foreground">
                  {metricStats.avg.toLocaleString()}
                </div>
                <div className="truncate text-[10px] font-medium text-slate-500">Avg / day</div>
              </div>
              <div className="min-w-0 rounded-2xl bg-slate-50 px-2 py-2.5 text-center sm:px-3 dark:bg-muted/40">
                <div className="truncate text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-foreground">
                  {metricStats.best.toLocaleString()}
                </div>
                <div className="truncate text-[10px] font-medium text-slate-500">Best ({metricUnit})</div>
              </div>
            </div>

            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-100 dark:stroke-border" />
                  <XAxis dataKey="label" minTickGap={16} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip />
                  <Bar dataKey={chartMetric} name={metricUnit} fill={barColor} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent History Card */}
          <div className="rounded-[26px] bg-white p-5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] dark:bg-card">
            <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">
              Recent logged days
            </h3>
            {recentLogs.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No activity logs saved yet — add today&apos;s steps on the left to begin your streak.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-border">
                {recentLogs.map((l) => {
                  const active = l.date === selectedDate;
                  return (
                    <button
                      key={l._id || l.date}
                      type="button"
                      title={`Tap to edit activity for ${l.date}`}
                      onClick={() => setSelectedDate(l.date)}
                      className={cn(
                        'flex w-full flex-col items-start gap-1 rounded-xl px-2.5 py-2.5 text-left text-xs transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-3',
                        active
                          ? 'bg-emerald-50/80 dark:bg-emerald-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-muted/40'
                      )}
                    >
                      <div className="font-bold tabular-nums text-slate-900 dark:text-foreground">
                        {l.date === todayStr ? 'Today' : l.date}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 tabular-nums text-slate-600 dark:text-muted-foreground">
                        <span className="font-semibold text-[#2e7d32] dark:text-emerald-400">
                          {(l.steps || 0).toLocaleString()} steps
                        </span>
                        <span>{Number(l.distanceKm || 0).toFixed(1)} km</span>
                        <span>{l.caloriesBurned || 0} cal</span>
                        <span>{l.activeMinutes || 0} min</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
