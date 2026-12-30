'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Monitor,
  Rocket,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BUILTIN_SITE_TEMPLATES,
  TrainerSiteRenderer,
  getDefaultThemeForTemplate,
} from '@fitpro/site-templates';
import type { TrainerWebsiteSnapshot } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';

export default function TrainerSitePreviewPage() {
  const api = useApiClient();
  const searchParams = useSearchParams();
  const overrideTemplate = searchParams.get('template');

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [slug, setSlug] = useState('preview');
  const [isPublished, setIsPublished] = useState(false);
  const [liveUrl, setLiveUrl] = useState('');
  const [snapshot, setSnapshot] = useState<TrainerWebsiteSnapshot | null>(null);
  const [coachPhone, setCoachPhone] = useState<string | undefined>(undefined);
  const [selectedTemplate, setSelectedTemplate] = useState('clinical-forest');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  useEffect(() => {
    let cancelled = false;
    api
      .getWebsitePreview()
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        setSlug(data.slug);
        setIsPublished(Boolean(data.isPublished));
        setLiveUrl(data.liveUrl);
        setCoachPhone(data.coach?.phone);
        setSnapshot(data.draftSite);
        setSelectedTemplate(overrideTemplate || data.draftSite.templateKey || 'clinical-forest');
      })
      .catch((err: any) => {
        toast.error(err.message || 'Could not load draft preview.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, overrideTemplate]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await api.publishWebsite(slug);
      setIsPublished(true);
      setLiveUrl(res.data.liveUrl);
      toast.success('Published to your subdomain!', {
        description: res.data.liveUrl,
      });
    } catch (err: any) {
      toast.error(err.message || 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  if (loading || !snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1915] text-sm text-white/70">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading draft preview...
      </div>
    );
  }

  const activeTheme =
    selectedTemplate === snapshot.templateKey
      ? snapshot.theme
      : getDefaultThemeForTemplate(selectedTemplate);

  const frameWidth =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1715]">
      {/* Sticky Preview Toolbar */}
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B1915] px-4 py-2.5 text-white">
        <div className="flex items-center gap-3">
          <Link
            href="/settings/website"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Editor
          </Link>
          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
            Draft preview
          </span>
          <span className="hidden font-mono text-xs text-white/50 sm:inline">
            {slug}.fitpro.com
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick template compare switcher */}
          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="rounded-md border border-white/15 bg-[#12251F] px-2.5 py-1.5 text-xs text-white focus:outline-none"
            aria-label="Preview template"
          >
            {BUILTIN_SITE_TEMPLATES.map((tpl) => (
              <option key={tpl.key} value={tpl.key}>
                {tpl.name}
              </option>
            ))}
          </select>

          {/* Viewport Switcher */}
          <div className="hidden items-center rounded-md border border-white/15 bg-[#12251F] p-0.5 sm:flex">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`rounded p-1.5 ${
                viewport === 'desktop' ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white'
              }`}
              title="Desktop"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`rounded p-1.5 ${
                viewport === 'tablet' ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white'
              }`}
              title="Tablet (768px)"
            >
              <Tablet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`rounded p-1.5 ${
                viewport === 'mobile' ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white'
              }`}
              title="Mobile (390px)"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          {isPublished && liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-white/80 hover:bg-white/10 md:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Live
            </a>
          )}

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0D8075] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A6A61] disabled:opacity-60"
          >
            {publishing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Rocket className="h-3.5 w-3.5" />
            )}
            {isPublished ? 'Update live' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Rendered Template Frame */}
      <div className="flex flex-1 justify-center overflow-auto bg-[#0F1715] p-0 sm:p-4">
        <div
          className={`w-full overflow-hidden bg-white shadow-2xl transition-all ${frameWidth} ${
            viewport !== 'desktop' ? 'rounded-xl border border-white/15' : ''
          }`}
        >
          <TrainerSiteRenderer
            templateKey={selectedTemplate}
            slug={slug}
            content={snapshot.content}
            theme={activeTheme}
            isPreview
            coachPhone={coachPhone}
          />
        </div>
      </div>
    </div>
  );
}
