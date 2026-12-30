'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Rocket,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BUILTIN_SITE_TEMPLATES,
  buildDefaultSiteContent,
  getDefaultThemeForTemplate,
} from '@fitpro/site-templates';
import type {
  SiteTemplateMeta,
  TrainerSiteContent,
  TrainerSiteTheme,
} from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ImageUploadField } from '@/components/website/ImageUploadField';
import { TemplateGallery } from '@/components/website/TemplateGallery';
import { SiteContentEditor } from '@/components/website/SiteContentEditor';
import { SubdomainPicker } from '@/components/website/SubdomainPicker';

const STEPS = [
  { id: 'brand', label: '1. Brand & Logo' },
  { id: 'template', label: '2. Template' },
  { id: 'content', label: '3. Edit Content' },
  { id: 'subdomain', label: '4. Subdomain' },
  { id: 'publish', label: '5. Publish' },
] as const;

type StepId = (typeof STEPS)[number]['id'];

export default function WebsiteSettingsPage() {
  const api = useApiClient();
  const [step, setStep] = useState<StepId>('brand');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [templates, setTemplates] = useState<SiteTemplateMeta[]>(BUILTIN_SITE_TEMPLATES);
  const [slug, setSlug] = useState('');
  const [savedSlug, setSavedSlug] = useState('');
  const [slugAvailable, setSlugAvailable] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [liveUrl, setLiveUrl] = useState('');
  const [templateKey, setTemplateKey] = useState('clinical-forest');
  const [theme, setTheme] = useState<TrainerSiteTheme>(
    getDefaultThemeForTemplate('clinical-forest')
  );
  const [content, setContent] = useState<TrainerSiteContent>(buildDefaultSiteContent());
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [tplRes, previewRes] = await Promise.all([
          api.getSiteTemplates().catch(() => null),
          api.getWebsitePreview(),
        ]);
        if (cancelled) return;

        if (tplRes?.data && tplRes.data.length > 0) {
          setTemplates(tplRes.data);
        }

        const data = previewRes.data;
        setSlug(data.slug || '');
        setSavedSlug(data.slug || '');
        setSlugAvailable(Boolean(data.slug));
        setIsPublished(Boolean(data.isPublished));
        setLiveUrl(data.liveUrl || '');
        setTemplateKey(data.draftSite.templateKey || 'clinical-forest');
        setTheme(
          data.draftSite.theme || getDefaultThemeForTemplate(data.draftSite.templateKey)
        );
        setContent(data.draftSite.content || buildDefaultSiteContent());
      } catch (err: any) {
        toast.error(err.message || 'Could not load website settings.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [api]);

  const handleSaveDraft = useCallback(
    async (opts?: { silent?: boolean; overrideTemplateKey?: string; overrideTheme?: TrainerSiteTheme }) => {
      setSaving(true);
      try {
        const res = await api.saveWebsiteDraft({
          slug: slug.trim() || undefined,
          templateKey: opts?.overrideTemplateKey || templateKey,
          theme: opts?.overrideTheme || theme,
          content,
        });
        setSavedSlug(res.data.slug);
        setSlug(res.data.slug);
        setLiveUrl(res.data.liveUrl);
        setIsPublished(res.data.isPublished);
        setDirty(false);
        if (!opts?.silent) {
          toast.success('Draft saved', {
            description: 'Ready to inspect on /site/preview.',
          });
        }
        return true;
      } catch (err: any) {
        toast.error(err.message || 'Could not save draft.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [api, slug, templateKey, theme, content]
  );

  const handlePublish = async () => {
    const saved = await handleSaveDraft({ silent: true });
    if (!saved) return;

    setPublishing(true);
    try {
      const res = await api.publishWebsite(slug.trim() || undefined);
      setIsPublished(true);
      setSavedSlug(res.data.slug);
      setSlug(res.data.slug);
      setLiveUrl(res.data.liveUrl);
      toast.success('Website published!', {
        description: `Live at ${res.data.liveUrl}`,
      });
    } catch (err: any) {
      toast.error(err.message || 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    try {
      await api.unpublishWebsite();
      setIsPublished(false);
      toast.success('Website unpublished');
    } catch (err: any) {
      toast.error(err.message || 'Could not unpublish website.');
    }
  };

  const handleSelectTemplate = (tpl: SiteTemplateMeta) => {
    setTemplateKey(tpl.key);
    setTheme({ ...tpl.defaultTheme });
    setDirty(true);
    toast.success(`Selected ${tpl.name}`, {
      description: 'Click Edit Content or Preview to customize it.',
    });
  };

  const checklist = [
    { label: 'Brand name added', done: content.brandName.trim().length >= 2 },
    { label: 'Logo uploaded (or monogram ready)', done: true },
    { label: 'Template selected', done: Boolean(templateKey) },
    { label: 'Free subdomain available', done: Boolean(slug) && slugAvailable },
    { label: 'WhatsApp or contact email added', done: Boolean(content.contactPhone || content.contactEmail) },
  ];

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Website"
        description="Build your coaching site from a prebuilt template, preview drafts, and publish to your free subdomain."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isPublished ? 'success' : 'secondary'}>
              {isPublished ? 'Live' : 'Draft'}
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => handleSaveDraft()}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save draft
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link
                href="/site/preview"
                onClick={() => {
                  if (dirty) void handleSaveDraft({ silent: true });
                }}
              >
                <Eye className="h-3.5 w-3.5" />
                Preview site
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={publishing || saving}
              onClick={handlePublish}
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Rocket className="h-3.5 w-3.5" />
              )}
              {isPublished ? 'Update live site' : 'Publish site'}
            </Button>
          </div>
        }
      />

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-card p-1.5">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition ${
              step === s.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {s.label}
          </button>
        ))}
        {dirty && (
          <span className="ml-auto pr-2 text-[11px] font-medium text-warning">
            Unsaved changes
          </span>
        )}
      </div>

      {/* Step 1: Brand & Logo */}
      {step === 'brand' && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Brand identity &amp; logo</CardTitle>
            <CardDescription>
              Start with your coaching brand name and logo. You can switch templates anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="brand-name" className="text-xs font-medium">
                  Brand / Coach name
                </Label>
                <Input
                  id="brand-name"
                  value={content.brandName}
                  onChange={(e) => {
                    setContent({ ...content, brandName: e.target.value });
                    setDirty(true);
                  }}
                  placeholder="e.g. Coach Rahul Fitness"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="brand-tagline" className="text-xs font-medium">
                  Short tagline
                </Label>
                <Input
                  id="brand-tagline"
                  value={content.tagline || ''}
                  onChange={(e) => {
                    setContent({ ...content, tagline: e.target.value });
                    setDirty(true);
                  }}
                  placeholder="Online Fat Loss & Strength Coaching"
                />
              </div>
            </div>

            <ImageUploadField
              label="Brand logo"
              description="Square PNG, JPG, WebP, or SVG (max 5 MB). If omitted, we show a clean monogram badge."
              purpose="logo"
              value={content.logoUrl || ''}
              onChange={(url) => {
                setContent({ ...content, logoUrl: url });
                setDirty(true);
              }}
            />

            <div className="flex justify-end border-t pt-4">
              <Button type="button" size="sm" onClick={() => setStep('template')}>
                Next: Choose template
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Template Picker */}
      {step === 'template' && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Choose a starting template</CardTitle>
            <CardDescription>
              Pick any layout for your brand. Your personalized content renders exclusively on your subdomain.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <TemplateGallery
              templates={templates}
              selectedKey={templateKey}
              onSelect={handleSelectTemplate}
              onPreview={async (tpl) => {
                await handleSaveDraft({
                  silent: true,
                  overrideTemplateKey: tpl.key,
                  overrideTheme: { ...tpl.defaultTheme },
                });
                window.open(`/site/preview?template=${encodeURIComponent(tpl.key)}`, '_blank');
              }}
            />
            <div className="flex justify-between border-t pt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setStep('brand')}>
                Back
              </Button>
              <Button type="button" size="sm" onClick={() => setStep('content')}>
                Next: Edit content
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Edit Content */}
      {step === 'content' && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Edit website content &amp; theme</CardTitle>
            <CardDescription>
              Customize your hero, programs, results, FAQs, WhatsApp, and SEO preview.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <SiteContentEditor
              theme={theme}
              content={content}
              onThemeChange={(next) => {
                setTheme(next);
                setDirty(true);
              }}
              onContentChange={(next) => {
                setContent(next);
                setDirty(true);
              }}
            />
            <div className="flex justify-between border-t pt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setStep('template')}>
                Back
              </Button>
              <Button type="button" size="sm" onClick={() => setStep('subdomain')}>
                Next: Claim subdomain
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Subdomain Search & Claim */}
      {step === 'subdomain' && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Choose your free subdomain</CardTitle>
            <CardDescription>
              Search for an available handle. When you publish, your personalized site goes live in trainerWeb.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <SubdomainPicker
              value={slug}
              currentSavedSlug={savedSlug}
              onChange={(val) => {
                setSlug(val);
                setDirty(true);
              }}
              onAvailabilityChange={setSlugAvailable}
            />
            <div className="flex justify-between border-t pt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setStep('content')}>
                Back
              </Button>
              <Button type="button" size="sm" onClick={() => setStep('publish')}>
                Next: Review &amp; publish
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Review & Publish */}
      {step === 'publish' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="border-b">
              <CardTitle className="text-base">Launch checklist</CardTitle>
              <CardDescription>
                Preview your draft first, then publish to make your subdomain live.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <ul className="space-y-2.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-sm">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        item.done ? 'text-success' : 'text-muted-foreground/40'
                      }`}
                    />
                    <span className={item.done ? 'text-foreground' : 'text-muted-foreground'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link
                    href="/site/preview"
                    onClick={() => {
                      if (dirty) void handleSaveDraft({ silent: true });
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Open Draft Preview
                  </Link>
                </Button>
                <Button type="button" size="sm" disabled={publishing} onClick={handlePublish}>
                  {publishing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Rocket className="h-3.5 w-3.5" />
                  )}
                  {isPublished ? 'Update live site' : 'Publish site'}
                </Button>
                {isPublished && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={handleUnpublish}
                  >
                    Unpublish
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-primary" />
                Your live site URL
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <div className="rounded-md border bg-muted/40 p-3 font-mono text-xs">
                {liveUrl || `http://${slug || 'your-handle'}.localhost:3001`}
              </div>
              <p className="text-xs text-muted-foreground">
                {isPublished
                  ? 'Your personalized coaching site is live and accepting leads.'
                  : 'Publish to activate your public subdomain in apps/trainerWeb.'}
              </p>
              {isPublished && liveUrl && (
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open live subdomain
                  </a>
                </Button>
              )}
              <div className="border-t pt-3 text-[11px] text-muted-foreground">
                Draft preview: <Link href="/site/preview" className="underline hover:text-foreground">/site/preview</Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
