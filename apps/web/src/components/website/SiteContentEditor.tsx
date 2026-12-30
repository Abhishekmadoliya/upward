'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  TrainerSiteContent,
  TrainerSiteTheme,
} from '@fitpro/shared-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ImageUploadField } from './ImageUploadField';

interface SiteContentEditorProps {
  theme: TrainerSiteTheme;
  content: TrainerSiteContent;
  onThemeChange: (next: TrainerSiteTheme) => void;
  onContentChange: (next: TrainerSiteContent) => void;
}

const ACCENT_PRESETS = ['#0D8075', '#1F4E46', '#10B981', '#2563EB', '#0F172A', '#B45309'];

const EDITOR_SECTIONS = [
  { id: 'hero', label: 'Hero & About' },
  { id: 'programs', label: 'Programs' },
  { id: 'proof', label: 'Results & FAQ' },
  { id: 'contact', label: 'Contact & Socials' },
  { id: 'seo', label: 'SEO' },
] as const;

export function SiteContentEditor({
  theme,
  content,
  onThemeChange,
  onContentChange,
}: SiteContentEditorProps) {
  const [section, setSection] = useState<(typeof EDITOR_SECTIONS)[number]['id']>('hero');

  const update = <K extends keyof TrainerSiteContent>(key: K, val: TrainerSiteContent[K]) => {
    onContentChange({ ...content, [key]: val });
  };

  const stats = content.stats || [];
  const programs = content.programs || [];
  const transformations = content.transformations || [];
  const testimonials = content.testimonials || [];
  const faqs = content.faqs || [];

  return (
    <div className="space-y-5">
      {/* Theme Accent Bar */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border bg-muted/20 p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Accent color</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            {ACCENT_PRESETS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onThemeChange({ ...theme, accentColor: hex })}
                className={`h-6 w-6 rounded-full border transition ${
                  theme.accentColor.toLowerCase() === hex.toLowerCase()
                    ? 'scale-110 border-foreground ring-2 ring-primary/30'
                    : 'border-black/15'
                }`}
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
            <input
              type="color"
              value={theme.accentColor}
              onChange={(e) => onThemeChange({ ...theme, accentColor: e.target.value })}
              className="h-6 w-8 cursor-pointer rounded border bg-transparent"
              aria-label="Custom accent color"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Button corners</Label>
          <div className="flex items-center gap-1.5">
            {(['sharp', 'rounded', 'pill'] as const).map((style) => (
              <Button
                key={style}
                type="button"
                size="sm"
                variant={theme.buttonStyle === style ? 'default' : 'outline'}
                className="h-7 px-2.5 text-xs capitalize"
                onClick={() => onThemeChange({ ...theme, buttonStyle: style })}
              >
                {style}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Surface mode</Label>
          <div className="flex items-center gap-1.5">
            {(['light', 'dark'] as const).map((mode) => (
              <Button
                key={mode}
                type="button"
                size="sm"
                variant={theme.surfaceMode === mode ? 'default' : 'outline'}
                className="h-7 px-3 text-xs capitalize"
                onClick={() => onThemeChange({ ...theme, surfaceMode: mode })}
              >
                {mode}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b pb-3">
        {EDITOR_SECTIONS.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={section === tab.id ? 'default' : 'ghost'}
            className="h-8 px-3 text-xs"
            onClick={() => setSection(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* HERO & ABOUT */}
      {section === 'hero' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium">Hero headline</Label>
              <Input
                value={content.heroHeadline || ''}
                onChange={(e) => update('heroHeadline', e.target.value)}
                placeholder="Build lasting strength without crash diets."
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium">Hero subheadline</Label>
              <Textarea
                rows={3}
                value={content.heroSubheadline || ''}
                onChange={(e) => update('heroSubheadline', e.target.value)}
                placeholder="Explain who you help and what makes your coaching different..."
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Primary button text</Label>
              <Input
                value={content.heroCtaLabel || ''}
                onChange={(e) => update('heroCtaLabel', e.target.value)}
                placeholder="Apply for coaching"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Specializations (comma-separated)</Label>
              <Input
                value={(content.specialization || []).join(', ')}
                onChange={(e) =>
                  update(
                    'specialization',
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
                placeholder="Fat Loss, Muscle Gain, PCOD/Thyroid"
              />
            </div>
          </div>

          <ImageUploadField
            label="Hero cover image (optional)"
            description="Wide photo displayed in your hero section. Recommended 1600×1000."
            purpose="cover"
            aspect="wide"
            value={content.heroImageUrl || ''}
            onChange={(url) => update('heroImageUrl', url)}
          />

          <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium">About heading</Label>
              <Input
                value={content.aboutHeading || ''}
                onChange={(e) => update('aboutHeading', e.target.value)}
                placeholder="Coaching built around real life"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium">About body</Label>
              <Textarea
                rows={4}
                value={content.aboutBody || ''}
                onChange={(e) => update('aboutBody', e.target.value)}
              />
            </div>
          </div>

          {/* Stats */}
          <div className="space-y-2 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Highlight metrics</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => update('stats', [...stats, { value: '50+', label: 'New metric' }])}
              >
                <Plus className="h-3 w-3" /> Add stat
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {stats.map((st, idx) => (
                <div key={idx} className="flex items-center gap-1.5 rounded-md border p-2">
                  <Input
                    value={st.value}
                    onChange={(e) => {
                      const next = [...stats];
                      next[idx] = { ...st, value: e.target.value };
                      update('stats', next);
                    }}
                    placeholder="5+"
                    className="h-7 w-20 text-xs font-semibold"
                  />
                  <Input
                    value={st.label}
                    onChange={(e) => {
                      const next = [...stats];
                      next[idx] = { ...st, label: e.target.value };
                      update('stats', next);
                    }}
                    placeholder="Years"
                    className="h-7 flex-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => update('stats', stats.filter((_, i) => i !== idx))}
                    className="p-1 text-muted-foreground hover:text-destructive"
                    aria-label="Remove stat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROGRAMS */}
      {section === 'programs' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Coaching programs</h3>
              <p className="text-xs text-muted-foreground">
                Showcase packages clients can inquire about on your site.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                update('programs', [
                  ...programs,
                  {
                    id: `prog-${Date.now()}`,
                    title: 'Custom Coaching',
                    duration: '12 Weeks',
                    priceLabel: '',
                    description: '',
                    features: ['Personalized workout plan', 'Nutrition targets'],
                    featured: false,
                  },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add program
            </Button>
          </div>

          {programs.map((prog, idx) => (
            <div key={prog.id} className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Program {idx + 1}
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch
                      checked={Boolean(prog.featured)}
                      onCheckedChange={(checked) => {
                        const next = [...programs];
                        next[idx] = { ...prog, featured: checked };
                        update('programs', next);
                      }}
                    />
                    Featured
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-destructive hover:text-destructive"
                    onClick={() => update('programs', programs.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  value={prog.title}
                  onChange={(e) => {
                    const next = [...programs];
                    next[idx] = { ...prog, title: e.target.value };
                    update('programs', next);
                  }}
                  placeholder="Program title"
                  className="text-xs"
                />
                <Input
                  value={prog.duration || ''}
                  onChange={(e) => {
                    const next = [...programs];
                    next[idx] = { ...prog, duration: e.target.value };
                    update('programs', next);
                  }}
                  placeholder="12 Weeks"
                  className="text-xs"
                />
                <Input
                  value={prog.priceLabel || ''}
                  onChange={(e) => {
                    const next = [...programs];
                    next[idx] = { ...prog, priceLabel: e.target.value };
                    update('programs', next);
                  }}
                  placeholder="Badge / Price (e.g. Most popular)"
                  className="text-xs"
                />
              </div>

              <Textarea
                rows={2}
                value={prog.description || ''}
                onChange={(e) => {
                  const next = [...programs];
                  next[idx] = { ...prog, description: e.target.value };
                  update('programs', next);
                }}
                placeholder="Brief summary of who this plan suits..."
                className="text-xs"
              />

              <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">
                  Included features (one per line)
                </Label>
                <Textarea
                  rows={3}
                  value={prog.features.join('\n')}
                  onChange={(e) => {
                    const next = [...programs];
                    next[idx] = {
                      ...prog,
                      features: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    };
                    update('programs', next);
                  }}
                  className="text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RESULTS, TESTIMONIALS & FAQ */}
      {section === 'proof' && (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Certifications (comma-separated)</Label>
            <Input
              value={(content.certifications || []).join(', ')}
              onChange={(e) =>
                update(
                  'certifications',
                  e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                )
              }
              placeholder="ACE Certified PT, Precision Nutrition L1"
            />
          </div>

          {/* Transformations */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Client transformations</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() =>
                  update('transformations', [
                    ...transformations,
                    { clientName: '', description: '' },
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Add result
              </Button>
            </div>
            {transformations.map((tr, idx) => (
              <div key={idx} className="space-y-3 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Result {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        'transformations',
                        transformations.filter((_, i) => i !== idx)
                      )
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    value={tr.clientName}
                    onChange={(e) => {
                      const next = [...transformations];
                      next[idx] = { ...tr, clientName: e.target.value };
                      update('transformations', next);
                    }}
                    placeholder="Client name (e.g. Pooja M.)"
                    className="text-xs"
                  />
                  <Input
                    value={tr.description}
                    onChange={(e) => {
                      const next = [...transformations];
                      next[idx] = { ...tr, description: e.target.value };
                      update('transformations', next);
                    }}
                    placeholder="Lost 9 kg in 12 weeks"
                    className="text-xs"
                  />
                </div>
                <ImageUploadField
                  label="Result photo (optional)"
                  purpose="transformation"
                  aspect="wide"
                  value={tr.afterPhotoUrl || ''}
                  onChange={(url) => {
                    const next = [...transformations];
                    next[idx] = { ...tr, afterPhotoUrl: url };
                    update('transformations', next);
                  }}
                />
              </div>
            ))}
          </div>

          {/* Testimonials */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Testimonials</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() =>
                  update('testimonials', [
                    ...testimonials,
                    { id: `test-${Date.now()}`, name: '', result: '', quote: '' },
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Add quote
              </Button>
            </div>
            {testimonials.map((t, idx) => (
              <div key={t.id} className="space-y-2 rounded-lg border p-3">
                <div className="flex gap-2">
                  <Input
                    value={t.name}
                    onChange={(e) => {
                      const next = [...testimonials];
                      next[idx] = { ...t, name: e.target.value };
                      update('testimonials', next);
                    }}
                    placeholder="Name"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={t.result || ''}
                    onChange={(e) => {
                      const next = [...testimonials];
                      next[idx] = { ...t, result: e.target.value };
                      update('testimonials', next);
                    }}
                    placeholder="Result tag"
                    className="h-8 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        'testimonials',
                        testimonials.filter((_, i) => i !== idx)
                      )
                    }
                    className="px-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={t.quote}
                  onChange={(e) => {
                    const next = [...testimonials];
                    next[idx] = { ...t, quote: e.target.value };
                    update('testimonials', next);
                  }}
                  placeholder="Client quote..."
                  className="text-xs"
                />
              </div>
            ))}
          </div>

          {/* FAQs */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">FAQs</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() =>
                  update('faqs', [
                    ...faqs,
                    { id: `faq-${Date.now()}`, question: '', answer: '' },
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Add FAQ
              </Button>
            </div>
            {faqs.map((faq, idx) => (
              <div key={faq.id} className="space-y-2 rounded-lg border p-3">
                <div className="flex gap-2">
                  <Input
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...faq, question: e.target.value };
                      update('faqs', next);
                    }}
                    placeholder="Question"
                    className="h-8 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => update('faqs', faqs.filter((_, i) => i !== idx))}
                    className="px-1 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[idx] = { ...faq, answer: e.target.value };
                    update('faqs', next);
                  }}
                  placeholder="Answer..."
                  className="text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTACT & SOCIALS */}
      {section === 'contact' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">WhatsApp / Contact phone</Label>
              <Input
                value={content.contactPhone || ''}
                onChange={(e) => update('contactPhone', e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Contact email</Label>
              <Input
                type="email"
                value={content.contactEmail || ''}
                onChange={(e) => update('contactEmail', e.target.value)}
                placeholder="coach@domain.com"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-xs font-medium">Show WhatsApp chat button</div>
              <div className="text-[11px] text-muted-foreground">
                Displays a direct WhatsApp link alongside your inquiry form.
              </div>
            </div>
            <Switch
              checked={content.showWhatsApp ?? true}
              onCheckedChange={(checked) => update('showWhatsApp', checked)}
            />
          </label>

          <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Instagram URL</Label>
              <Input
                value={content.socials?.instagram || ''}
                onChange={(e) =>
                  update('socials', { ...(content.socials || {}), instagram: e.target.value })
                }
                placeholder="https://instagram.com/yourhandle"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">YouTube URL</Label>
              <Input
                value={content.socials?.youtube || ''}
                onChange={(e) =>
                  update('socials', { ...(content.socials || {}), youtube: e.target.value })
                }
                placeholder="https://youtube.com/@yourchannel"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Footer note</Label>
            <Input
              value={content.footerNote || ''}
              onChange={(e) => update('footerNote', e.target.value)}
              placeholder="Powered by Upward"
            />
          </div>
        </div>
      )}

      {/* SEO */}
      {section === 'seo' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Page title</Label>
            <Input
              value={content.seo?.title || ''}
              onChange={(e) =>
                update('seo', { ...(content.seo || {}), title: e.target.value })
              }
              placeholder={`${content.brandName} — Online Fitness Coaching`}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Meta description</Label>
            <Textarea
              rows={2}
              value={content.seo?.description || ''}
              onChange={(e) =>
                update('seo', { ...(content.seo || {}), description: e.target.value })
              }
              placeholder="Short description shown on Google and WhatsApp link previews..."
            />
          </div>
          <ImageUploadField
            label="Social share (OG) image"
            description="Shown when sharing your subdomain on WhatsApp, Instagram, or X."
            purpose="og"
            aspect="wide"
            value={content.seo?.ogImageUrl || ''}
            onChange={(url) =>
              update('seo', { ...(content.seo || {}), ogImageUrl: url })
            }
          />
          {/* Search preview */}
          <div className="rounded-lg border bg-white p-4 text-left">
            <div className="text-[11px] text-emerald-700">https://your-slug.fitpro.com</div>
            <div className="mt-0.5 text-base font-medium text-blue-700">
              {content.seo?.title || `${content.brandName} — Online Fitness Coaching`}
            </div>
            <div className="mt-0.5 line-clamp-2 text-xs text-slate-600">
              {content.seo?.description ||
                content.heroSubheadline ||
                'Personalized fitness and nutrition coaching.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
