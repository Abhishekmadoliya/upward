'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, Instagram, Mail, Youtube } from 'lucide-react';
import { SiteLogo } from '../components/SiteLogo';
import { SiteLeadForm } from '../components/SiteLeadForm';
import {
  getButtonRadiusClass,
  getCardRadiusClass,
  type TrainerSiteRenderProps,
} from '../types';

export function EditorialCoachTemplate({
  slug,
  content,
  theme,
  apiUrl,
  isPreview,
  coachPhone,
}: TrainerSiteRenderProps) {
  const [openFaq, setOpenFaq] = useState<string | null>(content.faqs?.[0]?.id ?? null);
  const accent = theme.accentColor || '#1F4E46';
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
    <div className="min-h-screen bg-[#FAF8F4] text-[#1C1917] antialiased">
      {/* Top Minimal Masthead */}
      <header className="border-b border-[#E5DFD5]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <SiteLogo
              brandName={content.brandName}
              logoUrl={content.logoUrl}
              accentColor={accent}
              size="sm"
              shape="sharp"
            />
            <span className="truncate font-serif text-lg font-medium tracking-tight text-[#1C1917]">
              {content.brandName}
            </span>
          </div>
          <a
            href="#apply"
            style={{ backgroundColor: accent }}
            className={`inline-flex shrink-0 items-center gap-1.5 ${btnRadius} px-4 py-2 text-xs font-medium uppercase tracking-wider text-white transition hover:opacity-90`}
          >
            Inquire
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-end gap-10 border-b border-[#E5DFD5] px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="space-y-6 lg:col-span-7">
          <p className="text-xs font-medium uppercase tracking-[0.18em]" style={{ color: accent }}>
            {content.tagline || 'Private Fitness & Nutrition Coaching'}
          </p>
          <h1 className="font-serif text-4xl font-normal leading-[1.08] tracking-tight text-[#1C1917] sm:text-6xl">
            {content.heroHeadline || content.brandName}
          </h1>
          {content.heroSubheadline && (
            <p className="max-w-lg text-base leading-relaxed text-[#57534E]">
              {content.heroSubheadline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-5 pt-2">
            <a
              href="#apply"
              style={{ backgroundColor: accent }}
              className={`inline-flex items-center gap-2 ${btnRadius} px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90`}
            >
              {content.heroCtaLabel || 'Start your application'}
              <ArrowUpRight className="h-4 w-4" />
            </a>
            {stats.length > 0 && (
              <span className="text-xs text-[#78716C]">
                {stats.map((s) => `${s.value} ${s.label}`).join(' · ')}
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          {content.heroImageUrl ? (
            <img
              src={content.heroImageUrl}
              alt={content.brandName}
              className={`aspect-[4/5] w-full ${cardRadius} border border-[#E5DFD5] object-cover`}
            />
          ) : (
            <div className={`flex aspect-[4/3] flex-col justify-between ${cardRadius} border border-[#E5DFD5] bg-[#F1ECE4] p-8`}>
              <SiteLogo
                brandName={content.brandName}
                logoUrl={content.logoUrl}
                accentColor={accent}
                size="lg"
                shape="sharp"
              />
              <div>
                <div className="font-serif text-2xl text-[#1C1917]">{content.brandName}</div>
                <p className="mt-1 text-xs text-[#57534E]">
                  {content.specialization?.join(' / ') || 'Strength / Nutrition / Longevity'}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Column + Application */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12">
        <div className="space-y-14 lg:col-span-7">
          {(content.aboutHeading || content.aboutBody) && (
            <section className="space-y-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#78716C]">
                Philosophy
              </p>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-[#1C1917]">
                {content.aboutHeading || 'Methodical coaching'}
              </h2>
              {content.aboutBody && (
                <p className="text-base leading-8 text-[#44403C]">{content.aboutBody}</p>
              )}
              {certs.length > 0 && (
                <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[#E5DFD5] pt-5 text-xs text-[#57534E]">
                  {certs.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1.5">
                      <span className="h-1 w-1 rounded-full" style={{ backgroundColor: accent }} />
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {programs.length > 0 && (
            <section id="programs" className="space-y-5">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#78716C]">
                Programs
              </p>
              <div className="divide-y divide-[#E5DFD5] border-y border-[#E5DFD5]">
                {programs.map((prog) => (
                  <div key={prog.id} className="py-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-2xl text-[#1C1917]">{prog.title}</h3>
                      <span className="text-xs uppercase tracking-wider text-[#78716C]">
                        {[prog.duration, prog.priceLabel].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    {prog.description && (
                      <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                        {prog.description}
                      </p>
                    )}
                    {prog.features.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {prog.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-[#44403C]">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                            {f}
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
            <section className="space-y-5">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#78716C]">
                Case Studies
              </p>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {transformations.map((tr) => (
                  <div key={tr.clientName} className={`${cardRadius} overflow-hidden border border-[#E5DFD5] bg-white`}>
                    {(tr.afterPhotoUrl || tr.beforePhotoUrl) && (
                      <img
                        src={tr.afterPhotoUrl || tr.beforePhotoUrl}
                        alt={tr.clientName}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    )}
                    <div className="p-5">
                      <div className="font-serif text-lg text-[#1C1917]">{tr.clientName}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#57534E]">{tr.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {testimonials.length > 0 && (
            <section className="space-y-6">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="border-l-2 pl-5" style={{ borderColor: accent }}>
                  <p className="font-serif text-xl leading-relaxed text-[#1C1917]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <footer className="mt-2 text-xs text-[#78716C]">
                    {t.name}{t.result ? ` — ${t.result}` : ''}
                  </footer>
                </blockquote>
              ))}
            </section>
          )}

          {faqs.length > 0 && (
            <section className="space-y-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#78716C]">
                Common Questions
              </p>
              <div className="divide-y divide-[#E5DFD5] border-y border-[#E5DFD5]">
                {faqs.map((faq) => {
                  const open = openFaq === faq.id;
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#1C1917]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#78716C] transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <p className="mt-2 text-xs leading-relaxed text-[#57534E]">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-8">
            <SiteLeadForm
              slug={slug}
              brandName={content.brandName}
              theme={{ ...theme, surfaceMode: 'light' }}
              apiUrl={apiUrl}
              isPreview={isPreview}
              contactPhone={phone}
              showWhatsApp={content.showWhatsApp ?? true}
              heading="Request a consultation"
              subheading="Leave your details and I will reply with next steps."
            />
          </div>
        </aside>
      </main>

      <footer className="border-t border-[#E5DFD5] bg-[#F5F1EA]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-[#78716C] sm:flex-row sm:px-8">
          <span>{content.brandName} {content.footerNote ? `· ${content.footerNote}` : ''}</span>
          <div className="flex items-center gap-4">
            {content.socials?.instagram && (
              <a href={content.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[#1C1917]">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {content.socials?.youtube && (
              <a href={content.socials.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-[#1C1917]">
                <Youtube className="h-4 w-4" />
              </a>
            )}
            {content.contactEmail && (
              <a href={`mailto:${content.contactEmail}`} aria-label="Email" className="hover:text-[#1C1917]">
                <Mail className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
