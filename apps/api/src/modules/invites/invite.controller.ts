import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { InviteModel } from './invite.model.js';
import { UserService } from '../users/user.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { clerkClient } from '../../config/clerk.js';
import { InviteStatus, UserRole } from '@fitpro/constants';

export async function getTrainerInvites(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const statusParam = typeof req.query.status === 'string' ? req.query.status : undefined;

    const filter: Record<string, unknown> = { trainerId: trainerUser._id };
    if (statusParam && Object.values(InviteStatus).includes(statusParam as InviteStatus)) {
      filter.status = statusParam;
      if (statusParam === InviteStatus.PENDING) {
        filter.expiresAt = { $gt: new Date() };
      }
    }

    const invites = await InviteModel.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: invites });
  } catch (err) {
    next(err);
  }
}

export async function getInviteByToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invite = await InviteModel.findOne({
      token: req.params.token,
      status: InviteStatus.PENDING,
      expiresAt: { $gt: new Date() },
    });

    if (!invite) {
      res.status(404).json({ success: false, message: 'Invalid or expired invite' });
      return;
    }

    res.json({
      success: true,
      data: {
        token: invite.token,
        name: invite.name,
        email: invite.email,
        goal: invite.goal,
        expiresAt: invite.expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createInvite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const normalizedEmail =
      typeof req.body.email === 'string' && req.body.email.trim()
        ? req.body.email.trim().toLowerCase()
        : undefined;

    const invite = await InviteModel.create({
      trainerId: trainerUser._id,
      token,
      name: req.body.name,
      phone: req.body.phone,
      ...(normalizedEmail ? { email: normalizedEmail } : {}),
      goal: req.body.goal,
      status: InviteStatus.PENDING,
      expiresAt,
    });

    res.status(201).json({ success: true, data: invite });
  } catch (err) {
    next(err);
  }
}

export async function createBulkInvites(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const items = (req.body.items || []) as {
      name?: string;
      phone?: string;
      email?: string;
      goal?: string;
    }[];

    const docs = items.map((item) => ({
      trainerId: trainerUser._id,
      token: crypto.randomBytes(16).toString('hex'),
      ...(item.name ? { name: item.name } : {}),
      ...(item.phone ? { phone: item.phone } : {}),
      ...(item.email ? { email: item.email.trim().toLowerCase() } : {}),
      ...(item.goal ? { goal: item.goal } : {}),
      status: InviteStatus.PENDING,
      expiresAt,
    }));

    const created = await InviteModel.insertMany(docs);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

export async function acceptInvite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token } = req.body;
    const invite = await InviteModel.findOne({
      token,
      status: InviteStatus.PENDING,
      expiresAt: { $gt: new Date() },
    });

    if (!invite) {
      res.status(404).json({ success: false, message: 'Invalid or expired invite' });
      return;
    }

    if (invite.email) {
      const invitedEmail = invite.email.trim().toLowerCase();
      const clerkUser = await clerkClient.users.getUser(req.clerkUserId!);
      const allowedEmails = new Set(
        (clerkUser.emailAddresses || [])
          .filter(
            (e) =>
              e.id === clerkUser.primaryEmailAddressId ||
              e.verification?.status === 'verified'
          )
          .map((e) => e.emailAddress?.trim().toLowerCase())
          .filter((e): e is string => Boolean(e))
      );

      if (!allowedEmails.has(invitedEmail)) {
        res.status(403).json({
          success: false,
          message: `This invite is restricted to ${invite.email}. Please sign in or register with that email address.`,
        });
        return;
      }
    }

    const clientUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    await UserService.updateRole(req.clerkUserId!, UserRole.CLIENT);

    // Link client to trainer
    await ClientProfileModel.findOneAndUpdate(
      { userId: clientUser._id },
      {
        $set: { trainerId: invite.trainerId, userId: clientUser._id },
        ...(invite.goal ? { $setOnInsert: { goal: invite.goal, heightCm: 170 } } : {}),
      },
      { upsert: true, new: true }
    );

    invite.status = InviteStatus.ACCEPTED;
    await invite.save();

    res.json({ success: true, message: 'Invite accepted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function revokeInvite(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const trainerUser = await UserService.findOrCreateFromClerk(req.clerkUserId!);
    const deleted = await InviteModel.findOneAndDelete({
      _id: req.params.id,
      trainerId: trainerUser._id,
      status: InviteStatus.PENDING,
    });

    if (!deleted) {
      res.status(404).json({ success: false, message: 'Pending invite not found' });
      return;
    }

    res.json({ success: true, message: 'Invite revoked' });
  } catch (err) {
    next(err);
  }
}
