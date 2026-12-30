import React from 'react';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { TrainerSiteRenderer } from '@fitpro/site-templates';
import type { PublicTrainerSitePayload } from '@fitpro/shared-types';

export const revalidate = 60;
export const dynamicParams = true;

function buildTrainerWebUrl(slug: string): string {
  const base = process.env.NEXT_PUBLIC_TRAINER_WEB_URL || 'http://localhost:3001';
  try {
    const parsed = new URL(base);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      const port = parsed.port ? `:${parsed.port}` : '';
      return `${parsed.protocol}//${slug}.localhost${port}`;
    }
    const cleanHost = parsed.hostname.replace(/^www\./, '');
    return `${parsed.protocol}//${slug}.${cleanHost}`;
  } catch {
    return `https://${slug}.fitpro.com`;
  }
}

async function getPublicTrainer(slug: string): Promise<PublicTrainerSitePayload | null> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
    const res = await fetch(`${apiUrl}/trainers/public/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60, tags: [`trainer-${slug}`] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function TrainerPublicWebsite({ params }: Props) {
  const { slug } = await params;

  if (process.env.TRAINER_WEB_REDIRECT === 'true') {
    redirect(buildTrainerWebUrl(slug));
  }

  const site = await getPublicTrainer(slug);
  if (!site) {
    notFound();
  }

  if (site.redirectToSlug && site.redirectToSlug !== slug) {
    permanentRedirect(`/site/${site.redirectToSlug}`);
  }

  return (
    <TrainerSiteRenderer
      templateKey={site.templateKey}
      slug={site.slug}
      content={site.content}
      theme={site.theme}
      apiUrl={process.env.NEXT_PUBLIC_API_URL}
      coachName={site.coach?.name}
      coachAvatarUrl={site.coach?.avatarUrl}
      coachPhone={site.coach?.phone}
    />
  );
}
