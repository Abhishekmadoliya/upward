'use client';

import React, { useState } from 'react';
import { Check, Eye, Sparkles } from 'lucide-react';
import type { SiteTemplateMeta } from '@fitpro/shared-types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TemplateGalleryProps {
  templates: SiteTemplateMeta[];
  selectedKey: string;
  onSelect: (template: SiteTemplateMeta) => void;
  onPreview?: (template: SiteTemplateMeta) => void;
}

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'wellness', label: 'Wellness' },
  { key: 'editorial', label: 'Editorial' },
  { key: 'performance', label: 'Performance' },
  { key: 'creator', label: 'Creator' },
] as const;

export function TemplateGallery({
  templates,
  selectedKey,
  onSelect,
  onPreview,
}: TemplateGalleryProps) {
  const [category, setCategory] = useState<string>('all');

  const filtered =
    category === 'all' ? templates : templates.filter((t) => t.category === category);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.key}
            type="button"
            variant={category === cat.key ? 'default' : 'outline'}
            size="sm"
            className="h-7 px-3 text-xs"
            onClick={() => setCategory(cat.key)}
          >
            {cat.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((tpl) => {
          const isSelected = tpl.key === selectedKey;
          return (
            <div
              key={tpl.key}
              className={cn(
                'group overflow-hidden rounded-lg border bg-card transition',
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/50'
              )}
            >
              {/* Preview Frame */}
              <button
                type="button"
                onClick={() => onSelect(tpl)}
                className="relative block w-full overflow-hidden border-b bg-muted text-left"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  {tpl.previewImageUrl ? (
                    <img
                      src={tpl.previewImageUrl}
                      alt={tpl.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center text-xs text-white/80"
                      style={{ backgroundColor: tpl.accentColor }}
                    >
                      {tpl.name}
                    </div>
                  )}
                  <div
                    className={cn(
                      'absolute inset-0',
                      tpl.supportsDark
                        ? 'bg-gradient-to-t from-[#0A0F0E]/85 via-[#0A0F0E]/30 to-transparent'
                        : 'bg-gradient-to-t from-black/55 via-black/15 to-transparent'
                    )}
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded-full border border-white/60 shadow-sm"
                      style={{ backgroundColor: tpl.accentColor }}
                      title={`Default accent ${tpl.accentColor}`}
                    />
                    <span className="rounded bg-black/55 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
                      {tpl.category}
                    </span>
                    {tpl.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-900">
                        <Sparkles className="h-2.5 w-2.5" /> Popular
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow">
                      <Check className="h-3 w-3" /> Selected
                    </span>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-sm font-semibold">{tpl.name}</div>
                    <div className="text-[11px] text-white/80">{tpl.tagline}</div>
                  </div>
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 p-4">
                <p className="line-clamp-2 text-xs text-muted-foreground">{tpl.description}</p>
                <div className="flex shrink-0 items-center gap-1.5">
                  {onPreview && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => onPreview(tpl)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? 'secondary' : 'default'}
                    className="h-8 px-3 text-xs"
                    onClick={() => onSelect(tpl)}
                  >
                    {isSelected ? 'Active' : 'Use'}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
          No templates match this category yet.
        </div>
      )}
    </div>
  );
}
