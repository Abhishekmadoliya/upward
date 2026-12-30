import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import {
  ChatMessageStatus,
  ChatMessageType,
  PlanOwnerType,
  UserRole,
} from '@fitpro/constants';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { UserService } from '../users/user.service.js';
import { ClientProfileModel } from '../clients/client.model.js';
import { WorkoutPlanModel } from '../workouts/workout.models.js';
import { DietPlanModel } from '../diets/diet.models.js';
import {
  createChatMediaSignature,
  isCloudinaryConfigured,
} from '../workouts/cloudinary.service.js';
import { ConversationModel, MessageModel, type IConversation, type IMessage } from './chat.models.js';
import {
  createScopedTokenRequest,
  isRealtimeConfigured,
  publishChatEvent,
  publishUserEvent,
} from './realtime.service.js';
import { fetchSafeLinkPreview } from './link-preview.service.js';

export function isConversationParticipant(
  conversation: Pick<IConversation, 'trainerId' | 'clientId'>,
  userId: string
): boolean {
  return (
    String(conversation.trainerId) === userId || String(conversation.clientId) === userId
  );
}

function serializeMessage(doc: any) {
  const isDeleted = doc.status === ChatMessageStatus.DELETED;
  return {
    id: String(doc._id),
    _id: String(doc._id),
    conversationId: String(doc.conversationId),
    senderId: String(doc.senderId),
    messageType: doc.messageType || ChatMessageType.TEXT,
    status: doc.status || ChatMessageStatus.ACTIVE,
    text: isDeleted ? '' : doc.text || '',
    attachmentUrl: isDeleted ? undefined : doc.attachmentUrl,
    thumbnailUrl: isDeleted ? undefined : doc.thumbnailUrl,
    mimeType: isDeleted ? undefined : doc.mimeType,
    durationSec: isDeleted ? undefined : doc.durationSec,
    fileSizeBytes: isDeleted ? undefined : doc.fileSizeBytes,
    linkPreview: isDeleted ? undefined : doc.linkPreview,
    planAttachment: isDeleted ? undefined : doc.planAttachment,
    clientTempId: doc.clientTempId,
    readAt: doc.readAt ? new Date(doc.readAt).toISOString() : null,
    deletedAt: doc.deletedAt ? new Date(doc.deletedAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

function serializeConversation(doc: any, currentUserId: string) {
  const trainer = doc.trainerId && typeof doc.trainerId === 'object' ? doc.trainerId : null;
  const client = doc.clientId && typeof doc.clientId === 'object' ? doc.clientId : null;
  const trainerIdStr = String(trainer?._id || doc.trainerId);
  const clientIdStr = String(client?._id || doc.clientId);
  const isTrainer = trainerIdStr === currentUserId;
  const other = isTrainer ? client : trainer;

  return {
    id: String(doc._id),
    _id: String(doc._id),
    trainerId: trainerIdStr,
    clientId: clientIdStr,
    lastMessageText: doc.lastMessageText || '',
    lastMessageType: doc.lastMessageType || ChatMessageType.TEXT,
    lastMessageAt: doc.lastMessageAt
      ? new Date(doc.lastMessageAt).toISOString()
      : doc.updatedAt
        ? new Date(doc.updatedAt).toISOString()
        : undefined,
    unreadCountTrainer: doc.unreadCountTrainer || 0,
    unreadCountClient: doc.unreadCountClient || 0,
    participant: other
      ? {
          id: String(other._id),
          _id: String(other._id),
          name: other.name || 'User',
          email: other.email || undefined,
          avatarUrl: other.avatarUrl || undefined,
          role: other.role || undefined,
          phone: other.phone || undefined,
        }
      : undefined,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

function getPreviewLabel(messageType: ChatMessageType, text?: string, planTitle?: string): string {
  switch (messageType) {
    case ChatMessageType.VOICE:
      return 'Voice message';
    case ChatMessageType.VIDEO:
      return 'Video message';
    case ChatMessageType.IMAGE:
      return 'Photo';
    case ChatMessageType.PLAN:
      return planTitle ? `Plan: ${planTitle}` : 'Shared a plan';
    case ChatMessageType.LINK:
      return text?.trim() || 'Shared a link';
    default:
      return (text || '').trim().slice(0, 120);
  }
}

async function assertParticipant(
  conversationId: string,
  userId: string
): Promise<IConversation | null> {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) return null;
  const conv = await ConversationModel.findById(conversationId);
  if (!conv) return null;
  if (!isConversationParticipant(conv, userId)) return null;
  return conv;
}

// GET /chat/conversations
export async function getConversations(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const conversations = await ConversationModel.find({
      $or: [{ trainerId: user._id }, { clientId: user._id }],
    })
      .populate('trainerId', 'name email avatarUrl role phone')
      .populate('clientId', 'name email avatarUrl role phone')
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean();

    res.json({
      success: true,
      data: conversations.map((c) => serializeConversation(c, String(user._id))),
    });
  } catch (err) {
    next(err);
  }
}

// POST /chat/conversations (find or create verified trainer↔client thread)
export async function ensureConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const rawOtherId = String(req.body.otherUserId || '');
    if (!mongoose.Types.ObjectId.isValid(rawOtherId)) {
      res.status(400).json({ success: false, message: 'Invalid recipient ID' });
      return;
    }

    let trainerId: mongoose.Types.ObjectId;
    let clientId: mongoose.Types.ObjectId;

    if (user.role === UserRole.TRAINER) {
      const relation = await ClientProfileModel.findOne({
        trainerId: user._id,
        $or: [{ userId: rawOtherId }, { _id: rawOtherId }],
      });
      if (!relation) {
        res.status(403).json({
          success: false,
          message: 'You can only start conversations with your assigned clients.',
        });
        return;
      }
      trainerId = user._id;
      clientId = relation.userId;
    } else {
      const relation = await ClientProfileModel.findOne({
        userId: user._id,
        trainerId: rawOtherId,
      });
      if (!relation || !relation.trainerId) {
        res.status(403).json({
          success: false,
          message: 'You can only chat with your assigned trainer.',
        });
        return;
      }
      trainerId = relation.trainerId;
      clientId = user._id;
    }

    let conv = await ConversationModel.findOneAndUpdate(
      { trainerId, clientId },
      { $setOnInsert: { trainerId, clientId, unreadCountTrainer: 0, unreadCountClient: 0 } },
      { upsert: true, new: true }
    )
      .populate('trainerId', 'name email avatarUrl role phone')
      .populate('clientId', 'name email avatarUrl role phone')
      .lean();

    res.status(200).json({
      success: true,
      data: serializeConversation(conv, String(user._id)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /chat/conversations/:conversationId/messages?before=<iso>&limit=30
export async function getMessages(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const conversationId = String(req.params.conversationId || '');
    const conv = await assertParticipant(conversationId, String(user._id));
    if (!conv) {
      res.status(403).json({ success: false, message: 'Forbidden: conversation access denied' });
      return;
    }

    const rawLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 30;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 50) : 30;
    const before = typeof req.query.before === 'string' ? req.query.before : '';

    const filter: Record<string, unknown> = { conversationId: conv._id };
    if (before) {
      const beforeDate = new Date(before);
      if (!Number.isNaN(beforeDate.getTime())) {
        filter.createdAt = { $lt: beforeDate };
      }
    }

    const rows = await MessageModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    pageRows.reverse(); // chronological oldest -> newest

    res.json({
      success: true,
      data: {
        items: pageRows.map(serializeMessage),
        hasMore,
        nextCursor: hasMore && pageRows.length > 0 ? new Date(pageRows[0].createdAt).toISOString() : null,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /chat/conversations/:conversationId/messages
export async function sendMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const conversationId = String(req.params.conversationId || '');
    const conv = await assertParticipant(conversationId, String(user._id));
    if (!conv) {
      res.status(403).json({ success: false, message: 'Forbidden: conversation access denied' });
      return;
    }

    const messageType: ChatMessageType = req.body.messageType || ChatMessageType.TEXT;
    let planAttachment: IMessage['planAttachment'] = undefined;
    let thumbnailUrl: string | undefined = req.body.thumbnailUrl || undefined;

    // Auto-derive Cloudinary poster thumbnail for uploaded videos if absent
    if (
      messageType === ChatMessageType.VIDEO &&
      !thumbnailUrl &&
      typeof req.body.attachmentUrl === 'string' &&
      req.body.attachmentUrl.includes('res.cloudinary.com')
    ) {
      thumbnailUrl = req.body.attachmentUrl.replace(/\.(mp4|mov|webm|mkv)(\?.*)?$/i, '.jpg');
    }

    // Handle Workout / Diet Plan card sharing
    // - Trainers can share any of their plans (+ optionally assign/clone as client's active plan)
    // - Clients can share a view-only card of their own self-guided or assigned plan
    if (messageType === ChatMessageType.PLAN && req.body.planAttachment) {
      const { planType, planId, assignToClient } = req.body.planAttachment as {
        planType: 'workout' | 'diet';
        planId: string;
        assignToClient?: boolean;
      };
      const isTrainerSender = user.role === UserRole.TRAINER;
      if (!isTrainerSender && user.role !== UserRole.CLIENT) {
        res.status(403).json({
          success: false,
          message: 'You do not have permission to share plans in chat.',
        });
        return;
      }

      if (!mongoose.Types.ObjectId.isValid(planId)) {
        res.status(400).json({ success: false, message: 'Invalid plan ID' });
        return;
      }

      if (planType === 'workout') {
        const query = isTrainerSender
          ? { _id: planId, trainerId: user._id }
          : { _id: planId, clientId: user._id };
        const plan = await WorkoutPlanModel.findOne(query).lean();
        if (!plan) {
          res.status(404).json({ success: false, message: 'Workout plan not found' });
          return;
        }
        let targetPlanId = String(plan._id);
        let isAssigned = isTrainerSender
          ? String(plan.clientId || '') === String(conv.clientId)
          : plan.ownerType === PlanOwnerType.TRAINER;

        if (isTrainerSender && assignToClient && !isAssigned) {
          const todayStart = new Date();
          todayStart.setUTCHours(0, 0, 0, 0);
          await WorkoutPlanModel.updateMany(
            { clientId: conv.clientId, ownerType: PlanOwnerType.TRAINER, isActive: true },
            { $set: { isActive: false } }
          );
          const cloned = await WorkoutPlanModel.create({
            trainerId: user._id,
            clientId: conv.clientId,
            ownerType: PlanOwnerType.TRAINER,
            name: plan.name,
            description: plan.description,
            goal: plan.goal,
            category: plan.category,
            level: plan.level,
            durationWeeks: plan.durationWeeks,
            videos: plan.videos || [],
            isTemplate: false,
            isActive: true,
            startDate: todayStart,
            days: plan.days || [],
          });
          targetPlanId = String(cloned._id);
          isAssigned = true;
        }

        const totalExercises = (plan.days || []).reduce(
          (sum: number, d: any) => sum + (Array.isArray(d.exercises) ? d.exercises.length : 0),
          0
        );
        planAttachment = {
          planType: 'workout',
          planId: targetPlanId,
          title: plan.name,
          summary: `${(plan.days || []).length} day(s) · ${totalExercises} exercise(s)`,
          isAssigned,
        };
      } else {
        const query = isTrainerSender
          ? { _id: planId, trainerId: user._id }
          : { _id: planId, clientId: user._id };
        const plan = await DietPlanModel.findOne(query).lean();
        if (!plan) {
          res.status(404).json({ success: false, message: 'Diet plan not found' });
          return;
        }
        let targetPlanId = String(plan._id);
        let isAssigned = isTrainerSender
          ? String(plan.clientId || '') === String(conv.clientId)
          : plan.ownerType === PlanOwnerType.TRAINER;

        if (isTrainerSender && assignToClient && !isAssigned) {
          const todayStart = new Date();
          todayStart.setUTCHours(0, 0, 0, 0);
          await DietPlanModel.updateMany(
            { clientId: conv.clientId, ownerType: PlanOwnerType.TRAINER, isActive: true },
            { $set: { isActive: false } }
          );
          const cloned = await DietPlanModel.create({
            trainerId: user._id,
            clientId: conv.clientId,
            ownerType: PlanOwnerType.TRAINER,
            name: plan.name,
            isTemplate: false,
            isActive: true,
            startDate: todayStart,
            targetCalories: plan.targetCalories,
            targetProteinG: plan.targetProteinG,
            waterGoalMl: plan.waterGoalMl || 2500,
            meals: plan.meals || [],
            days: plan.days || [],
            supplements: plan.supplements || [],
            notes: plan.notes,
          });
          targetPlanId = String(cloned._id);
          isAssigned = true;
        }

        const kcal = plan.targetCalories ? `${Math.round(plan.targetCalories)} kcal` : null;
        const mealCount = Array.isArray(plan.meals) ? `${plan.meals.length} meal(s)` : null;
        planAttachment = {
          planType: 'diet',
          planId: targetPlanId,
          title: plan.name,
          summary: [kcal, mealCount].filter(Boolean).join(' · ') || 'Custom diet plan',
          isAssigned,
        };
      }
    }

    const messageDoc = await MessageModel.create({
      conversationId: conv._id,
      senderId: user._id,
      messageType,
      status: ChatMessageStatus.ACTIVE,
      text: req.body.text || '',
      attachmentUrl: req.body.attachmentUrl || undefined,
      thumbnailUrl,
      mimeType: req.body.mimeType || undefined,
      durationSec: req.body.durationSec,
      fileSizeBytes: req.body.fileSizeBytes,
      linkPreview: req.body.linkPreview || undefined,
      planAttachment,
      clientTempId: req.body.clientTempId || undefined,
    });

    const isSenderTrainer = String(conv.trainerId) === String(user._id);
    const recipientId = isSenderTrainer ? String(conv.clientId) : String(conv.trainerId);
    const previewLabel = getPreviewLabel(messageType, req.body.text, planAttachment?.title);

    const updatedConv = await ConversationModel.findByIdAndUpdate(
      conv._id,
      {
        $set: {
          lastMessageText: previewLabel,
          lastMessageType: messageType,
          lastMessageAt: messageDoc.createdAt,
        },
        $inc: isSenderTrainer ? { unreadCountClient: 1 } : { unreadCountTrainer: 1 },
      },
      { new: true }
    )
      .populate('trainerId', 'name email avatarUrl role phone')
      .populate('clientId', 'name email avatarUrl role phone')
      .lean();

    const serializedMsg = serializeMessage(messageDoc);
    const inboxEvent = {
      conversationId: String(conv._id),
      lastMessageText: previewLabel,
      lastMessageType: messageType,
      lastMessageAt: messageDoc.createdAt.toISOString(),
      unreadCountTrainer: updatedConv?.unreadCountTrainer || 0,
      unreadCountClient: updatedConv?.unreadCountClient || 0,
      senderId: String(user._id),
    };

    void publishChatEvent(String(conv._id), 'message:new', serializedMsg);
    void publishUserEvent(recipientId, 'inbox:update', inboxEvent);
    void publishUserEvent(String(user._id), 'inbox:update', inboxEvent);

    res.status(201).json({ success: true, data: serializedMsg });
  } catch (err) {
    next(err);
  }
}

// POST /chat/conversations/:conversationId/read
export async function markConversationRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const conversationId = String(req.params.conversationId || '');
    const conv = await assertParticipant(conversationId, String(user._id));
    if (!conv) {
      res.status(403).json({ success: false, message: 'Forbidden: conversation access denied' });
      return;
    }

    const readAt = new Date();
    const updateRes = await MessageModel.updateMany(
      {
        conversationId: conv._id,
        senderId: { $ne: user._id },
        readAt: null,
      },
      { $set: { readAt } }
    );

    const isTrainer = String(conv.trainerId) === String(user._id);
    const updatedConv = await ConversationModel.findByIdAndUpdate(
      conv._id,
      { $set: isTrainer ? { unreadCountTrainer: 0 } : { unreadCountClient: 0 } },
      { new: true }
    ).lean();

    const payload = {
      conversationId: String(conv._id),
      readerId: String(user._id),
      readAt: readAt.toISOString(),
    };

    if (updateRes.modifiedCount > 0) {
      void publishChatEvent(String(conv._id), 'message:read', payload);
    }

    void publishUserEvent(String(user._id), 'inbox:update', {
      conversationId: String(conv._id),
      unreadCountTrainer: updatedConv?.unreadCountTrainer || 0,
      unreadCountClient: updatedConv?.unreadCountClient || 0,
    });

    res.json({
      success: true,
      data: {
        conversationId: String(conv._id),
        readCount: updateRes.modifiedCount,
        readAt: readAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /chat/messages/:messageId (soft delete: status = 'deleted')
export async function deleteChatMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const messageId = String(req.params.messageId || '');
    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      res.status(400).json({ success: false, message: 'Invalid message ID' });
      return;
    }

    const message = await MessageModel.findById(messageId);
    if (!message) {
      res.status(404).json({ success: false, message: 'Message not found' });
      return;
    }

    if (String(message.senderId) !== String(user._id)) {
      res.status(403).json({ success: false, message: 'You can only delete your own messages.' });
      return;
    }

    const deletedAt = new Date();
    message.status = ChatMessageStatus.DELETED;
    message.deletedAt = deletedAt;
    await message.save();

    const serialized = serializeMessage(message);

    // Update conversation preview if this was the latest message
    const latest = await MessageModel.findOne({ conversationId: message.conversationId })
      .sort({ createdAt: -1 })
      .lean();
    if (latest && String(latest._id) === String(message._id)) {
      await ConversationModel.findByIdAndUpdate(message.conversationId, {
        $set: { lastMessageText: 'This message was deleted' },
      });
    }

    void publishChatEvent(String(message.conversationId), 'message:deleted', serialized);

    res.json({ success: true, data: serialized });
  } catch (err) {
    next(err);
  }
}

// POST /chat/realtime-token (least-privilege Ably TokenRequest)
export async function getChatRealtimeToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isRealtimeConfigured()) {
      res.json({ success: true, data: { configured: false } });
      return;
    }

    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const convs = await ConversationModel.find({
      $or: [{ trainerId: user._id }, { clientId: user._id }],
    })
      .select('_id')
      .lean();

    const conversationIds = convs.map((c) => String(c._id));
    const tokenRequest = await createScopedTokenRequest(String(user._id), conversationIds);

    res.json({
      success: true,
      data: {
        configured: Boolean(tokenRequest),
        clientId: String(user._id),
        conversationIds,
        tokenRequest,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /chat/media/signature (participant-checked Cloudinary upload signature)
export async function getChatMediaSignature(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        message: 'Cloudinary uploads are not configured on the API.',
      });
      return;
    }

    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const { conversationId, kind } = req.body as {
      conversationId: string;
      kind: 'image' | 'video' | 'voice';
    };
    const conv = await assertParticipant(conversationId, String(user._id));
    if (!conv) {
      res.status(403).json({ success: false, message: 'Forbidden: conversation access denied' });
      return;
    }

    const payload = createChatMediaSignature(String(conv._id), kind);
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

// POST /chat/link-preview (SSRF-guarded OG metadata fetch)
export async function getChatLinkPreview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const preview = await fetchSafeLinkPreview(String(req.body.url || ''));
    res.json({ success: true, data: preview });
  } catch (err) {
    next(err);
  }
}

// GET /chat/unread-count
export async function getUnreadMessagesCount(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await UserService.findByClerkId(req.clerkUserId!);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const convs = await ConversationModel.find({
      $or: [{ trainerId: user._id }, { clientId: user._id }],
    })
      .select('trainerId unreadCountTrainer unreadCountClient')
      .lean();

    const unreadCount = convs.reduce((sum, c) => {
      const isTrainer = String(c.trainerId) === String(user._id);
      return sum + (isTrainer ? c.unreadCountTrainer || 0 : c.unreadCountClient || 0);
    }, 0);

    res.json({ success: true, data: { unreadCount } });
  } catch (err) {
    next(err);
  }
}
