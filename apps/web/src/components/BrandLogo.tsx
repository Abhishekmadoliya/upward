'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoMarkProps {
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Clean static Upward brand icon (watermark-free PNG optimized for UI headers & favicons).
 */
export function BrandLogoMark({
  size = 32,
  className,
  alt = 'Upward',
}: BrandLogoMarkProps) {
  return (
    <img
      src="/brand/logo.png"
      alt={alt}
      width={size}
      height={size}
      className={cn(
        'shrink-0 rounded-lg bg-[#0B1C16] object-cover select-none',
        className
      )}
      style={{ width: size, height: size }}
    />
  );
}

/**
 * Compact inline animated Upward logo emblem (muted, plays once with crisp poster fallback).
 */
export function AnimatedLogoMark({
  size = 76,
  loop = false,
  className,
}: {
  size?: number;
  loop?: boolean;
  className?: string;
}) {
  return (
    <video
      src="/brand/logo-animated.mp4"
      poster="/brand/logo.png"
      autoPlay
      muted
      loop={loop}
      playsInline
      preload="auto"
      aria-label="Upward animated logo"
      className={cn(
        'shrink-0 rounded-2xl bg-[#091916] object-cover shadow-md select-none',
        className
      )}
      style={{ width: size, height: size }}
    />
  );
}

const INTRO_SESSION_KEY = 'upward_intro_seen_v1';

/**
 * Full-screen animated intro splash that plays once per browser tab session.
 * Smoothly fades out on video end or after 3.4s, and allows clicking anywhere to skip.
 */
export function BrandIntroSplash() {
  const [phase, setPhase] = useState<'hidden' | 'visible' | 'fading'>('hidden');

  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return;
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // If sessionStorage is blocked, play quietly once on mount
    }
    setPhase('visible');

    const fadeTimer = setTimeout(() => {
      setPhase('fading');
    }, 2900);
    const hideTimer = setTimeout(() => {
      setPhase('hidden');
    }, 3400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const dismiss = () => {
    setPhase((prev) => (prev === 'hidden' ? 'hidden' : 'fading'));
    setTimeout(() => setPhase('hidden'), 360);
  };

  if (phase === 'hidden') return null;

  return (
    <div
      role="presentation"
      onClick={dismiss}
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#091916] transition-opacity duration-300',
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      )}
    >
      <video
        src="/brand/logo-animated.mp4"
        poster="/brand/logo.png"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={dismiss}
        className="h-56 w-56 object-contain sm:h-64 sm:w-64"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute bottom-8 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white/70 transition hover:bg-white/15 hover:text-white"
      >
        Skip
      </button>
    </div>
  );
}
