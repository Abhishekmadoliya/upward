import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createManagedClientSchema, transferClientSchema } from '@fitpro/validation';
import { UserRole } from '@fitpro/constants';
import {
  createManagedClient,
  getTrainerClient,
  getTrainerClientActivity,
  getTrainerClients,
  transferClient,
  updateTrainerClient,
} from './trainer.clients.controller.js';

export const trainerClientsRouters = Router();

trainerClientsRouters
  .route('/')
  .all(requireAuth, requireRole(UserRole.TRAINER))
  .get(getTrainerClients);

trainerClientsRouters
  .route('/managed')
  .all(requireAuth, requireRole(UserRole.TRAINER))
  .post(validate(createManagedClientSchema), createManagedClient);

trainerClientsRouters
  .route('/:id')
  .all(requireAuth, requireRole(UserRole.TRAINER))
  .get(getTrainerClient)
  .patch(updateTrainerClient);

trainerClientsRouters
  .route('/:id/activity')
  .all(requireAuth, requireRole(UserRole.TRAINER))
  .get(getTrainerClientActivity);

trainerClientsRouters
  .route('/:id/transfer')
  .all(requireAuth, requireRole(UserRole.TRAINER))
  .post(validate(transferClientSchema), transferClient);
