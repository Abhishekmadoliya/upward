import { Request, Response, NextFunction } from 'express';
import { Webhook } from 'svix';
import { env } from '../../config/env.js';
import { UserService } from '../users/user.service.js';
import { UserRole } from '@fitpro/constants';

export async function handleClerkWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const secret = env.clerkWebhookSecret;
    if (!secret) {
      res.status(500).json({ success: false, message: 'CLERK_WEBHOOK_SECRET is not configured' });
      return;
    }

    const svixId = req.headers['svix-id'] as string | undefined;
    const svixTimestamp = req.headers['svix-timestamp'] as string | undefined;
    const svixSignature = req.headers['svix-signature'] as string | undefined;

    if (!svixId || !svixTimestamp || !svixSignature) {
      res.status(400).json({ success: false, message: 'Missing Svix headers' });
      return;
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
    const wh = new Webhook(secret);
    let evt: { type: string; data: any };

    try {
      evt = wh.verify(rawBody, {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature,
      }) as { type: string; data: any };
    } catch (err: any) {
      res.status(400).json({ success: false, message: `Webhook verification failed: ${err.message}` });
      return;
    }

    const { type, data } = evt;

    if (type === 'user.created' || type === 'user.updated') {
      const phone = data.phone_numbers?.[0]?.phone_number || '';
      const email = data.email_addresses?.[0]?.email_address;
      const name = `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User';
      const roleFromMeta = data.public_metadata?.role;
      const role = Object.values(UserRole).includes(roleFromMeta) ? (roleFromMeta as UserRole) : undefined;

      await UserService.upsertByClerkId(data.id, {
        name,
        phone,
        ...(email ? { email } : {}),
        avatarUrl: data.image_url,
        ...(role ? { role } : {}),
      });
    } else if (type === 'user.deleted' && data.id) {
      await UserService.deleteByClerkId(data.id);
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}
