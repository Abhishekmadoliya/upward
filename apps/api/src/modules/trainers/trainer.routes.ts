import { Router } from 'express';
import {
  getTrainerProfile,
  updateTrainerProfile,
  getPublicTrainerWebsite,
  submitLeadInquiry,
  getTrainerLeads,
} from './trainer.controller.js';
import {
  getPublicSiteByHost,
  getSlugAvailability,
  getTrainerImageSignature,
  getWebsitePreview,
  listSiteTemplates,
  publishWebsite,
  saveWebsiteDraft,
  unpublishWebsite,
  updateLeadStatus,
} from './trainer.website.controller.js';
import { getTrainerDashboard } from './trainer.dashboard.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createLeadSchema,
  publishWebsiteSchema,
  saveWebsiteDraftSchema,
  trainerImageSignatureSchema,
  trainerProfileSchema,
  updateLeadStatusSchema,
} from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';
import { trainerClientsRouters } from './trainer.clients.route.js';

export const trainerRouter = Router();

// Public template catalog & landing page endpoints (trainerWeb / *.fitpro.com)
trainerRouter.get('/site-templates', listSiteTemplates);
trainerRouter.get('/public/by-host', getPublicSiteByHost);
trainerRouter.get('/public/:slug', getPublicTrainerWebsite);
trainerRouter.post('/public/:slug/leads', validate(createLeadSchema), submitLeadInquiry);

// Authenticated trainer profile & dashboard
trainerRouter.get('/profile', requireAuth, requireRole(UserRole.TRAINER), getTrainerProfile);
trainerRouter.put(
  '/profile',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(trainerProfileSchema),
  updateTrainerProfile
);
trainerRouter.get('/dashboard', requireAuth, requireRole(UserRole.TRAINER), getTrainerDashboard);

// Authenticated trainer website builder endpoints
trainerRouter.get(
  '/slug-availability',
  requireAuth,
  requireRole(UserRole.TRAINER),
  getSlugAvailability
);
trainerRouter.post(
  '/media/image-signature',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(trainerImageSignatureSchema),
  getTrainerImageSignature
);
trainerRouter.get(
  '/website/preview',
  requireAuth,
  requireRole(UserRole.TRAINER),
  getWebsitePreview
);
trainerRouter.put(
  '/website/draft',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(saveWebsiteDraftSchema),
  saveWebsiteDraft
);
trainerRouter.post(
  '/website/publish',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(publishWebsiteSchema),
  publishWebsite
);
trainerRouter.post(
  '/website/unpublish',
  requireAuth,
  requireRole(UserRole.TRAINER),
  unpublishWebsite
);

// Authenticated leads pipeline
trainerRouter.get('/leads', requireAuth, requireRole(UserRole.TRAINER), getTrainerLeads);
trainerRouter.patch(
  '/leads/:id',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(updateLeadStatusSchema),
  updateLeadStatus
);

trainerRouter.use('/clients', trainerClientsRouters);
