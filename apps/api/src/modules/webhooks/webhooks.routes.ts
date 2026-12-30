import { Router } from 'express';
import { handleClerkWebhook } from './webhooks.controller.js';

export const webhooksRouter = Router();

webhooksRouter.post('/clerk', handleClerkWebhook);
