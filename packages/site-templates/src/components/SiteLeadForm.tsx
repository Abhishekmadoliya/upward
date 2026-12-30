'use client';

import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import type { TrainerSiteTheme } from '@fitpro/shared-types';
import { buildWhatsAppHref, getButtonRadiusClass, getCardRadiusClass } from '../types';

interface SiteLeadFormProps {
  slug: string;
  brandName: string;
  theme: TrainerSiteTheme;
  apiUrl?: string;
  isPreview?: boolean;
  contactPhone?: string;
  showWhatsApp?: boolean;
  heading?: string;
  subheading?: string;
  compact?: boolean;
}

export function SiteLeadForm({
  slug,
  brandName,
  theme,
  apiUrl,
  isPreview = false,
  contactPhone,
  showWhatsApp = true,
  heading = 'Apply for coaching',
  subheading = 'Share your goal to check upcoming coaching spots.',
  compact = false,
}: SiteLeadFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('fat_loss');
  const [note, setNote] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDark = theme.surfaceMode === 'dark';
  const btnRadius = getButtonRadiusClass(theme.buttonStyle);
  const cardRadius = getCardRadiusClass(theme.buttonStyle);
  const whatsappHref = showWhatsApp ? buildWhatsAppHref(contactPhone, brandName, slug) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      setSubmitted(true);
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const envApiUrl = (
        globalThis as { process?: { env?: Record<string, string | undefined> } }
      ).process?.env?.NEXT_PUBLIC_API_URL;
      const base = (apiUrl || envApiUrl || 'http://localhost:4000/api/v1').replace(/\/$/, '');

      const res = await fetch(`${base}/trainers/public/${encodeURIComponent(slug)}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, goal, note, website: honeypot }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Could not submit inquiry.');
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try WhatsApp instead.');
    } finally {
      setSubmitting(false);
    }
  };

  const containerClass = isDark
    ? `${cardRadius} border border-white/10 bg-[#121C19] p-6 text-white`
    : `${cardRadius} border border-slate-200/90 bg-white p-6 text-slate-900 shadow-sm`;

  const inputClass = isDark
    ? `w-full ${btnRadius} border border-white/15 bg-[#0A1210] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2`
    : `w-full ${btnRadius} border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2`;

  const labelClass = isDark
    ? 'mb-1 block text-xs font-medium text-slate-300'
    : 'mb-1 block text-xs font-medium text-slate-700';

  return (
    <div id="apply" className={containerClass}>
      <div className={isDark ? 'border-b border-white/10 pb-4' : 'border-b border-slate-100 pb-4'}>
        <h3 className="text-lg font-semibold tracking-tight">{heading}</h3>
        <p className={isDark ? 'mt-1 text-xs text-slate-400' : 'mt-1 text-xs text-slate-500'}>
          {subheading}
        </p>
      </div>

      {submitted ? (
        <div
          className={`mt-5 flex items-start gap-3 ${btnRadius} border p-4 text-sm ${
            isDark
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: theme.accentColor }} />
          <div>
            <div className="font-semibold">
              {isPreview ? 'Preview inquiry simulated' : 'Inquiry sent'}
            </div>
            <p className="mt-0.5 text-xs opacity-80">
              {isPreview
                ? 'Live visitors will submit real leads straight into your FitPro Leads dashboard.'
                : `${brandName} will reach out to you on WhatsApp shortly.`}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {error && (
            <div className={`${btnRadius} border border-red-300/60 bg-red-50 px-3 py-2 text-xs text-red-700`}>
              {error}
            </div>
          )}

          {/* Honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div>
            <label htmlFor={`lead-name-${slug}`} className={labelClass}>
              Full name
            </label>
            <input
              id={`lead-name-${slug}`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label htmlFor={`lead-phone-${slug}`} className={labelClass}>
              WhatsApp number
            </label>
            <input
              id={`lead-phone-${slug}`}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label htmlFor={`lead-goal-${slug}`} className={labelClass}>
              Primary goal
            </label>
            <select
              id={`lead-goal-${slug}`}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className={inputClass}
            >
              <option value="fat_loss">Fat Loss &amp; Toning</option>
              <option value="muscle_gain">Muscle Building</option>
              <option value="stamina">Strength &amp; Mobility</option>
              <option value="lifestyle">General Health &amp; PCOD/Thyroid</option>
            </select>
          </div>

          {!compact && (
            <div>
              <label htmlFor={`lead-note-${slug}`} className={labelClass}>
                Questions or notes (optional)
              </label>
              <textarea
                id={`lead-note-${slug}`}
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Schedule, past injuries, or goals..."
                className={inputClass}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: theme.accentColor }}
            className={`inline-flex w-full items-center justify-center gap-2 ${btnRadius} px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50`}
          >
            <Send className="h-4 w-4" />
            {submitting
              ? 'Submitting...'
              : isPreview
                ? 'Test application form'
                : 'Apply for coaching'}
          </button>
        </form>
      )}

      {whatsappHref && (
        <div
          className={`mt-4 border-t pt-4 ${
            isDark ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex w-full items-center justify-center gap-2 ${btnRadius} border px-3 py-2 text-xs font-semibold transition ${
              isDark
                ? 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/10'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <MessageCircle className="h-4 w-4" style={{ color: theme.accentColor }} />
            Chat directly on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
