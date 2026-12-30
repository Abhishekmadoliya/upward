import React from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { TrainerSiteRenderer } from '@fitpro/site-templates';
import type { PublicTrainerSitePayload } from '@fitpro/shared-types';

export const revalidate = 60;
export const dynamicParams = true;

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3001')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');

function buildSubdomainUrl(slug: string): string {
  const isLocal = ROOT_DOMAIN.startsWith('localhost') || ROOT_DOMAIN.startsWith('127.0.0.1');
  return `${isLocal ? 'http' : 'https'}://${slug}.${ROOT_DOMAIN}`;
}

async function fetchSiteByHost(siteKey: string): Promise<PublicTrainerSitePayload | null> {
  const decoded = decodeURIComponent(siteKey).toLowerCase();
  try {
    const res = await fetch(
      `${API_URL}/trainers/public/by-host?host=${encodeURIComponent(decoded)}`,
      {
        next: { revalidate: 60, tags: [`site-${decoded}`] },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

interface PageProps {
  params: Promise<{ siteKey: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { siteKey } = await params;
  const site = await fetchSiteByHost(siteKey);
  if (!site || site.redirectToSlug) {
    return {
      title: 'Coach Site Not Found — FitPro',
      description: 'This coaching site is not published yet.',
    };
  }

  const title = site.content?.seo?.title || `${site.brandName} — Online Fitness Coaching`;
  const description =
    site.content?.seo?.description ||
    site.content?.heroSubheadline ||
    `Personalized workout and nutrition coaching with ${site.brandName}.`;
  const ogImage = site.content?.seo?.ogImageUrl || site.content?.heroImageUrl || undefined;
  const canonicalUrl = buildSubdomainUrl(site.slug);

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'website',
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function MultiTenantTrainerSitePage({ params }: PageProps) {
  const { siteKey } = await params;
  const site = await fetchSiteByHost(siteKey);

  if (!site) {
    notFound();
  }

  if (site.redirectToSlug && site.redirectToSlug !== decodeURIComponent(siteKey).toLowerCase()) {
    permanentRedirect(buildSubdomainUrl(site.redirectToSlug));
  }

  return (
    <TrainerSiteRenderer
      templateKey={site.templateKey}
      slug={site.slug}
      content={site.content}
      theme={site.theme}
      apiUrl={API_URL}
      coachName={site.coach?.name}
      coachAvatarUrl={site.coach?.avatarUrl}
      coachPhone={site.coach?.phone}
      rootDomain={ROOT_DOMAIN}
    />
  );
}
