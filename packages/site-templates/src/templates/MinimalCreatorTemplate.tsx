'use client';

import React from 'react';
import { ArrowUpRight, Check, Instagram, Mail, MessageCircle, Youtube } from 'lucide-react';
import { SiteLogo } from '../components/SiteLogo';
import { SiteLeadForm } from '../components/SiteLeadForm';
import {
  buildWhatsAppHref,
  getButtonRadiusClass,
  getCardRadiusClass,
  type TrainerSiteRenderProps,
} from '../types';

export function MinimalCreatorTemplate({
  slug,
  content,
  theme,
  apiUrl,
  isPreview,
  coachPhone,
}: TrainerSiteRenderProps) {
  const accent = theme.accentColor || '#2563EB';
  const btnRadius = getButtonRadiusClass(theme.buttonStyle);
  const cardRadius = getCardRadiusClass(theme.buttonStyle);
  const phone = content.contactPhone || coachPhone;
  const whatsappHref = (content.showWhatsApp ?? true)
    ? buildWhatsAppHref(phone, content.brandName, slug)
    : null;
  const programs = content.programs?.length ? content.programs : [];
  const transformations = content.transformations?.length ? content.transformations : [];
  const stats = content.stats?.length ? content.stats : [];

  return (
    <div className="min-h-screen bg-[#F3F6FA] px-4 py-10 text-slate-900 antialiased sm:py-14">
      <div className="mx-auto max-w-lg space-y-6">
        {/* Profile Header Card */}
        <header className={`${cardRadius} border border-slate-200/80 bg-white p-7 text-center shadow-sm`}>
          <div className="flex justify-center">
            <SiteLogo
              brandName={content.brandName}
              logoUrl={content.logoUrl}
              accentColor={accent}
              size="lg"
              shape="circle"
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {content.brandName}
          </h1>
          {content.tagline && (
            <p className="mt-1 text-xs font-medium" style={{ color: accent }}>
              {content.tagline}
            </p>
          )}
          {content.heroSubheadline && (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {content.heroSubheadline}
            </p>
          )}

          {stats.length > 0 && (
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
              {stats.slice(0, 3).map((st) => (
                <div key={st.label}>
                  <div className="text-base font-bold tabular-nums text-slate-900">{st.value}</div>
                  <div className="text-[11px] text-slate-500">{st.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Action Buttons */}
          <div className="mt-5 flex flex-col gap-2.5">
            <a
              href="#apply"
              style={{ backgroundColor: accent }}
              className={`inline-flex w-full items-center justify-center gap-2 ${btnRadius} px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95`}
            >
              {content.heroCtaLabel || 'Apply for coaching'}
              <ArrowUpRight className="h-4 w-4" />
            </a>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex w-full items-center justify-center gap-2 ${btnRadius} border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100`}
              >
                <MessageCircle className="h-4 w-4" style={{ color: accent }} />
                Message on WhatsApp
              </a>
            )}
          </div>

          {/* Social Icons */}
          {(content.socials?.instagram || content.socials?.youtube || content.contactEmail) && (
            <div className="mt-5 flex items-center justify-center gap-4 text-slate-500">
              {content.socials?.instagram && (
                <a href={content.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-slate-900">
                  <Instagram className="h-4 w-4" />
                </a>
              )}
              {content.socials?.youtube && (
                <a href={content.socials.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-slate-900">
                  <Youtube className="h-4 w-4" />
                </a>
              )}
              {content.contactEmail && (
                <a href={`mailto:${content.contactEmail}`} aria-label="Email" className="hover:text-slate-900">
                  <Mail className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </header>

        {/* Compact Programs */}
        {programs.length > 0 && (
          <section className="space-y-3">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Coaching options
            </h2>
            {programs.map((prog) => (
              <div
                key={prog.id}
                className={`${cardRadius} border border-slate-200/80 bg-white p-5 shadow-sm`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{prog.title}</h3>
                    {prog.duration && <p className="text-xs text-slate-500">{prog.duration}</p>}
                  </div>
                  {prog.priceLabel && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: accent }}
                    >
                      {prog.priceLabel}
                    </span>
                  )}
                </div>
                {prog.description && (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{prog.description}</p>
                )}
                {prog.features.length > 0 && (
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    {prog.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex items-center gap-2 text-xs text-slate-700">
                        <Check className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                        {f}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Transformations */}
        {transformations.length > 0 && (
          <section className="space-y-3">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Client results
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {transformations.map((tr) => (
                <div
                  key={tr.clientName}
                  className={`${cardRadius} overflow-hidden border border-slate-200/80 bg-white shadow-sm`}
                >
                  {(tr.afterPhotoUrl || tr.beforePhotoUrl) && (
                    <img
                      src={tr.afterPhotoUrl || tr.beforePhotoUrl}
                      alt={tr.clientName}
                      className="aspect-square w-full object-cover"
                    />
                  )}
                  <div className="p-3.5">
                    <div className="text-xs font-semibold text-slate-900">{tr.clientName}</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {tr.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Compact Lead Capture */}
        <SiteLeadForm
          slug={slug}
          brandName={content.brandName}
          theme={{ ...theme, surfaceMode: 'light' }}
          apiUrl={apiUrl}
          isPreview={isPreview}
          contactPhone={phone}
          showWhatsApp={false}
          compact
          heading="Quick application"
          subheading="Takes 20 seconds."
        />

        <footer className="pt-2 text-center text-[11px] text-slate-400">
          {content.brandName} {content.footerNote ? `· ${content.footerNote}` : ''}
        </footer>
      </div>
    </div>
  );
}
