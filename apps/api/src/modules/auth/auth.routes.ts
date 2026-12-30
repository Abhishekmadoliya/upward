import { Router } from 'express';
import { getMe, setRole, exportMyData, requestAccountDeletion } from './auth.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { selectRoleSchema } from '@fitpro/validation';

export const authRouter = Router();

authRouter.get('/me', requireAuth, getMe);
authRouter.post('/me/role', requireAuth, validate(selectRoleSchema), setRole);
authRouter.get('/me/export', requireAuth, exportMyData);
authRouter.post('/me/deletion-request', requireAuth, requestAccountDeletion);
