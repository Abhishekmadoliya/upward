import { Router } from 'express';
import { getMyGoals, updateMyGoals, getMyStreaks } from './goal.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { clientGoalSchema } from '@fitpro/validation';

export const goalsRouter = Router();

goalsRouter.get('/me', requireAuth, getMyGoals);
goalsRouter.put('/me', requireAuth, validate(clientGoalSchema), updateMyGoals);
goalsRouter.get('/streaks', requireAuth, getMyStreaks);
