'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const DEFAULT_WEEKLY_DATA = [
  { day: 'Mon', adherence: 0 },
  { day: 'Tue', adherence: 0 },
  { day: 'Wed', adherence: 0 },
  { day: 'Thu', adherence: 0 },
  { day: 'Fri', adherence: 0 },
  { day: 'Sat', adherence: 0 },
  { day: 'Sun', adherence: 0 },
];

function BarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-sm">
      <div className="font-medium text-foreground">
        {label} {item.isToday ? '· Today' : ''}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <span className="h-2 w-2 rounded-sm bg-primary" />
        <span className="text-muted-foreground">Completion</span>
        <span className="font-mono font-medium tabular-nums text-foreground">
          {item.adherence}%
        </span>
      </div>
    </div>
  );
}

interface WeeklyAdherenceBarChartProps {
  data?: { day: string; date?: string; adherence: number }[];
  headlineRate?: number;
}

export function WeeklyAdherenceBarChart({ data, headlineRate }: WeeklyAdherenceBarChartProps) {
  const baseData = data && data.length > 0 ? data : DEFAULT_WEEKLY_DATA;

  const avg =
    typeof headlineRate === 'number'
      ? headlineRate
      : Math.round(baseData.reduce((sum, d) => sum + d.adherence, 0) / baseData.length);

  const chartData = baseData.map((item, idx) => {
    const isToday = idx === baseData.length - 1;
    return {
      ...item,
      isToday,
      fill: isToday
        ? '#0D8075'
        : item.adherence >= 60
        ? '#2F9A8F'
        : '#9ECAC4',
    };
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 border-b px-5 py-3.5">
        <div>
          <CardTitle className="text-sm font-semibold">Client adherence</CardTitle>
          <CardDescription className="text-xs">
            Daily workout &amp; meal completion rate
          </CardDescription>
        </div>
        <span className="rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          7d rolling
        </span>
      </CardHeader>

      <CardContent className="space-y-4 px-5 pb-5 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[28px]">
              {avg}%
            </span>
            <span className="text-xs text-muted-foreground">average completion</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 bg-primary" />
              Today
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 bg-[#9ECAC4]" />
              Prior days
            </span>
          </div>
        </div>

        <div className="h-[172px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid
                vertical={false}
                stroke="hsl(var(--border))"
                strokeDasharray="2 3"
              />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickMargin={8}
                tickFormatter={(val: string) => val.slice(0, 3)}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}%`}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip
                cursor={{ fill: 'hsl(var(--muted))', opacity: 0.45 }}
                content={<BarTooltip />}
              />
              <Bar dataKey="adherence" radius={[2, 2, 0, 0]} maxBarSize={36}>
                {chartData.map((entry, idx) => (
                  <Cell key={`${entry.day}-${idx}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
