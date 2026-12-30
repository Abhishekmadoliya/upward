import { Router } from 'express';
import { getMyHealthProfile, submitHealthProfile } from './client.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { clientIntakeSchema } from '@fitpro/validation';

export const clientsRouter = Router();

clientsRouter.get('/health-profile', requireAuth, getMyHealthProfile);
clientsRouter.post(
  '/health-profile',
  requireAuth,
  validate(clientIntakeSchema),
  submitHealthProfile
);
