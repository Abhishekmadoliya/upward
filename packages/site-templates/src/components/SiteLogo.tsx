'use client';

import React from 'react';

interface SiteLogoProps {
  brandName: string;
  logoUrl?: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'rounded' | 'circle' | 'sharp';
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'FP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function SiteLogo({
  brandName,
  logoUrl,
  accentColor = '#0D8075',
  size = 'md',
  shape = 'rounded',
}: SiteLogoProps) {
  const sizeClass =
    size === 'lg' ? 'h-16 w-16 text-xl' : size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';
  const radiusClass =
    shape === 'circle' ? 'rounded-full' : shape === 'sharp' ? 'rounded-none' : 'rounded-lg';

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${brandName} logo`}
        className={`${sizeClass} ${radiusClass} shrink-0 object-cover border border-black/10 bg-white`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: accentColor }}
      className={`${sizeClass} ${radiusClass} flex shrink-0 items-center justify-center font-bold tracking-tight text-white`}
      aria-label={`${brandName} monogram`}
    >
      {getInitials(brandName)}
    </div>
  );
}
