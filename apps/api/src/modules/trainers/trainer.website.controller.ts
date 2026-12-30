import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { env } from '../../config/env.js';
import { UserService } from '../users/user.service.js';
import { TrainerProfileModel, type ITrainerProfile } from './trainer.model.js';
import { SiteTemplateModel } from './site-template.model.js';
import { LeadModel } from './lead.model.js';
import { checkSlugAvailability, normalizeSlug, validateSlugFormat } from './slug.service.js';
import {
  createTrainerSiteImageSignature,
  isCloudinaryConfigured,
} from '../workouts/cloudinary.service.js';
import type {
  PublicTrainerSitePayload,
  TrainerSiteContent,
  TrainerSiteTheme,
  TrainerWebsiteSnapshot,
} from '@fitpro/shared-types';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function buildLiveUrl(slug: string): string {
  const base = env.trainerWebUrl.replace(/\/$/, '');
  try {
    const parsed = new URL(base);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      const port = parsed.port ? `:${parsed.port}` : '';
      return `${parsed.protocol}//${slug}.localhost${port}`;
    }
    const cleanHost = parsed.hostname.replace(/^www\./, '');
    return `${parsed.protocol}//${slug}.${cleanHost}`;
  } catch {
    return `https://${slug}.${env.rootDomain}`;
  }
}

function getDefaultTheme(templateKey: string): TrainerSiteTheme {
  switch (templateKey) {
    case 'editorial-coach':
      return {
        accentColor: '#1F4E46',
        secondaryColor: '#292524',
        surfaceMode: 'light',
        buttonStyle: 'sharp',
      };
    case 'athletic-obsidian':
      return {
        accentColor: '#10B981',
        secondaryColor: '#0B1210',
        surfaceMode: 'dark',
        buttonStyle: 'sharp',
      };
    case 'minimal-creator':
      return {
        accentColor: '#2563EB',
        secondaryColor: '#0F172A',
        surfaceMode: 'light',
        buttonStyle: 'pill',
      };
    default:
      return {
        accentColor: '#0D8075',
        secondaryColor: '#10251F',
        surfaceMode: 'light',
        buttonStyle: 'rounded',
      };
  }
}

export function buildBootstrapSnapshot(
  profile: ITrainerProfile | null,
  user: { name: string; phone?: string }
): TrainerWebsiteSnapshot {
  const templateKey = profile?.templateKey || 'clinical-forest';
  const brandName = profile?.brandName || user.name || 'Your Coaching Brand';
  const years = profile?.experienceYears ?? 5;
  const content: TrainerSiteContent = {
    brandName,
    tagline: 'Online Fitness & Nutrition Coaching',
    logoUrl: profile?.logoUrl || '',
    heroHeadline: 'Build lasting strength without crash diets.',
    heroSubheadline:
      profile?.bio ||
      'Personalized training routines, macro-balanced Indian meals, and weekly accountability tailored to your schedule.',
    heroCtaLabel: 'Apply for coaching',
    heroImageUrl: profile?.coverImageUrl || '',
    aboutHeading: 'Coaching built around real life',
    aboutBody:
      'No generic PDF plans or extreme restrictions. Every client gets a structured training split, practical nutrition targets built from everyday foods, weekly check-ins, and direct feedback.',
    experienceYears: years,
    specialization:
      profile?.specialization?.length
        ? profile.specialization
        : ['Fat Loss', 'Muscle Gain', 'Custom Indian Diets'],
    certifications:
      profile?.certifications?.length
        ? profile.certifications
        : ['Certified Personal Trainer', 'Sports Nutrition Specialist'],
    stats: [
      { value: `${years}+`, label: 'Years coaching' },
      { value: '120+', label: 'Clients coached' },
      { value: '4.9/5', label: 'Client rating' },
    ],
    programs: [
      {
        id: 'prog-1',
        title: '1-on-1 Transformation',
        duration: '12 Weeks',
        priceLabel: 'Most popular',
        description: 'Complete custom workout split, flexible diet planning, and weekly check-ins.',
        features: [
          'Personalized weekly workout plan',
          'Macro-balanced Indian meal guide',
          'Weekly progress review & adjustments',
          'Direct WhatsApp accountability',
        ],
        featured: true,
      },
      {
        id: 'prog-2',
        title: 'Nutrition & Lifestyle Reset',
        duration: '8 Weeks',
        priceLabel: 'Flexible start',
        description: 'Built for busy professionals focusing on sustainable fat loss and energy.',
        features: [
          'Home-cooked meal framework',
          'Dining-out & travel guidelines',
          'Habit & step-count targets',
        ],
        featured: false,
      },
    ],
    transformations:
      profile?.transformations?.length
        ? profile.transformations
        : [
            {
              clientName: 'Pooja M.',
              description: 'Lost 9 kg in 12 weeks while keeping family meals.',
            },
            {
              clientName: 'Amit K.',
              description: 'Gained 4 kg lean muscle and improved mobility.',
            },
          ],
    testimonials: [
      {
        id: 'test-1',
        name: 'Riya S.',
        result: '-7.5 kg in 10 weeks',
        quote:
          'First program I actually stayed consistent with. The workouts fit my office hours and the food plan was completely realistic.',
      },
    ],
    faqs: [
      {
        id: 'faq-1',
        question: 'Do I need a gym membership?',
        answer: 'No. Plans are tailored to your setup — gym, home dumbbells, or bodyweight.',
      },
      {
        id: 'faq-2',
        question: 'Can I eat regular Indian vegetarian meals?',
        answer: 'Yes. Meal plans are built around your food preferences, allergies, and dishes cooked at home.',
      },
    ],
    socials: { instagram: '', youtube: '', linkedin: '', website: '' },
    contactPhone: user.phone || '',
    contactEmail: '',
    showWhatsApp: true,
    footerNote: 'Powered by FitPro',
    seo: {
      title: `${brandName} — Online Fitness Coaching`,
      description:
        profile?.bio || `Personalized workout and nutrition coaching with ${brandName}.`,
      ogImageUrl: profile?.coverImageUrl || '',
    },
  };

  return {
    templateKey,
    theme: getDefaultTheme(templateKey),
    content,
    updatedAt: new Date().toISOString(),
  };
}

