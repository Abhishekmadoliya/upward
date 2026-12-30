'use client';

import React from 'react';

interface MealNutritionRingProps {
  calories: number;
  subtitle?: string;
  proteinG: number;
  fatG: number;
  carbsG: number;
  fiberG?: number;
  size?: number;
  strokeWidth?: number;
}

export function MealNutritionRing({
  calories,
  subtitle = 'cal',
  proteinG,
  fatG,
  carbsG,
  fiberG = 0,
  size = 136,
  strokeWidth = 11,
}: MealNutritionRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;

  // Compute segment shares in calories (approximate fiber contribution at 2 kcal/g for visual parity)
  const pCal = Math.max(0, proteinG * 4);
  const fCal = Math.max(0, fatG * 9);
  const cCal = Math.max(0, carbsG * 4);
  const fibCal = Math.max(0, fiberG * 2);
  const total = pCal + fCal + cCal + fibCal;

  const segments =
    total > 0
      ? [
          { key: 'protein', value: pCal, color: '#4ea854' },
          { key: 'fat', value: fCal, color: '#f59e0b' },
          { key: 'carbs', value: cCal, color: '#3b82f6' },
          { key: 'fiber', value: fibCal, color: '#94a3b8' },
        ].filter((s) => s.value > 0)
      : [];

  let cumulative = 0;

  return (
    <div
      className="relative mx-auto flex items-center justify-center"
      style={{ width: size, height: size }}
      title={`Macro split: ${Math.round(proteinG)}g protein, ${Math.round(fatG)}g fat, ${Math.round(carbsG)}g carbs, ${Math.round(fiberG)}g fiber`}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e8edf2"
          strokeWidth={strokeWidth}
        />
        {segments.map((seg) => {
          const frac = seg.value / total;
          const dash = Math.max(0, frac * circ - 2);
          const offset = -cumulative * circ;
          cumulative += frac;
          return (
            <circle
              key={seg.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${circ}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-extrabold leading-none tracking-tight text-slate-900 tabular-nums dark:text-foreground">
          {Math.round(calories).toLocaleString()}
        </span>
        <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-muted-foreground">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
