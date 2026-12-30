import mongoose, { Schema, Document, Types } from 'mongoose';
import { ChatMessageStatus, ChatMessageType } from '@fitpro/constants';

export interface IConversation extends Document {
  trainerId: Types.ObjectId;
  clientId: Types.ObjectId;
  lastMessageText?: string;
  lastMessageType?: ChatMessageType;
  lastMessageAt?: Date;
  unreadCountTrainer: number;
  unreadCountClient: number;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    trainerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lastMessageText: { type: String },
    lastMessageType: {
      type: String,
      enum: Object.values(ChatMessageType),
      default: ChatMessageType.TEXT,
    },
    lastMessageAt: { type: Date },
    unreadCountTrainer: { type: Number, default: 0 },
    unreadCountClient: { type: Number, default: 0 },
  },
  { timestamps: true }
);
ConversationSchema.index({ trainerId: 1, clientId: 1 }, { unique: true });
ConversationSchema.index({ trainerId: 1, lastMessageAt: -1 });
ConversationSchema.index({ clientId: 1, lastMessageAt: -1 });

export const ConversationModel = mongoose.model<IConversation>('Conversation', ConversationSchema);

export interface IMessageLinkPreview {
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  domain: string;
}

export interface IMessagePlanAttachment {
  planType: 'workout' | 'diet';
  planId: string;
  title: string;
  summary: string;
  isAssigned?: boolean;
}

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  messageType: ChatMessageType;
  status: ChatMessageStatus;
  text?: string;
  attachmentUrl?: string;
  thumbnailUrl?: string;
  mimeType?: string;
  durationSec?: number;
  fileSizeBytes?: number;
  linkPreview?: IMessageLinkPreview;
  planAttachment?: IMessagePlanAttachment;
  clientTempId?: string;
  readAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const LinkPreviewSchema = new Schema<IMessageLinkPreview>(
  {
    url: { type: String, required: true },
    title: { type: String },
    description: { type: String },
    imageUrl: { type: String },
    domain: { type: String, required: true },
  },
  { _id: false }
);

const PlanAttachmentSchema = new Schema<IMessagePlanAttachment>(
  {
    planType: { type: String, enum: ['workout', 'diet'], required: true },
    planId: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    isAssigned: { type: Boolean, default: false },
  },
  { _id: false }
);

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    messageType: {
      type: String,
      enum: Object.values(ChatMessageType),
      default: ChatMessageType.TEXT,
    },
    status: {
      type: String,
      enum: Object.values(ChatMessageStatus),
      default: ChatMessageStatus.ACTIVE,
      index: true,
    },
    text: { type: String, default: '' },
    attachmentUrl: { type: String },
    thumbnailUrl: { type: String },
    mimeType: { type: String },
    durationSec: { type: Number },
    fileSizeBytes: { type: Number },
    linkPreview: { type: LinkPreviewSchema },
    planAttachment: { type: PlanAttachmentSchema },
    clientTempId: { type: String },
    readAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, senderId: 1, readAt: 1 });

export const MessageModel = mongoose.model<IMessage>('Message', MessageSchema);
