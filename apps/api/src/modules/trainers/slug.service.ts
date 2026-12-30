import { RESERVED_SUBDOMAINS } from '@fitpro/constants';
import type { SlugAvailabilityResult } from '@fitpro/shared-types';
import { TrainerProfileModel } from './trainer.model.js';

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function validateSlugFormat(normalized: string): string | null {
  if (!normalized || normalized.length < 3) {
    return 'Subdomain must be at least 3 characters.';
  }
  if (normalized.length > 32) {
    return 'Subdomain must be 32 characters or fewer.';
  }
  if (!SLUG_REGEX.test(normalized) || normalized.includes('--')) {
    return 'Use lowercase letters, numbers, and single hyphens only.';
  }
  if ((RESERVED_SUBDOMAINS as readonly string[]).includes(normalized)) {
    return `"${normalized}" is reserved by FitPro.`;
  }
  return null;
}

function buildCandidateSuggestions(base: string): string[] {
  const clean = normalizeSlug(base).slice(0, 24) || 'coach';
  const raw = [
    `${clean}-fit`,
    `coach-${clean}`,
    `${clean}-coaching`,
    `${clean}-studio`,
    `${clean}-pro`,
    `${clean}1`,
    `${clean}-in`,
  ];
  return Array.from(
    new Set(
      raw
        .map((c) => normalizeSlug(c))
        .filter((c) => validateSlugFormat(c) === null)
    )
  );
}

export async function checkSlugAvailability(
  rawSlug: string,
  excludeUserId?: string
): Promise<SlugAvailabilityResult> {
  const normalized = normalizeSlug(rawSlug);
  const formatError = validateSlugFormat(normalized);

  const now = new Date();

  const findTaken = async (candidates: string[]): Promise<Set<string>> => {
    const query: Record<string, unknown> = {
      $or: [
        { slug: { $in: candidates } },
        {
          slugHistory: {
            $elemMatch: {
              slug: { $in: candidates },
              expiresAt: { $gt: now },
            },
          },
        },
      ],
    };
    if (excludeUserId) {
      query.userId = { $ne: excludeUserId };
    }
    const docs = await TrainerProfileModel.find(query)
      .select('slug slugHistory')
      .lean();

    const taken = new Set<string>();
    for (const doc of docs) {
      if (doc.slug && candidates.includes(doc.slug)) {
        taken.add(doc.slug);
      }
      if (Array.isArray(doc.slugHistory)) {
        for (const hist of doc.slugHistory) {
          if (
            hist?.slug &&
            candidates.includes(hist.slug) &&
            new Date(hist.expiresAt) > now
          ) {
            taken.add(hist.slug);
          }
        }
      }
    }
    return taken;
  };

  if (formatError) {
    const suggestions = buildCandidateSuggestions(normalized || 'coach');
    const taken = await findTaken(suggestions);
    return {
      slug: rawSlug,
      normalized,
      available: false,
      reason: formatError,
      suggestions: suggestions.filter((s) => !taken.has(s)).slice(0, 4),
    };
  }

  const suggestions = buildCandidateSuggestions(normalized);
  const taken = await findTaken([normalized, ...suggestions]);

  if (taken.has(normalized)) {
    return {
      slug: rawSlug,
      normalized,
      available: false,
      reason: `"${normalized}" is already claimed.`,
      suggestions: suggestions.filter((s) => s !== normalized && !taken.has(s)).slice(0, 4),
    };
  }

  return {
    slug: rawSlug,
    normalized,
    available: true,
    suggestions: [],
  };
}