function serializePublicSite(profile: any): PublicTrainerSitePayload {
  const userObj = profile.userId && typeof profile.userId === 'object' ? profile.userId : {};
  const snapshot: TrainerWebsiteSnapshot =
    profile.publishedSite || buildBootstrapSnapshot(profile, { name: userObj.name || 'Coach', phone: userObj.phone });
  const showWhatsApp = snapshot.content?.showWhatsApp ?? true;

  return {
    slug: profile.slug,
    brandName: snapshot.content?.brandName || profile.brandName || userObj.name || 'Coach',
    templateKey: snapshot.templateKey || profile.templateKey || 'clinical-forest',
    theme: snapshot.theme || getDefaultTheme(profile.templateKey || 'clinical-forest'),
    content: snapshot.content,
    publishedAt: profile.publishedAt ? new Date(profile.publishedAt).toISOString() : undefined,
    coach: {
      name: userObj.name || snapshot.content?.brandName || 'Coach',
      avatarUrl: userObj.avatarUrl || undefined,
      phone: showWhatsApp ? snapshot.content?.contactPhone || userObj.phone || undefined : undefined,
    },
  };
}

async function triggerRevalidation(slug: string): Promise<void> {
  const targets = [env.trainerWebUrl, env.clientUrl].filter(Boolean);
  await Promise.allSettled(
    targets.map((base) =>
      fetch(`${base.replace(/\/$/, '')}/api/revalidate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(env.revalidationSecret ? { 'x-revalidation-secret': env.revalidationSecret } : {}),
        },
        body: JSON.stringify({ slug }),
      })
    )
  );
}

// Public: List active website templates
export async function listSiteTemplates(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const templates = await SiteTemplateModel.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    res.json({ success: true, data: templates });
  } catch (err) {
    next(err);
  }
}

// Auth: Live subdomain availability check & suggestions
export async function getSlugAvailability(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawSlug = typeof req.query.slug === 'string' ? req.query.slug : '';
    const user = await UserService.findByClerkId(req.clerkUserId!);
    const result = await checkSlugAvailability(rawSlug, user ? String(user._id) : undefined);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

// Auth: Cloudinary direct upload signature for logo / cover / transformation / og
export async function getTrainerImageSignature(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message: 'Cloudinary uploads are not configured on the API. You can paste an image URL instead.',
      });
      return;
    }

    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const purpose = req.body.purpose as 'logo' | 'cover' | 'transformation' | 'og';
    const payload = createTrainerSiteImageSignature(String(user._id), purpose);
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

// Auth: Return trainer's current draft preview payload
export async function getWebsitePreview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const profile = await TrainerProfileModel.findOne({ userId: user._id });
    const draftSite =
      profile?.draftSite ||
      profile?.publishedSite ||
      buildBootstrapSnapshot(profile, { name: user.name, phone: user.phone });

    const slug = profile?.slug || normalizeSlug(user.name || 'my-coaching') || 'my-coaching';

    res.json({
      success: true,
      data: {
        slug,
        isPublished: Boolean(profile?.isPublished),
        publishedAt: profile?.publishedAt ? new Date(profile.publishedAt).toISOString() : undefined,
        liveUrl: buildLiveUrl(slug),
        draftSite,
        publishedSite: profile?.publishedSite || null,
        coach: {
          name: user.name,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

// Auth: Save trainer website draft
export async function saveWebsiteDraft(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const { slug: requestedSlug, templateKey, theme, content } = req.body;
    let profile = await TrainerProfileModel.findOne({ userId: user._id });

    let nextSlug = profile?.slug || normalizeSlug(content.brandName || user.name || 'coach');
    if (requestedSlug) {
      const normalized = normalizeSlug(requestedSlug);
      const formatError = validateSlugFormat(normalized);
      if (formatError) {
        res.status(400).json({ success: false, message: formatError });
        return;
      }
      if (!profile || normalized !== profile.slug) {
        const availability = await checkSlugAvailability(normalized, String(user._id));
        if (!availability.available) {
          res.status(409).json({
            success: false,
            message: availability.reason || 'Subdomain is already taken.',
            suggestions: availability.suggestions,
          });
          return;
        }
        nextSlug = normalized;
      }
    }

    const snapshot: TrainerWebsiteSnapshot = {
      templateKey,
      theme,
      content,
      updatedAt: new Date().toISOString(),
    };

    if (!profile) {
      // Ensure unique slug if creating profile for the first time
      const availability = await checkSlugAvailability(nextSlug, String(user._id));
      if (!availability.available) {
        nextSlug = availability.suggestions[0] || `${nextSlug}-${Date.now().toString(36).slice(-4)}`;
      }
      profile = await TrainerProfileModel.create({
        userId: user._id,
        slug: nextSlug,
        brandName: content.brandName,
        logoUrl: content.logoUrl || undefined,
        templateKey,
        bio: content.heroSubheadline || undefined,
        coverImageUrl: content.heroImageUrl || undefined,
        specialization: content.specialization || [],
        experienceYears: content.experienceYears ?? 0,
        certifications: content.certifications || [],
        transformations: content.transformations || [],
        isPublished: false,
        draftSite: snapshot,
      });
    } else {
      const oldSlug = profile.slug;
      const renamed = nextSlug !== oldSlug;

      if (renamed && profile.isPublished && oldSlug) {
        profile.slugHistory = [
          ...(profile.slugHistory || []).filter(
            (h) => h.slug !== oldSlug && new Date(h.expiresAt) > new Date()
          ),
          {
            slug: oldSlug,
            releasedAt: new Date(),
            expiresAt: new Date(Date.now() + THIRTY_DAYS_MS),
          },
        ];
      }

      profile.slug = nextSlug;
      profile.brandName = content.brandName;
      profile.logoUrl = content.logoUrl || undefined;
      profile.templateKey = templateKey;
      profile.bio = content.heroSubheadline || profile.bio;
      profile.coverImageUrl = content.heroImageUrl || profile.coverImageUrl;
      if (Array.isArray(content.specialization)) {
        profile.specialization = content.specialization;
      }
      if (typeof content.experienceYears === 'number') {
        profile.experienceYears = content.experienceYears;
      }
      if (Array.isArray(content.certifications)) {
        profile.certifications = content.certifications;
      }
      if (Array.isArray(content.transformations)) {
        profile.transformations = content.transformations;
      }
      profile.draftSite = snapshot;
      profile.markModified('draftSite');
      await profile.save();
    }

    res.json({
      success: true,
      data: {
        slug: profile.slug,
        isPublished: Boolean(profile.isPublished),
        liveUrl: buildLiveUrl(profile.slug),
        draftSite: snapshot,
      },
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'That subdomain is already claimed. Please pick another handle.',
      });
      return;
    }
    next(err);
  }
}

// Auth: Publish draft snapshot to live subdomain
export async function publishWebsite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const profile = await TrainerProfileModel.findOne({ userId: user._id });
    if (!profile) {
      res.status(400).json({
        success: false,
        message: 'Save your website draft first before publishing.',
      });
      return;
    }

    const oldSlug = profile.slug;
    const requestedSlug = typeof req.body?.slug === 'string' ? req.body.slug : undefined;

    if (requestedSlug) {
      const normalized = normalizeSlug(requestedSlug);
      const formatError = validateSlugFormat(normalized);
      if (formatError) {
        res.status(400).json({ success: false, message: formatError });
        return;
      }
      if (normalized !== oldSlug) {
        const availability = await checkSlugAvailability(normalized, String(user._id));
        if (!availability.available) {
          res.status(409).json({
            success: false,
            message: availability.reason || 'Subdomain is already taken.',
            suggestions: availability.suggestions,
          });
          return;
        }
        if (profile.isPublished && oldSlug) {
          profile.slugHistory = [
            ...(profile.slugHistory || []).filter(
              (h) => h.slug !== oldSlug && new Date(h.expiresAt) > new Date()
            ),
            {
              slug: oldSlug,
              releasedAt: new Date(),
              expiresAt: new Date(Date.now() + THIRTY_DAYS_MS),
            },
          ];
        }
        profile.slug = normalized;
      }
    } else {
      const formatError = validateSlugFormat(profile.slug);
      if (formatError) {
        res.status(400).json({ success: false, message: formatError });
        return;
      }
    }

    const snapshot: TrainerWebsiteSnapshot =
      profile.draftSite ||
      buildBootstrapSnapshot(profile, { name: user.name, phone: user.phone });

    if (!snapshot.content?.brandName?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Please enter a brand name before publishing.',
      });
      return;
    }

    const publishedSnapshot: TrainerWebsiteSnapshot = {
      ...snapshot,
      updatedAt: new Date().toISOString(),
    };

    profile.publishedSite = publishedSnapshot;
    profile.isPublished = true;
    profile.publishedAt = new Date();
    profile.markModified('publishedSite');
    await profile.save();

    void triggerRevalidation(profile.slug);
    if (oldSlug && oldSlug !== profile.slug) {
      void triggerRevalidation(oldSlug);
    }

    res.json({
      success: true,
      message: 'Website published successfully.',
      data: {
        slug: profile.slug,
        isPublished: true,
        publishedAt: profile.publishedAt.toISOString(),
        liveUrl: buildLiveUrl(profile.slug),
        publishedSite: publishedSnapshot,
      },
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'Subdomain is already taken. Please try another handle.',
      });
      return;
    }
    next(err);
  }
}

// Auth: Unpublish live site
export async function unpublishWebsite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const profile = await TrainerProfileModel.findOneAndUpdate(
      { userId: user._id },
      { $set: { isPublished: false } },
      { new: true }
    );

    if (!profile) {
      res.status(404).json({ success: false, message: 'Trainer profile not found' });
      return;
    }

    void triggerRevalidation(profile.slug);

    res.json({
      success: true,
      message: 'Website unpublished.',
      data: { slug: profile.slug, isPublished: false },
    });
  } catch (err) {
    next(err);
  }
}

// Public: Multi-tenant lookup by host or subdomain slug (supports 30-day slugHistory redirects)
export async function getPublicSiteByHost(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawHost = typeof req.query.host === 'string' ? req.query.host.trim().toLowerCase() : '';
    if (!rawHost) {
      res.status(400).json({ success: false, message: 'host query parameter is required' });
      return;
    }

    const hostNoPort = rawHost.split(':')[0];
    const isCustomHost =
      hostNoPort.includes('.') &&
      !hostNoPort.endsWith('.localhost') &&
      !hostNoPort.endsWith(`.${env.rootDomain}`);

    let slugCandidate = hostNoPort;
    if (hostNoPort.endsWith('.localhost')) {
      slugCandidate = hostNoPort.replace(/\.localhost$/, '');
    } else if (hostNoPort.endsWith(`.${env.rootDomain}`)) {
      slugCandidate = hostNoPort.slice(0, -(env.rootDomain.length + 1));
    }

    let profile = isCustomHost
      ? await TrainerProfileModel.findOne({
          customDomain: hostNoPort,
          isPublished: true,
        }).populate('userId', 'name phone avatarUrl')
      : null;

    if (!profile) {
      profile = await TrainerProfileModel.findOne({
        slug: slugCandidate,
        isPublished: true,
      }).populate('userId', 'name phone avatarUrl');
    }

    if (profile) {
      res.json({ success: true, data: serializePublicSite(profile) });
      return;
    }

    // Check active 30-day slugHistory redirects
    const now = new Date();
    const moved = await TrainerProfileModel.findOne({
      isPublished: true,
      slugHistory: {
        $elemMatch: {
          slug: slugCandidate,
          expiresAt: { $gt: now },
        },
      },
    })
      .select('slug')
      .lean();

    if (moved) {
      res.json({
        success: true,
        data: {
          redirectToSlug: moved.slug,
          slug: moved.slug,
        },
      });
      return;
    }

    res.status(404).json({ success: false, message: 'Trainer website not found' });
  } catch (err) {
    next(err);
  }
}

// Auth: Update lead status
export async function updateLeadStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id || '');
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid lead ID' });
      return;
    }

    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const lead = await LeadModel.findOneAndUpdate(
      { _id: id, trainerId: user._id },
      { $set: { status: req.body.status } },
      { new: true }
    );

    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    res.json({ success: true, data: lead });
  } catch (err) {
    next(err);
  }
}

export { serializePublicSite };
