'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Instagram,
  Mail,
  Youtube,
} from 'lucide-react';
import { SiteLogo } from '../components/SiteLogo';
import { SiteLeadForm } from '../components/SiteLeadForm';
import {
  getButtonRadiusClass,
  getCardRadiusClass,
  type TrainerSiteRenderProps,
} from '../types';

export function ClinicalForestTemplate({
  slug,
  content,
  theme,
  apiUrl,
  isPreview,
  coachPhone,
}: TrainerSiteRenderProps) {
  const [openFaq, setOpenFaq] = useState<string | null>(content.faqs?.[0]?.id ?? null);
  const accent = theme.accentColor || '#0D8075';
  const btnRadius = getButtonRadiusClass(theme.buttonStyle);
  const cardRadius = getCardRadiusClass(theme.buttonStyle);
  const phone = content.contactPhone || coachPhone;
  const specs = content.specialization?.length ? content.specialization : [];
  const stats = content.stats?.length ? content.stats : [];
  const programs = content.programs?.length ? content.programs : [];
  const transformations = content.transformations?.length ? content.transformations : [];
  const testimonials = content.testimonials?.length ? content.testimonials : [];
  const faqs = content.faqs?.length ? content.faqs : [];
  const certs = content.certifications?.length ? content.certifications : [];

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#10251F] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE3E0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <SiteLogo brandName={content.brandName} logoUrl={content.logoUrl} accentColor={accent} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-[#10251F]">
                {content.brandName}
              </div>
              {content.tagline && (
                <div className="truncate text-[11px] text-[#52635D]">{content.tagline}</div>
              )}
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#52635D] md:flex">
            {programs.length > 0 && <a href="#programs" className="hover:text-[#10251F]">Programs</a>}
            {transformations.length > 0 && <a href="#results" className="hover:text-[#10251F]">Results</a>}
            {faqs.length > 0 && <a href="#faq" className="hover:text-[#10251F]">FAQ</a>}
          </nav>

          <a
            href="#apply"
            style={{ backgroundColor: accent }}
            className={`inline-flex shrink-0 items-center gap-1.5 ${btnRadius} px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95`}
          >
            {content.heroCtaLabel || 'Apply now'}
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-[#DCE3E0] bg-[#10251F] text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#9EE2D9]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
              {content.tagline || 'Personalized Online Coaching'}
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              {content.heroHeadline || content.brandName}
            </h1>

            {content.heroSubheadline && (
              <p className="max-w-xl text-base leading-relaxed text-[#CBD8D3]">
                {content.heroSubheadline}
              </p>
            )}

            {specs.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {specs.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#E5EFEA]"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#apply"
                style={{ backgroundColor: accent }}
                className={`inline-flex items-center gap-2 ${btnRadius} px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95`}
              >
                {content.heroCtaLabel || 'Apply for coaching'}
                <ArrowRight className="h-4 w-4" />
              </a>
              {programs.length > 0 && (
                <a
                  href="#programs"
                  className={`inline-flex items-center gap-2 ${btnRadius} border border-white/20 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10`}
                >
                  View programs
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className={`${cardRadius} overflow-hidden border border-white/15 bg-[#17332B]`}>
              {content.heroImageUrl ? (
                <img
                  src={content.heroImageUrl}
                  alt={content.brandName}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 p-8 text-center">
                  <SiteLogo
                    brandName={content.brandName}
                    logoUrl={content.logoUrl}
                    accentColor={accent}
                    size="lg"
                  />
                  <div className="text-lg font-semibold">{content.brandName}</div>
                  {stats.length > 0 && (
                    <div className="mt-2 grid w-full grid-cols-3 gap-2 border-t border-white/10 pt-4">
                      {stats.slice(0, 3).map((st) => (
                        <div key={st.label}>
                          <div className="text-lg font-bold tabular-nums">{st.value}</div>
                          <div className="text-[11px] text-[#B7C8C2]">{st.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Lead Form */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-5 py-14 sm:px-6 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          {/* Stats strip */}
          {stats.length > 0 && (
            <div className={`grid grid-cols-2 gap-px overflow-hidden ${cardRadius} border border-[#DCE3E0] bg-[#DCE3E0] sm:grid-cols-3`}>
              {stats.map((st) => (
                <div key={st.label} className="bg-white px-5 py-4">
                  <div className="text-2xl font-bold tabular-nums tracking-tight" style={{ color: accent }}>
                    {st.value}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#52635D]">{st.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* About */}
          {(content.aboutHeading || content.aboutBody) && (
            <section className={`${cardRadius} border border-[#DCE3E0] bg-white p-6 sm:p-8`}>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
                Approach
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#10251F]">
                {content.aboutHeading || 'About the program'}
              </h2>
              {content.aboutBody && (
                <p className="mt-3 text-sm leading-7 text-[#41534D] sm:text-base">
                  {content.aboutBody}
                </p>
              )}
              {certs.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2 border-t border-[#EBF0EE] pt-5">
                  {certs.map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3E0] bg-[#F6F8F7] px-3 py-1.5 text-xs font-medium text-[#10251F]"
                    >
                      <Award className="h-3.5 w-3.5" style={{ color: accent }} />
                      {cert}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Programs */}
          {programs.length > 0 && (
            <section id="programs" className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  Coaching plans
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#10251F]">
                  Choose how we work together
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {programs.map((prog) => (
                  <div
                    key={prog.id}
                    className={`${cardRadius} border bg-white p-6 ${
                      prog.featured ? 'border-[#0D8075] ring-1 ring-[#0D8075]/20' : 'border-[#DCE3E0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[#10251F]">{prog.title}</h3>
                        {prog.duration && (
                          <p className="text-xs text-[#52635D]">{prog.duration}</p>
                        )}
                      </div>
                      {prog.priceLabel && (
                        <span
                          className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                          style={{ backgroundColor: accent }}
                        >
                          {prog.priceLabel}
                        </span>
                      )}
                    </div>
                    {prog.description && (
                      <p className="mt-3 text-xs leading-relaxed text-[#52635D]">
                        {prog.description}
                      </p>
                    )}
                    {prog.features.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-[#EBF0EE] pt-4">
                        {prog.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-xs text-[#2D3E38]">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Transformations */}
          {transformations.length > 0 && (
            <section id="results" className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
                  Outcomes
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#10251F]">
                  Client transformations
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {transformations.map((tr) => (
                  <div
                    key={`${tr.clientName}-${tr.description}`}
                    className={`${cardRadius} overflow-hidden border border-[#DCE3E0] bg-white`}
                  >
                    {tr.afterPhotoUrl || tr.beforePhotoUrl ? (
                      <div className="grid grid-cols-2 gap-px bg-[#DCE3E0]">
                        {tr.beforePhotoUrl && (
                          <img
                            src={tr.beforePhotoUrl}
                            alt={`${tr.clientName} before`}
                            className="aspect-[4/3] w-full object-cover"
                          />
                        )}
                        {tr.afterPhotoUrl && (
                          <img
                            src={tr.afterPhotoUrl}
                            alt={`${tr.clientName} after`}
                            className={`aspect-[4/3] w-full object-cover ${
                              tr.beforePhotoUrl ? '' : 'col-span-2'
                            }`}
                          />
                        )}
                      </div>
                    ) : null}
                    <div className="p-5">
                      <div className="text-sm font-semibold text-[#10251F]">{tr.clientName}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#52635D]">{tr.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Testimonials */}
          {testimonials.length > 0 && (
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className={`${cardRadius} border border-[#DCE3E0] bg-white p-5`}
                >
                  <p className="text-sm leading-relaxed text-[#2D3E38]">&ldquo;{t.quote}&rdquo;</p>
                  <footer className="mt-4 flex items-center justify-between border-t border-[#EBF0EE] pt-3 text-xs">
                    <span className="font-semibold text-[#10251F]">{t.name}</span>
                    {t.result && <span style={{ color: accent }} className="font-medium">{t.result}</span>}
                  </footer>
                </blockquote>
              ))}
            </section>
          )}

          {/* FAQs */}
          {faqs.length > 0 && (
            <section id="faq" className={`${cardRadius} border border-[#DCE3E0] bg-white p-6`}>
              <h2 className="text-xl font-bold tracking-tight text-[#10251F]">Frequently asked</h2>
              <div className="mt-4 divide-y divide-[#EBF0EE]">
                {faqs.map((faq) => {
                  const open = openFaq === faq.id;
                  return (
                    <div key={faq.id} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#10251F]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#52635D] transition-transform ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <p className="mt-2 text-xs leading-relaxed text-[#52635D]">{faq.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Lead Form */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <SiteLeadForm
              slug={slug}
              brandName={content.brandName}
              theme={{ ...theme, surfaceMode: 'light' }}
              apiUrl={apiUrl}
              isPreview={isPreview}
              contactPhone={phone}
              showWhatsApp={content.showWhatsApp ?? true}
            />
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DCE3E0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-6 text-xs text-[#52635D] sm:flex-row sm:px-6">
          <div>
            <span className="font-semibold text-[#10251F]">{content.brandName}</span>
            {content.footerNote ? ` · ${content.footerNote}` : ''}
          </div>
          <div className="flex items-center gap-4">
            {content.socials?.instagram && (
              <a href={content.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-[#10251F]">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {content.socials?.youtube && (
              <a href={content.socials.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-[#10251F]">
                <Youtube className="h-4 w-4" />
              </a>
            )}
            {content.contactEmail && (
              <a href={`mailto:${content.contactEmail}`} aria-label="Email" className="hover:text-[#10251F]">
                <Mail className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
