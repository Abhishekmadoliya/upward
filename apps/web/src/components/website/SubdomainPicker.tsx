'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Loader2, Search, XCircle } from 'lucide-react';
import type { SlugAvailabilityResult } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface SubdomainPickerProps {
  value: string;
  currentSavedSlug?: string;
  onChange: (slug: string) => void;
  onAvailabilityChange?: (available: boolean) => void;
  rootDomain?: string;
}

export function SubdomainPicker({
  value,
  currentSavedSlug,
  onChange,
  onAvailabilityChange,
  rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'fitpro.com',
}: SubdomainPickerProps) {
  const api = useApiClient();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<SlugAvailabilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const normalizedInput = value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');

  useEffect(() => {
    if (!normalizedInput) {
      setResult(null);
      setError(null);
      onAvailabilityChange?.(false);
      return;
    }

    if (currentSavedSlug && normalizedInput === currentSavedSlug) {
      setResult({
        slug: normalizedInput,
        normalized: normalizedInput,
        available: true,
        suggestions: [],
      });
      setError(null);
      onAvailabilityChange?.(true);
      return;
    }

    const timer = setTimeout(async () => {
      setChecking(true);
      setError(null);
      try {
        const res = await api.checkSlugAvailability(normalizedInput);
        setResult(res.data);
        onAvailabilityChange?.(res.data.available);
      } catch (err: any) {
        setError(err.message || 'Could not check subdomain availability.');
        onAvailabilityChange?.(false);
      } finally {
        setChecking(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [normalizedInput, currentSavedSlug, api, onAvailabilityChange]);

  const cleanDomain = rootDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="subdomain-search" className="text-xs font-medium">
          Search &amp; claim your free subdomain
        </Label>
        <div className="flex items-center overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
          <div className="pl-3 text-muted-foreground">
            <Search className="h-4 w-4" />
          </div>
          <input
            id="subdomain-search"
            value={value}
            onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            placeholder="e.g. coach-rahul"
            className="flex-1 bg-transparent px-3 py-2.5 font-mono text-sm focus:outline-none"
          />
          <span className="border-l bg-muted px-3 py-2.5 font-mono text-xs text-muted-foreground">
            .{cleanDomain}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Lowercase letters, numbers, and single hyphens (3–32 chars). Renaming later keeps your old link redirecting for 30 days.
        </p>
      </div>

      {/* Availability Status */}
      {checking && (
        <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Checking availability...
        </div>
      )}

      {!checking && error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      {!checking && result && result.available && (
        <div className="flex items-start gap-2.5 rounded-md border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-foreground">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div>
            <div className="font-semibold">
              {currentSavedSlug && result.normalized === currentSavedSlug
                ? 'This is your current subdomain'
                : `${result.normalized}.${cleanDomain} is available`}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
              <Globe className="h-3 w-3" />
              Local dev: http://{result.normalized}.localhost:3001
            </div>
          </div>
        </div>
      )}

      {!checking && result && !result.available && (
        <div className="space-y-2.5 rounded-md border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{result.reason || 'Subdomain is unavailable.'}</span>
          </div>
          {result.suggestions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] text-muted-foreground">Try one of these available handles:</p>
              <div className="flex flex-wrap gap-1.5">
                {result.suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 font-mono text-[11px]"
                    onClick={() => onChange(suggestion)}
                  >
                    {suggestion}.{cleanDomain}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
