import { Router } from 'express';
import {
  logProgress,
  getMyProgress,
  getClientProgress,
  submitCheckIn,
  addCheckInFeedback,
  getActivityLogs,
  upsertActivityLog,
  getPersonalRecords,
  getProgressPhotoSignature,
} from './progress.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  progressEntrySchema,
  checkInSchema,
  checkInFeedbackSchema,
  activityLogSchema,
} from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';

export const progressRouter = Router();

progressRouter.get('/me', requireAuth, getMyProgress);
progressRouter.post('/', requireAuth, validate(progressEntrySchema), logProgress);
progressRouter.get('/prs', requireAuth, getPersonalRecords);
progressRouter.get('/activity', requireAuth, getActivityLogs);
progressRouter.put('/activity/:date', requireAuth, validate(activityLogSchema), upsertActivityLog);
progressRouter.post('/photos/cloudinary-signature', requireAuth, getProgressPhotoSignature);
progressRouter.get(
  '/client/:clientId',
  requireAuth,
  requireRole(UserRole.TRAINER),
  getClientProgress
);
progressRouter.post('/check-in', requireAuth, validate(checkInSchema), submitCheckIn);
progressRouter.patch(
  '/check-ins/:id/feedback',
  requireAuth,
  requireRole(UserRole.TRAINER),
  validate(checkInFeedbackSchema),
  addCheckInFeedback
);
