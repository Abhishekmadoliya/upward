import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { TrainerProfileModel } from './trainer.model.js';
import { LeadModel } from './lead.model.js';
import { UserService } from '../users/user.service.js';
import { checkSlugAvailability, normalizeSlug, validateSlugFormat } from './slug.service.js';
import { serializePublicSite } from './trainer.website.controller.js';

export async function getTrainerProfile(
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
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
}

export async function updateTrainerProfile(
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

    const updates = { ...req.body };
    if (typeof updates.slug === 'string') {
      const normalized = normalizeSlug(updates.slug);
      const formatError = validateSlugFormat(normalized);
      if (formatError) {
        res.status(400).json({ success: false, message: formatError });
        return;
      }
      const availability = await checkSlugAvailability(normalized, String(user._id));
      if (!availability.available) {
        res.status(409).json({
          success: false,
          message: availability.reason || 'Subdomain is already taken.',
          suggestions: availability.suggestions,
        });
        return;
      }
      updates.slug = normalized;
    }

    const profile = await TrainerProfileModel.findOneAndUpdate(
      { userId: user._id },
      { ...updates, userId: user._id },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: profile });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'That subdomain is already claimed. Please choose a different handle.',
      });
      return;
    }
    next(err);
  }
}

// Public endpoint: Fetch published trainer site by slug (supports 30-day slugHistory redirects)
export async function getPublicTrainerWebsite(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const profile = await TrainerProfileModel.findOne({
      slug,
      isPublished: true,
    }).populate('userId', 'name phone avatarUrl');

    if (profile) {
      res.json({ success: true, data: serializePublicSite(profile) });
      return;
    }

    const now = new Date();
    const moved = await TrainerProfileModel.findOne({
      isPublished: true,
      slugHistory: {
        $elemMatch: {
          slug,
          expiresAt: { $gt: now },
        },
      },
    })
      .select('slug')
      .lean();

    if (moved) {
      res.json({
        success: true,
        data: { redirectToSlug: moved.slug, slug: moved.slug },
      });
      return;
    }

    res.status(404).json({ success: false, message: 'Trainer website not found' });
  } catch (err) {
    next(err);
  }
}

// Public endpoint: Capture prospective client lead from published website
export async function submitLeadInquiry(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Honeypot check: silently succeed without saving bot spam
    if (typeof req.body.website === 'string' && req.body.website.trim().length > 0) {
      res.status(201).json({
        success: true,
        message: 'Thank you! Your coach will contact you shortly.',
      });
      return;
    }

    const slug = String(req.params.slug).toLowerCase();
    const profile = await TrainerProfileModel.findOne({ slug, isPublished: true });

    if (!profile) {
      res.status(404).json({ success: false, message: 'Trainer website not found' });
      return;
    }

    const lead = await LeadModel.create({
      trainerId: profile.userId,
      name: req.body.name,
      phone: req.body.phone,
      goal: req.body.goal,
      note: req.body.note,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your coach will contact you shortly.',
      data: lead,
    });
  } catch (err) {
    next(err);
  }
}

// Authenticated endpoint: Coach views their leads
export async function getTrainerLeads(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    const leads = await LeadModel.find({ trainerId: user!._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: leads });
  } catch (err) {
    next(err);
  }
}
