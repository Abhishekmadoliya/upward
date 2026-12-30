'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  Check,
  CheckCheck,
  Clock,
  Dumbbell,
  ExternalLink,
  Link2,
  Play,
  Trash2,
  Utensils,
} from 'lucide-react';
import { ChatMessageStatus, ChatMessageType } from '@fitpro/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { LocalMessage } from '@/hooks/useRealtimeChat';
import { AudioPlayerBubble } from './AudioPlayerBubble';

interface ChatMessageBubbleProps {
  message: LocalMessage;
  isMine: boolean;
  variant: 'trainer' | 'client';
  onDelete?: (messageId: string) => void;
}

const URL_SPLIT_REGEX = /(https?:\/\/[^\s]+)/gi;

function renderTextWithLinks(text: string, isMine: boolean) {
  const parts = text.split(URL_SPLIT_REGEX);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'underline underline-offset-2 break-all',
            isMine ? 'text-white hover:opacity-90' : 'text-primary hover:opacity-80'
          )}
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatMessageBubble({
  message,
  isMine,
  variant,
  onDelete,
}: ChatMessageBubbleProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const isDeleted = message.status === ChatMessageStatus.DELETED;
  const isClientPortal = variant === 'client';

  const bubbleClass = isClientPortal
    ? isMine
      ? 'ml-auto rounded-[20px] rounded-br-[6px] bg-[#4ea854] text-white'
      : 'rounded-[20px] rounded-bl-[6px] border border-[#E5EAE7] bg-white text-[#101828] shadow-sm'
    : isMine
      ? 'ml-auto rounded-lg rounded-br-sm bg-primary text-primary-foreground'
      : 'rounded-lg rounded-bl-sm border bg-muted/60 text-foreground';

  const statusIcon = (() => {
    if (!isMine) return null;
    if (message._localState === 'sending') {
      return <Clock className="h-3 w-3 opacity-75" />;
    }
    if (message._localState === 'failed') {
      return <span className="text-[10px] font-semibold text-red-200">Failed</span>;
    }
    if (message.readAt) {
      return (
        <CheckCheck
          className={cn(
            'h-3.5 w-3.5',
            isClientPortal ? 'text-[#E3FFE5]' : 'text-sky-200'
          )}
          aria-label="Read"
        />
      );
    }
    return <Check className="h-3.5 w-3.5 opacity-80" aria-label="Sent" />;
  })();

  if (isDeleted) {
    return (
      <div className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
        <div
          className={cn(
            'inline-flex items-center gap-1.5 border border-dashed px-3.5 py-2 text-xs italic text-muted-foreground',
            isClientPortal ? 'rounded-2xl' : 'rounded-md'
          )}
        >
          <Ban className="h-3.5 w-3.5" />
          <span>This message was deleted</span>
          <span className="ml-1 text-[10px] not-italic opacity-75">
            {formatMessageTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  const plan = message.planAttachment;
  const planHref = plan
    ? isClientPortal
      ? plan.planType === 'workout'
        ? '/client/workout'
        : '/client/diet'
      : `/plans/${plan.planId}/edit?type=${plan.planType}`
    : '#';

  return (
    <div className={cn('group flex items-end gap-1.5', isMine ? 'justify-end' : 'justify-start')}>
      {isMine && onDelete && !message._localState && (
        <button
          type="button"
          onClick={() => onDelete(message.id)}
          className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-55 transition hover:bg-muted hover:text-destructive hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
          title="Delete message"
          aria-label="Delete message"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}

      <div className={cn('min-w-0 max-w-[82%] px-3.5 py-2.5 text-sm sm:max-w-[70%]', bubbleClass)}>
        {/* IMAGE */}
        {message.messageType === ChatMessageType.IMAGE && message.attachmentUrl && (
          <button
            type="button"
            onClick={() => setMediaOpen(true)}
            className="mb-1.5 block overflow-hidden rounded-lg border border-black/10"
          >
            <img
              src={message.attachmentUrl}
              alt="Shared photo"
              className="max-h-72 w-full object-cover transition hover:opacity-95"
            />
          </button>
        )}

        {/* VIDEO */}
        {message.messageType === ChatMessageType.VIDEO && message.attachmentUrl && (
          <button
            type="button"
            onClick={() => setMediaOpen(true)}
            className="relative mb-1.5 block w-full overflow-hidden rounded-lg bg-black sm:min-w-[220px]"
          >
            {message.thumbnailUrl ? (
              <img
                src={message.thumbnailUrl}
                alt="Video preview"
                className="aspect-video w-full object-cover opacity-85"
              />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-slate-900 text-xs text-white/70">
                Video clip
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
                <Play className="ml-0.5 h-5 w-5" />
              </span>
            </div>
            {message.durationSec ? (
              <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white">
                {Math.floor(message.durationSec / 60)}:
                {String(Math.floor(message.durationSec % 60)).padStart(2, '0')}
              </span>
            ) : null}
          </button>
        )}

        {/* VOICE */}
        {message.messageType === ChatMessageType.VOICE && message.attachmentUrl && (
          <AudioPlayerBubble
            src={message.attachmentUrl}
            durationSec={message.durationSec}
            isMine={isMine}
            variant={variant}
          />
        )}

        {/* PLAN CARD */}
        {message.messageType === ChatMessageType.PLAN && plan && (
          <div
            className={cn(
              'w-full rounded-xl border p-3 sm:min-w-[230px]',
              isMine
                ? 'border-white/20 bg-white/10 text-white'
                : 'border-border bg-background text-foreground'
            )}
          >
            <div className="flex items-start gap-2.5">
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                  isMine ? 'bg-white/20' : 'bg-primary/10 text-primary'
                )}
              >
                {plan.planType === 'workout' ? (
                  <Dumbbell className="h-4 w-4" />
                ) : (
                  <Utensils className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                  {plan.planType === 'workout' ? 'Workout Plan' : 'Diet Plan'}
                  {plan.isAssigned ? ' · Assigned' : ''}
                </div>
                <div className="truncate text-sm font-semibold">{plan.title}</div>
                {plan.summary && <div className="text-[11px] opacity-80">{plan.summary}</div>}
              </div>
            </div>
            <Link
              href={planHref}
              className={cn(
                'mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                isMine
                  ? 'bg-white text-slate-900 hover:bg-white/90'
                  : 'bg-primary text-primary-foreground hover:opacity-90'
              )}
            >
              {isClientPortal
                ? plan.planType === 'workout'
                  ? 'Open Workout'
                  : 'Open Diet Plan'
                : 'View / Edit Plan'}
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}

        {/* LINK PREVIEW CARD */}
        {message.linkPreview && (
          <a
            href={message.linkPreview.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'mb-1.5 block overflow-hidden rounded-lg border transition',
              isMine
                ? 'border-white/20 bg-white/10 hover:bg-white/15'
                : 'border-border bg-background hover:bg-muted/40'
            )}
          >
            {message.linkPreview.imageUrl && (
              <img
                src={message.linkPreview.imageUrl}
                alt={message.linkPreview.title || 'Link preview'}
                className="max-h-36 w-full object-cover"
              />
            )}
            <div className="p-2.5">
              <div className="flex items-center gap-1 text-[10px] opacity-75">
                <Link2 className="h-3 w-3" />
                <span className="truncate">{message.linkPreview.domain}</span>
              </div>
              {message.linkPreview.title && (
                <div className="mt-0.5 line-clamp-2 text-xs font-semibold">
                  {message.linkPreview.title}
                </div>
              )}
              {message.linkPreview.description && (
                <div className="mt-0.5 line-clamp-2 text-[11px] opacity-80">
                  {message.linkPreview.description}
                </div>
              )}
            </div>
          </a>
        )}

        {/* TEXT */}
        {message.text && (
          <p className="whitespace-pre-wrap break-words leading-relaxed">
            {renderTextWithLinks(message.text, isMine)}
          </p>
        )}

        {/* TIMESTAMP & TICKS */}
        <div
          className={cn(
            'mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums',
            isMine ? 'opacity-80' : 'text-muted-foreground'
          )}
        >
          <span>{formatMessageTime(message.createdAt)}</span>
          {statusIcon}
        </div>
      </div>

      {/* Media Lightbox / Video Modal */}
      {(message.messageType === ChatMessageType.IMAGE ||
        message.messageType === ChatMessageType.VIDEO) &&
        message.attachmentUrl && (
          <Dialog open={mediaOpen} onOpenChange={setMediaOpen}>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle className="text-sm">
                  {message.messageType === ChatMessageType.VIDEO ? 'Video' : 'Photo'}
                </DialogTitle>
              </DialogHeader>
              {message.messageType === ChatMessageType.VIDEO ? (
                <video
                  src={message.attachmentUrl}
                  controls
                  autoPlay
                  className="max-h-[75vh] w-full rounded-lg bg-black"
                />
              ) : (
                <img
                  src={message.attachmentUrl}
                  alt="Shared media"
                  className="max-h-[75vh] w-full rounded-lg object-contain"
                />
              )}
            </DialogContent>
          </Dialog>
        )}
    </div>
  );
}
