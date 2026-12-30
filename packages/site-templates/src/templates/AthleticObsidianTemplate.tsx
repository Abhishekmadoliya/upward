'use client';

import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, Instagram, Mail, Youtube } from 'lucide-react';
import { SiteLogo } from '../components/SiteLogo';
import { SiteLeadForm } from '../components/SiteLeadForm';
import {
  getButtonRadiusClass,
  getCardRadiusClass,
  type TrainerSiteRenderProps,
} from '../types';

export function AthleticObsidianTemplate({
  slug,
  content,
  theme,
  apiUrl,
  isPreview,
  coachPhone,
}: TrainerSiteRenderProps) {
  const [openFaq, setOpenFaq] = useState<string | null>(content.faqs?.[0]?.id ?? null);
  const accent = theme.accentColor || '#10B981';
  const btnRadius = getButtonRadiusClass(theme.buttonStyle);
  const cardRadius = getCardRadiusClass(theme.buttonStyle);
  const phone = content.contactPhone || coachPhone;
  const stats = content.stats?.length ? content.stats : [];
  const programs = content.programs?.length ? content.programs : [];
  const transformations = content.transformations?.length ? content.transformations : [];
  const testimonials = content.testimonials?.length ? content.testimonials : [];
  const faqs = content.faqs?.length ? content.faqs : [];
  const certs = content.certifications?.length ? content.certifications : [];

  return (
    <div className="min-h-screen bg-[#0A0F0E] text-white antialiased">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0F0E]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <SiteLogo
              brandName={content.brandName}
              logoUrl={content.logoUrl}
              accentColor={accent}
              size="sm"
              shape="sharp"
            />
            <span className="truncate text-sm font-bold uppercase tracking-wider">
              {content.brandName}
            </span>
          </div>
          <a
            href="#apply"
            style={{ backgroundColor: accent }}
            className={`inline-flex shrink-0 items-center gap-1.5 ${btnRadius} px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#04100C] transition hover:opacity-90`}
          >
            Join now
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Bold Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        {content.heroImageUrl && (
          <img
            src={content.heroImageUrl}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
          />
        )}
        <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em]" style={{ color: accent }}>
              {content.tagline || 'Performance & Physique Coaching'}
            </p>
            <h1 className="text-4xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-6xl">
              {content.heroHeadline || content.brandName}
            </h1>
            {content.heroSubheadline && (
              <p className="max-w-xl text-base leading-relaxed text-slate-300">
                {content.heroSubheadline}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#apply"
                style={{ backgroundColor: accent }}
                className={`inline-flex items-center gap-2 ${btnRadius} px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#04100C] transition hover:opacity-90`}
              >
                {content.heroCtaLabel || 'Apply for coaching'}
                <ArrowRight className="h-4 w-4" />
              </a>
              {programs.length > 0 && (
                <a
                  href="#programs"
                  className={`inline-flex items-center gap-2 ${btnRadius} border border-white/20 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10`}
                >
                  Training programs
                </a>
              )}
            </div>
          </div>

          {stats.length > 0 && (
            <div className="mt-14 grid max-w-3xl grid-cols-2 gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-3">
              {stats.map((st) => (
                <div key={st.label} className="bg-[#0F1715] px-5 py-4">
                  <div className="text-2xl font-extrabold tabular-nums" style={{ color: accent }}>
                    {st.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Content + Application */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-5 py-16 sm:px-6 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {(content.aboutHeading || content.aboutBody) && (
            <section className={`${cardRadius} border border-white/10 bg-[#101816] p-6 sm:p-8`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                System
              </p>
              <h2 className="mt-1.5 text-2xl font-bold uppercase tracking-tight">
                {content.aboutHeading || 'Built for measurable progress'}
              </h2>
              {content.aboutBody && (
                <p className="mt-3 text-sm leading-7 text-slate-300">{content.aboutBody}</p>
              )}
              {certs.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  {certs.map((c) => (
                    <span
                      key={c}
                      className="border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {programs.length > 0 && (
            <section id="programs" className="space-y-4">
              <h2 className="text-xl font-bold uppercase tracking-wide">Programs</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {programs.map((prog) => (
                  <div
                    key={prog.id}
                    className={`${cardRadius} border bg-[#101816] p-6`}
                    style={{ borderColor: prog.featured ? accent : 'rgba(255,255,255,0.1)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold uppercase tracking-tight">{prog.title}</h3>
                        {prog.duration && (
                          <p className="text-xs text-slate-400">{prog.duration}</p>
                        )}
                      </div>
                      {prog.priceLabel && (
                        <span
                          className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#04100C]"
                          style={{ backgroundColor: accent }}
                        >
                          {prog.priceLabel}
                        </span>
                      )}
                    </div>
                    {prog.description && (
                      <p className="mt-3 text-xs leading-relaxed text-slate-300">
                        {prog.description}
                      </p>
                    )}
                    {prog.features.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
                        {prog.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs text-slate-200">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                            {feat}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {transformations.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold uppercase tracking-wide">Results</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {transformations.map((tr) => (
                  <div
                    key={tr.clientName}
                    className={`${cardRadius} overflow-hidden border border-white/10 bg-[#101816]`}
                  >
                    {(tr.afterPhotoUrl || tr.beforePhotoUrl) && (
                      <img
                        src={tr.afterPhotoUrl || tr.beforePhotoUrl}
                        alt={tr.clientName}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    )}
                    <div className="p-5">
                      <div className="text-sm font-bold uppercase tracking-wide">
                        {tr.clientName}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{tr.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {testimonials.length > 0 && (
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className={`${cardRadius} border border-white/10 bg-[#101816] p-5`}
                >
                  <p className="text-sm leading-relaxed text-slate-200">&ldquo;{t.quote}&rdquo;</p>
                  <footer className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <span className="font-semibold text-white">{t.name}</span>
                    {t.result && <span style={{ color: accent }} className="font-semibold">{t.result}</span>}
                  </footer>
                </blockquote>
              ))}
            </section>
          )}

          {faqs.length > 0 && (
            <section className={`${cardRadius} border border-white/10 bg-[#101816] p-6`}>
              <h2 className="text-lg font-bold uppercase tracking-wide">FAQ</h2>
              <div className="mt-4 divide-y divide-white/10">
                {faqs.map((faq) => {
                  const open = openFaq === faq.id;
                  return (
                    <div key={faq.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-white"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-400">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <SiteLeadForm
              slug={slug}
              brandName={content.brandName}
              theme={{ ...theme, surfaceMode: 'dark' }}
              apiUrl={apiUrl}
              isPreview={isPreview}
              contactPhone={phone}
              showWhatsApp={content.showWhatsApp ?? true}
              heading="Apply for coaching"
              subheading="Limited roster spots. Submit your intake below."
            />
          </div>
        </aside>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>{content.brandName} {content.footerNote ? `· ${content.footerNote}` : ''}</span>
          <div className="flex items-center gap-4">
            {content.socials?.instagram && (
              <a href={content.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-white">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {content.socials?.youtube && (
              <a href={content.socials.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-white">
                <Youtube className="h-4 w-4" />
              </a>
            )}
            {content.contactEmail && (
              <a href={`mailto:${content.contactEmail}`} aria-label="Email" className="hover:text-white">
                <Mail className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
