import { Router } from 'express';
import {
  deleteChatMessage,
  ensureConversation,
  getChatLinkPreview,
  getChatMediaSignature,
  getChatRealtimeToken,
  getConversations,
  getMessages,
  getUnreadMessagesCount,
  markConversationRead,
  sendMessage,
} from './chat.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  chatLinkPreviewSchema,
  chatMediaSignatureSchema,
  createConversationSchema,
  sendMessageSchema,
} from '@fitpro/validation';

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.get('/unread-count', getUnreadMessagesCount);
chatRouter.post('/realtime-token', getChatRealtimeToken);
chatRouter.post('/media/signature', validate(chatMediaSignatureSchema), getChatMediaSignature);
chatRouter.post('/link-preview', validate(chatLinkPreviewSchema), getChatLinkPreview);

chatRouter.get('/conversations', getConversations);
chatRouter.post('/conversations', validate(createConversationSchema), ensureConversation);
chatRouter.get('/conversations/:conversationId/messages', getMessages);
chatRouter.post(
  '/conversations/:conversationId/messages',
  validate(sendMessageSchema),
  sendMessage
);
chatRouter.post('/conversations/:conversationId/read', markConversationRead);
chatRouter.delete('/messages/:messageId', deleteChatMessage);
