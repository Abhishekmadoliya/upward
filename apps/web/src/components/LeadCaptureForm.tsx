'use client';

import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';

interface LeadCaptureFormProps {
  slug: string;
  coachPhone?: string;
}

export function LeadCaptureForm({ slug, coachPhone }: LeadCaptureFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('fat_loss');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
      const res = await fetch(`${apiUrl}/trainers/public/${slug}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, goal, note }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Could not submit inquiry');
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try WhatsApp instead.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = coachPhone
    ? `https://wa.me/${coachPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        `Hi! I saw your Upward profile (${slug}.fitpro.com) and would like to know about coaching.`
      )}`
    : '#';

  const inputClassName =
    'w-full rounded-md border border-[#DCE3E0] bg-white px-3 py-2 text-sm text-[#10251F] placeholder:text-[#667872] transition focus:border-[#0D8075] focus:outline-none focus:ring-2 focus:ring-[#0D8075]/20';

  return (
    <div className="sticky top-8 space-y-5 rounded-lg border border-[#DCE3E0] bg-white p-6 shadow-sm">
      <div className="border-b border-[#EBF0EE] pb-4">
        <p className="text-xs font-medium text-[#0D8075]">Coaching inquiry</p>
        <h3 className="mt-1 text-lg font-semibold tracking-tight text-[#10251F]">
          Start Your Transformation
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#52635D]">
          Share your goal and contact number to check coaching availability.
        </p>
      </div>

      {submitted ? (
        <div className="flex items-start gap-3 rounded-md border border-[#0D8075]/25 bg-[#EFF7F5] p-4 text-sm text-[#10251F]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0D8075]" />
          <div className="space-y-1">
            <div className="font-semibold">Inquiry sent</div>
            <p className="text-xs leading-relaxed text-[#52635D]">
              Your coach will reach out to you on WhatsApp shortly.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="lead-name"
              className="mb-1 block text-xs font-medium text-[#10251F]"
            >
              Full name
            </label>
            <input
              id="lead-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label
              htmlFor="lead-phone"
              className="mb-1 block text-xs font-medium text-[#10251F]"
            >
              WhatsApp number
            </label>
            <input
              id="lead-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label
              htmlFor="lead-goal"
              className="mb-1 block text-xs font-medium text-[#10251F]"
            >
              Primary goal
            </label>
            <select
              id="lead-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className={inputClassName}
            >
              <option value="fat_loss">Fat Loss &amp; Toning</option>
              <option value="muscle_gain">Muscle Building</option>
              <option value="stamina">Strength &amp; Mobility</option>
              <option value="lifestyle">General Health &amp; PCOD/Thyroid</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="lead-note"
              className="mb-1 block text-xs font-medium text-[#10251F]"
            >
              Message or questions
            </label>
            <textarea
              id="lead-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share any past injuries, preferences, or goals..."
              className={inputClassName}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#0D8075] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0A6A61] focus:outline-none focus:ring-2 focus:ring-[#0D8075]/30 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Apply for coaching'}
          </button>
        </form>
      )}

      {coachPhone && (
        <div className="border-t border-[#EBF0EE] pt-4 text-center">
          <span className="text-xs text-[#667872]">Prefer instant chat?</span>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#DCE3E0] bg-[#F6F8F7] px-3 py-2 text-xs font-semibold text-[#10251F] transition hover:border-[#0D8075]/40 hover:bg-[#EFF7F5] hover:text-[#0D8075]"
          >
            <MessageCircle className="h-4 w-4 text-[#0D8075]" />
            Chat directly on WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
