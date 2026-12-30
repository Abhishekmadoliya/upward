import { Router } from 'express';
import {
  getTrainerInvites,
  getInviteByToken,
  createInvite,
  createBulkInvites,
  acceptInvite,
  revokeInvite,
} from './invite.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { bulkInviteSchema, createInviteSchema } from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';

export const invitesRouter = Router();

invitesRouter.get('/token/:token', getInviteByToken);
invitesRouter.get('/', requireAuth, requireRole(UserRole.TRAINER), getTrainerInvites);
invitesRouter.post(
  '/',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(createInviteSchema),
  createInvite
);
invitesRouter.post(
  '/bulk',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(bulkInviteSchema),
  createBulkInvites
);
invitesRouter.delete('/:id', requireAuth, requireRole(UserRole.TRAINER), revokeInvite);
invitesRouter.post('/accept', requireAuth, acceptInvite);
