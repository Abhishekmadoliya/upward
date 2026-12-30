'use client';

import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const DATA_7D = [
  { date: 'Nov 26', workouts: 18, meals: 21 },
  { date: 'Nov 27', workouts: 20, meals: 23 },
  { date: 'Nov 28', workouts: 16, meals: 19 },
  { date: 'Nov 29', workouts: 22, meals: 24 },
  { date: 'Nov 30', workouts: 19, meals: 22 },
  { date: 'Dec 1', workouts: 21, meals: 23 },
  { date: 'Dec 2', workouts: 24, meals: 24 },
];

const DATA_30D = [
  { date: 'Nov 4', workouts: 14, meals: 17 },
  { date: 'Nov 9', workouts: 17, meals: 19 },
  { date: 'Nov 14', workouts: 15, meals: 20 },
  { date: 'Nov 19', workouts: 21, meals: 22 },
  { date: 'Nov 24', workouts: 18, meals: 21 },
  { date: 'Nov 29', workouts: 22, meals: 24 },
  { date: 'Dec 2', workouts: 24, meals: 24 },
];

const DATA_90D = [
  { date: 'Sep 15', workouts: 10, meals: 12 },
  { date: 'Oct 1', workouts: 13, meals: 16 },
  { date: 'Oct 15', workouts: 16, meals: 18 },
  { date: 'Nov 1', workouts: 15, meals: 19 },
  { date: 'Nov 15', workouts: 20, meals: 22 },
  { date: 'Dec 2', workouts: 24, meals: 24 },
];

type RangeKey = '90d' | '30d' | '7d';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: '90d', label: 'Last 3 months' },
  { key: '30d', label: 'Last 30 days' },
  { key: '7d', label: 'Last 7 days' },
];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="mb-1.5 font-semibold text-foreground">{label}</div>
      <div className="space-y-1">
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdherenceAreaChart() {
  const [range, setRange] = useState<RangeKey>('7d');

  const chartData =
    range === '90d' ? DATA_90D : range === '30d' ? DATA_30D : DATA_7D;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Client Activity</CardTitle>
          <CardDescription>
            Daily workout &amp; meal logs across your active roster
          </CardDescription>
        </div>

        <div className="inline-flex rounded-md border bg-muted/40 p-0.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={cn(
                'rounded-sm px-3 py-1.5 text-xs font-medium transition-colors',
                range === opt.key
                  ? 'bg-card text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
              <defs>
                <linearGradient id="fillMeals" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#E6F4F1" stopOpacity={0.08} />
                </linearGradient>
                <linearGradient id="fillWorkouts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#15803D" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#E6F4F1" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="meals"
                name="Meals Logged"
                stroke="#0F766E"
                strokeWidth={2}
                fill="url(#fillMeals)"
              />
              <Area
                type="monotone"
                dataKey="workouts"
                name="Workouts Done"
                stroke="#15803D"
                strokeWidth={2}
                fill="url(#fillWorkouts)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
