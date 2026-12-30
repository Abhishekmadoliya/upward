'use client';

import React from 'react';
import { BUILTIN_SITE_TEMPLATES, buildDefaultSiteContent, getDefaultThemeForTemplate } from './defaults';
import type { SiteTemplateDefinition, TrainerSiteRenderProps } from './types';
import { ClinicalForestTemplate } from './templates/ClinicalForestTemplate';
import { EditorialCoachTemplate } from './templates/EditorialCoachTemplate';
import { AthleticObsidianTemplate } from './templates/AthleticObsidianTemplate';
import { MinimalCreatorTemplate } from './templates/MinimalCreatorTemplate';

export * from './types';
export * from './defaults';
export { SiteLogo } from './components/SiteLogo';
export { SiteLeadForm } from './components/SiteLeadForm';

export const SITE_TEMPLATE_REGISTRY: Record<string, SiteTemplateDefinition> = {
  'clinical-forest': {
    meta: BUILTIN_SITE_TEMPLATES[0],
    component: ClinicalForestTemplate,
  },
  'editorial-coach': {
    meta: BUILTIN_SITE_TEMPLATES[1],
    component: EditorialCoachTemplate,
  },
  'athletic-obsidian': {
    meta: BUILTIN_SITE_TEMPLATES[2],
    component: AthleticObsidianTemplate,
  },
  'minimal-creator': {
    meta: BUILTIN_SITE_TEMPLATES[3],
    component: MinimalCreatorTemplate,
  },
};

export interface TrainerSiteRendererProps extends TrainerSiteRenderProps {
  templateKey?: string;
}

export function TrainerSiteRenderer({
  templateKey = 'clinical-forest',
  theme,
  content,
  ...rest
}: TrainerSiteRendererProps) {
  const entry =
    SITE_TEMPLATE_REGISTRY[templateKey] || SITE_TEMPLATE_REGISTRY['clinical-forest'];
  const Component = entry.component;
  const resolvedTheme = theme || getDefaultThemeForTemplate(entry.meta.key);
  const resolvedContent = content || buildDefaultSiteContent();

  return React.createElement(Component, {
    ...rest,
    theme: resolvedTheme,
    content: resolvedContent,
  });
}
