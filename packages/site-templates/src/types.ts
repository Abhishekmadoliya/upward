import type React from 'react';
import type {
  SiteTemplateMeta,
  TrainerSiteContent,
  TrainerSiteTheme,
} from '@fitpro/shared-types';

export interface TrainerSiteRenderProps {
  slug: string;
  content: TrainerSiteContent;
  theme: TrainerSiteTheme;
  apiUrl?: string;
  isPreview?: boolean;
  coachName?: string;
  coachAvatarUrl?: string;
  coachPhone?: string;
  rootDomain?: string;
}

export interface SiteTemplateDefinition {
  meta: SiteTemplateMeta;
  component: React.ComponentType<TrainerSiteRenderProps>;
}

export function getButtonRadiusClass(style: TrainerSiteTheme['buttonStyle']): string {
  if (style === 'sharp') return 'rounded-none';
  if (style === 'pill') return 'rounded-full';
  return 'rounded-lg';
}

export function getCardRadiusClass(style: TrainerSiteTheme['buttonStyle']): string {
  if (style === 'sharp') return 'rounded-none';
  if (style === 'pill') return 'rounded-2xl';
  return 'rounded-xl';
}

export function buildWhatsAppHref(
  phone: string | undefined,
  brandName: string,
  slug: string
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 8) return null;
  const text = encodeURIComponent(
    `Hi ${brandName}! I visited your coaching website (${slug}) and would like to know more about joining.`
  );
  return `https://wa.me/${digits}?text=${text}`;
}
