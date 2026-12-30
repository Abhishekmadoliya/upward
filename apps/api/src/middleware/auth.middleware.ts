import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '@clerk/backend';
import { env } from '../config/env.js';
import { UserRole } from '@fitpro/constants';
import { UserService } from '../modules/users/user.service.js';

export interface AuthenticatedRequest extends Request {
  clerkUserId?: string;
  userId?: string;
  userRole?: UserRole;
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Missing or malformed Authorization header' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ success: false, message: 'Empty Bearer token' });
    return;
  }

  try {
    const authorizedParties =
      env.nodeEnv === 'production'
        ? [env.clientUrl, env.mobileUrl].filter(Boolean)
        : undefined;

    const payload = await verifyToken(token, {
      secretKey: env.clerkSecretKey,
      ...(authorizedParties && authorizedParties.length > 0 ? { authorizedParties } : {}),
    });

    if (!payload.sub) {
      res.status(401).json({ success: false, message: 'Invalid or expired session token' });
      return;
    }

    req.clerkUserId = payload.sub;

    const claimRole =
      ((payload as Record<string, any>).metadata?.role as UserRole | undefined) ??
      ((payload as Record<string, any>).publicMetadata?.role as UserRole | undefined);

    // Always resolve MongoDB user record if present so userId and role stay authoritative
    const dbUser = await UserService.findByClerkId(payload.sub);
    if (dbUser) {
      req.userId = dbUser._id.toString();
      req.userRole = dbUser.role ?? claimRole;
    } else {
      req.userRole = claimRole;
    }

    next();
  } catch (err: any) {
    res.status(401).json({ success: false, message: err?.message || 'Authentication failed' });
  }
}
