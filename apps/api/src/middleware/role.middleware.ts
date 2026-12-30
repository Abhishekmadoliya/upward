import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware.js';
import { UserRole } from '@fitpro/constants';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.clerkUserId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!req.userRole) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: role not assigned. Complete onboarding first.',
      });
      return;
    }

    if (!allowedRoles.includes(req.userRole)) {
      res.status(403).json({
        success: false,
        message: `Forbidden: requires one of [${allowedRoles.join(', ')}]`,
      });
      return;
    }

    next();
  };
}
