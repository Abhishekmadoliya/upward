'use client';

import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function WeightTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-1.5 text-xs shadow-sm">
      <span className="font-semibold text-foreground">{label}: </span>
      <span className="font-semibold tabular-nums text-primary">{payload[0].value} kg</span>
    </div>
  );
}

interface WeightTrendChartProps {
  entries?: { date: string; weightKg: number }[];
  targetWeightKg?: number;
}

export function WeightTrendChart({ entries, targetWeightKg }: WeightTrendChartProps) {
  const chartData =
    entries && entries.length > 0
      ? [...entries]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((e) => ({
            label: e.date,
            shortLabel: (() => {
              const parts = e.date.split('-');
              return parts.length === 3 ? `${parts[1]}/${parts[2]}` : e.date;
            })(),
            weight: e.weightKg,
          }))
      : [];

  const weights = chartData.map((d) => d.weight);
  if (typeof targetWeightKg === 'number') weights.push(targetWeightKg);
  const minW = weights.length ? Math.floor(Math.min(...weights) - 2) : 60;
  const maxW = weights.length ? Math.ceil(Math.max(...weights) + 2) : 90;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
        <CardTitle className="text-base font-semibold sm:text-lg">Weight trend</CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
        {chartData.length === 0 ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground sm:h-[220px]">
            No weight entries logged yet.
          </div>
        ) : (
          <div className="h-[200px] w-full min-w-0 sm:h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 18, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="shortLabel"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={22}
                  interval="preserveStartEnd"
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis hide domain={[minW, maxW]} />
                <Tooltip content={<WeightTooltip />} />
                {typeof targetWeightKg === 'number' && (
                  <ReferenceLine
                    y={targetWeightKg}
                    stroke="#F97316"
                    strokeDasharray="5 5"
                    label={{
                      value: `Goal ${targetWeightKg}kg`,
                      position: 'insideTopRight',
                      fill: '#5B6B66',
                      fontSize: 11,
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={(props: any) => {
                    const { cx, cy, index } = props;
                    if (index !== chartData.length - 1) return <g key={index} />;
                    return (
                      <circle
                        key={index}
                        cx={cx}
                        cy={cy}
                        r={4.5}
                        fill="#0F766E"
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                  activeDot={{ r: 5, fill: '#0F766E' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
