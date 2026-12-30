'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface FluidCalorieBackgroundProps {
  /** Horizontal fill percentage (0–100). */
  fillPercent: number;
  /** Pauses continuous wave motion (WCAG 2.2.2 Pause, Stop, Hide). */
  paused?: boolean;
  className?: string;
}

/**
 * Seamless 2-cycle periodic vertical sine wave path (period = 100 in y, 0..200 total).
 * Exact C1 continuity at y = 0 / 100 / 200 so translating by -50% loops with zero seam.
 * Trough x = 8, centerline x = 28, crest x = 48 (viewBox width 60, mapped to 60px).
 */
const SEAMLESS_WAVE_PATH =
  'M0,0 L28,0 ' +
  'C39.3,9 48,16 48,25 C48,34 39.3,41 28,50 C16.7,59 8,66 8,75 C8,84 16.7,91 28,100 ' +
  'C39.3,109 48,116 48,125 C48,134 39.3,141 28,150 C16.7,159 8,166 8,175 C8,184 16.7,191 28,200 ' +
  'L0,200 Z';

/**
 * Animated fluid emerald background that fills horizontally across the hero card
 * as the user eats toward their daily calorie goal.
 *
 * Uses compositor-only `transform: translate3d(...)` animations and only animates
 * under `@media (prefers-reduced-motion: no-preference)`.
 */
export function FluidCalorieBackground({
  fillPercent,
  paused = false,
  className,
}: FluidCalorieBackgroundProps) {
  const clamped = Number.isFinite(fillPercent) ? Math.min(100, Math.max(0, fillPercent)) : 0;

  // Keep wave troughs/crests cleanly tucked outside the card at exact 0% / 100%.
  const extraPx = clamped === 0 ? -48 : clamped === 100 ? 48 : 0;
  const fillTransform = `translate3d(calc(${clamped - 100}% + ${extraPx}px), 0, 0)`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]',
        paused && 'upward-fluid-paused',
        className
      )}
    >
      {/* Horizontal fill body moved smoothly via GPU transform */}
      <div
        className="absolute inset-y-0 left-0 w-full transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{ transform: fillTransform }}
      >
        {/* Solid liquid body: right edge (#5bb062 / dark #3a9252) matches the front wave fill exactly */}
        <div className="absolute inset-y-0 left-0 right-[26px] overflow-hidden bg-gradient-to-r from-[#45954f] via-[#51a55a] to-[#5bb062] dark:from-[#246336] dark:via-[#2f7c46] dark:to-[#3a9252]">
          {/* Internal flowing currents masked softly before the right edge to prevent hard cutoffs */}
          <div
            className="absolute inset-0"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, black 78%, transparent 100%)',
              maskImage: 'linear-gradient(to right, black 78%, transparent 100%)',
            }}
          >
            <div
              className="upward-liquid-caustic-a absolute -left-[10%] -top-[45%] h-[190%] w-[58%] rounded-full opacity-50"
              style={{
                background:
                  'radial-gradient(closest-side, rgba(167, 243, 179, 0.52), rgba(167, 243, 179, 0))',
              }}
            />
            <div
              className="upward-liquid-caustic-b absolute -bottom-[45%] right-[4%] h-[180%] w-[52%] rounded-full opacity-40"
              style={{
                background:
                  'radial-gradient(closest-side, rgba(31, 102, 51, 0.45), rgba(31, 102, 51, 0))',
              }}
            />
            <div
              className="upward-liquid-shimmer absolute inset-y-0 left-0 w-[135%] opacity-35"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 28%, transparent 50%, rgba(255,255,255,0.14) 76%, transparent 100%)',
              }}
            />
          </div>
        </div>

        {/* Back wave layer (widest translucent sage crest) */}
        <svg
          viewBox="0 0 60 200"
          preserveAspectRatio="none"
          className="upward-wave-back absolute -right-[44px] top-0 h-[200%] w-[60px] will-change-transform"
        >
          <path d={SEAMLESS_WAVE_PATH} className="fill-[#7fd085]/45 dark:fill-[#4ead66]/40" />
        </svg>

        {/* Middle wave layer (counter-scrolling translucent jade wave) */}
        <svg
          viewBox="0 0 60 200"
          preserveAspectRatio="none"
          className="upward-wave-mid absolute -right-[38px] top-0 h-[200%] w-[60px] will-change-transform"
        >
          <path d={SEAMLESS_WAVE_PATH} className="fill-[#64bd6c]/65 dark:fill-[#3d9855]/60" />
        </svg>

        {/* Front wave layer (matches solid body right edge exactly: #5bb062 / dark #3a9252) */}
        <svg
          viewBox="0 0 60 200"
          preserveAspectRatio="none"
          className="upward-wave-front absolute -right-[32px] top-0 h-[200%] w-[60px] will-change-transform"
        >
          <path d={SEAMLESS_WAVE_PATH} className="fill-[#5bb062] dark:fill-[#3a9252]" />
        </svg>
      </div>
    </div>
  );
}
