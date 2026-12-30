'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Loader2,
  MessageSquarePlus,
  Search,
  Send,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { ChatMessageType } from '@fitpro/constants';
import type { ClientProfile, Conversation } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { getUnreadForRole, useRealtimeChat } from '@/hooks/useRealtimeChat';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ChatMessageBubble } from './ChatMessageBubble';
import { ChatMediaUploadButton } from './ChatMediaUploadButton';
import { VoiceRecorder } from './VoiceRecorder';
import { PlanShareModal } from './PlanShareModal';

interface ChatWorkspaceProps {
  variant: 'trainer' | 'client';
  initialOtherUserId?: string | null;
  emptyStateNode?: React.ReactNode;
}

const URL_MATCH_REGEX = /(https?:\/\/[^\s]+)/i;

function getInitials(name?: string): string {
  const words = (name || 'U').trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function ChatWorkspace({
  variant,
  initialOtherUserId,
  emptyStateNode,
}: ChatWorkspaceProps) {
  const api = useApiClient();
  const isTrainer = variant === 'trainer';
  const isClientPortal = variant === 'client';

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  // Trainer-only dialogs
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [roster, setRoster] = useState<ClientProfile[]>([]);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    const res = await api.getConversations();
    const list = Array.isArray(res.data) ? res.data : [];
    setConversations(list);
    return list;
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        const meRes = await api.getMe();
        const meId = (meRes.data as any)._id || meRes.data.id;
        if (cancelled) return;
        setCurrentUserId(String(meId));

        let list = await loadConversations();

        if (initialOtherUserId) {
          try {
            const ensured = await api.ensureConversation(initialOtherUserId);
            if (!cancelled && ensured.data) {
              const ensuredId = ensured.data.id;
              if (!list.some((c) => c.id === ensuredId)) {
                list = [ensured.data, ...list];
                setConversations(list);
              }
              setActiveId(ensuredId);
              setMobileShowThread(true);
              return;
            }
          } catch {
            // fallback to list
          }
        }

        if (!cancelled && list.length > 0) {
          setActiveId((prev) => prev || list[0].id);
          if (!isTrainer) setMobileShowThread(true);
        }
      } catch (err: any) {
        if (!cancelled) toast.error(err.message || 'Could not load chat.');
      } finally {
        if (!cancelled) setLoadingInit(false);
      }
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, [api, initialOtherUserId, loadConversations, isTrainer]);

  const handleInboxEvent = useCallback(
    (event: {
      conversationId: string;
      lastMessageText?: string;
      lastMessageType?: ChatMessageType;
      lastMessageAt?: string;
      unreadCountTrainer?: number;
      unreadCountClient?: number;
    }) => {
      setConversations((prev) => {
        const found = prev.find((c) => c.id === event.conversationId);
        if (!found) {
          void loadConversations();
          return prev;
        }
        const updated: Conversation = {
          ...found,
          ...(event.lastMessageText !== undefined ? { lastMessageText: event.lastMessageText } : {}),
          ...(event.lastMessageType !== undefined ? { lastMessageType: event.lastMessageType } : {}),
          ...(event.lastMessageAt !== undefined ? { lastMessageAt: event.lastMessageAt } : {}),
          ...(event.unreadCountTrainer !== undefined
            ? { unreadCountTrainer: event.unreadCountTrainer }
            : {}),
          ...(event.unreadCountClient !== undefined
            ? { unreadCountClient: event.unreadCountClient }
            : {}),
        };
        return [updated, ...prev.filter((c) => c.id !== event.conversationId)];
      });
    },
    [loadConversations]
  );

  const {
    realtimeReady,
    realtimeEnabled,
    messages,
    loadingMessages,
    hasMore,
    loadingMore,
    loadMore,
    typingUserIds,
    onlineUserIds,
    sendMessage,
    deleteMessage,
    notifyTyping,
  } = useRealtimeChat({
    currentUserId,
    activeConversationId: activeId,
    onInboxEvent: handleInboxEvent,
  });

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      (c.participant?.name || '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const otherParticipantId = activeConversation?.participant?.id;
  const isOtherOnline = Boolean(otherParticipantId && onlineUserIds[otherParticipantId]);
  const isOtherTyping = Boolean(otherParticipantId && typingUserIds[otherParticipantId]);

  const handleOpenNewChat = async () => {
    setNewChatOpen(true);
    if (!isTrainer) return;
    try {
      const res = await api.getClients({ status: 'active' });
      setRoster(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRoster([]);
    }
  };

  const handleStartWithClient = async (userId: string) => {
    try {
      const res = await api.ensureConversation(userId);
      const conv = res.data;
      setConversations((prev) => [conv, ...prev.filter((c) => c.id !== conv.id)]);
      setActiveId(conv.id);
      setMobileShowThread(true);
      setNewChatOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not start conversation.');
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeId || sending) return;
    setSending(true);
    setDraft('');
    notifyTyping(false);

    try {
      const urlMatch = trimmed.match(URL_MATCH_REGEX);
      let linkPreview = undefined;
      let messageType = ChatMessageType.TEXT;

      if (urlMatch?.[1]) {
        try {
          const prevRes = await api.fetchChatLinkPreview(urlMatch[1]);
          if (prevRes.data) {
            linkPreview = prevRes.data;
            messageType = ChatMessageType.LINK;
          }
        } catch {
          // Graceful fallback: send plain text with auto-link
        }
      }

      await sendMessage({ messageType, text: trimmed, linkPreview });
    } catch (err: any) {
      toast.error(err.message || 'Message failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleSelectThread = (convId: string) => {
    setActiveId(convId);
    setMobileShowThread(true);
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== convId) return c;
        return c.trainerId === currentUserId
          ? { ...c, unreadCountTrainer: 0 }
          : { ...c, unreadCountClient: 0 };
      })
    );
  };

  if (loadingInit) {
    return (
      <div className="flex h-[360px] items-center justify-center rounded-xl border bg-card text-xs text-muted-foreground sm:h-[520px]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading messages...
      </div>
    );
  }

  if (conversations.length === 0 && !isTrainer && emptyStateNode) {
    return <>{emptyStateNode}</>;
  }

  const shellClass = isClientPortal
    ? 'grid h-[calc(100dvh-230px)] min-h-[380px] max-h-[760px] grid-cols-1 overflow-hidden rounded-[26px] border border-[#E5EAE7] bg-white shadow-sm sm:h-[calc(100dvh-190px)] sm:min-h-[540px] md:grid-cols-12'
    : 'grid h-[calc(100dvh-210px)] min-h-[400px] max-h-[760px] grid-cols-1 overflow-hidden rounded-lg border bg-card sm:h-[calc(100dvh-190px)] sm:min-h-[540px] md:grid-cols-12';

  return (
    <div className={shellClass}>
      {/* Thread Sidebar */}
      <div
        className={cn(
          'flex min-h-0 flex-col border-r',
          isClientPortal ? 'bg-[#F8FAF9] md:col-span-4' : 'bg-muted/20 md:col-span-4',
          mobileShowThread ? 'hidden md:flex' : 'flex'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between gap-2 border-b px-4 py-3',
            isClientPortal ? 'bg-white' : 'bg-card'
          )}
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              {isTrainer ? 'Conversations' : 'Coach Chat'}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {conversations.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {realtimeEnabled ? (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-medium text-success"
                title={realtimeReady ? 'Realtime connected' : 'Reconnecting...'}
              >
                <Wifi className="h-3 w-3" />
                {realtimeReady ? 'Live' : '...'}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
                title="HTTP fallback mode"
              >
                <WifiOff className="h-3 w-3" />
              </span>
            )}
            {isTrainer && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs"
                onClick={() => void handleOpenNewChat()}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                New
              </Button>
            )}
          </div>
        </div>

        {isTrainer && (
          <div className="border-b bg-card px-3 py-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search clients..."
                className="h-7 pl-8 text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex-1 divide-y overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-muted-foreground">
              <p>{isTrainer ? 'No conversations yet.' : 'No coach thread yet.'}</p>
              {isTrainer && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 h-7 text-xs"
                  onClick={() => void handleOpenNewChat()}
                >
                  Start a chat
                </Button>
              )}
            </div>
          ) : (
            filteredConversations.map((c) => {
              const unread = getUnreadForRole(c, currentUserId);
              const isSelected = c.id === activeId;
              const isOnline = Boolean(c.participant?.id && onlineUserIds[c.participant.id]);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectThread(c.id)}
                  className={cn(
                    'relative flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                    isSelected
                      ? isClientPortal
                        ? 'bg-[#EAF6EB]'
                        : 'bg-accent/70'
                      : 'hover:bg-muted/50'
                  )}
                >
                  {isSelected && (
                    <span
                      className={cn(
                        'absolute inset-y-0 left-0 w-[3px]',
                        isClientPortal ? 'bg-[#4ea854]' : 'bg-primary'
                      )}
                    />
                  )}
                  <div className="relative shrink-0">
                    <Avatar className="h-9 w-9">
                      {c.participant?.avatarUrl && <AvatarImage src={c.participant.avatarUrl} />}
                      <AvatarFallback className="bg-muted text-xs font-medium">
                        {getInitials(c.participant?.name)}
                      </AvatarFallback>
                    </Avatar>
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {c.participant?.name || 'User'}
                      </span>
                      {unread > 0 && (
                        <span
                          className={cn(
                            'inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white',
                            isClientPortal ? 'bg-[#4ea854]' : 'bg-primary'
                          )}
                        >
                          {unread}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.lastMessageText || 'Start the conversation'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat Thread */}
      <div
        className={cn(
          'flex min-h-0 flex-col md:col-span-8',
          !mobileShowThread ? 'hidden md:flex' : 'flex'
        )}
      >
        {!activeConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Select a conversation</p>
            <p className="text-xs">
              Send text, voice notes, videos, links, or share workout and diet plans in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <div className="flex items-center justify-between border-b bg-card px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 md:hidden"
                  onClick={() => setMobileShowThread(false)}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="relative shrink-0">
                  <Avatar className="h-9 w-9">
                    {activeConversation.participant?.avatarUrl && (
                      <AvatarImage src={activeConversation.participant.avatarUrl} />
                    )}
                    <AvatarFallback className="bg-muted text-xs font-medium">
                      {getInitials(activeConversation.participant?.name)}
                    </AvatarFallback>
                  </Avatar>
                  {isOtherOnline && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                  )}
                </div>
                <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                    {activeConversation.participant?.name || 'User'}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {isOtherTyping ? (
                      <span className="font-medium text-emerald-600">typing...</span>
                    ) : isOtherOnline ? (
                      <span className="text-emerald-600">
                        Online{activeConversation.participant?.email ? ` · ${activeConversation.participant.email}` : ''}
                      </span>
                    ) : (
                      activeConversation.participant?.email ||
                      (isTrainer ? activeConversation.participant?.phone || 'Client' : 'Your Coach')
                    )}
                  </div>
                </div>
              </div>

              {isTrainer && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setPlanModalOpen(true)}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Share Plan
                </Button>
              )}
            </div>

            {/* Messages Scroll Area */}
            <div
              className={cn(
                'flex-1 space-y-2.5 overflow-y-auto px-4 py-4',
                isClientPortal ? 'bg-[#F4F7F5]' : 'bg-muted/15'
              )}
            >
              {hasMore && (
                <div className="flex justify-center pb-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loadingMore}
                    onClick={() => void loadMore()}
                    className="h-9 text-xs sm:h-7"
                  >
                    {loadingMore ? (
                      <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                    ) : null}
                    Load older messages
                  </Button>
                </div>
              )}

              {loadingMessages ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">No messages yet</p>
                  <p className="mt-1">Say hi, send a voice note, or share a plan to get started.</p>
                </div>
              ) : (
                messages.map((m) => (
                  <ChatMessageBubble
                    key={m.id}
                    message={m}
                    isMine={m.senderId === currentUserId}
                    variant={variant}
                    onDelete={
                      m.senderId === currentUserId
                        ? (id) => {
                            void deleteMessage(id).catch((err: any) =>
                              toast.error(err.message || 'Could not delete message.')
                            );
                          }
                        : undefined
                    }
                  />
                ))
              )}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendText}
              className="flex items-center gap-1.5 border-t bg-card px-2.5 py-2 sm:px-3 sm:py-2.5"
            >
              {!isVoiceRecording && (
                <ChatMediaUploadButton
                  conversationId={activeConversation.id}
                  rounded={isClientPortal}
                  onMediaReady={async ({
                    kind,
                    attachmentUrl,
                    thumbnailUrl,
                    mimeType,
                    durationSec,
                    fileSizeBytes,
                  }) => {
                    await sendMessage({
                      messageType: kind === 'image' ? ChatMessageType.IMAGE : ChatMessageType.VIDEO,
                      attachmentUrl,
                      thumbnailUrl,
                      mimeType,
                      durationSec,
                      fileSizeBytes,
                    });
                  }}
                />
              )}

              <VoiceRecorder
                conversationId={activeConversation.id}
                rounded={isClientPortal}
                onRecordingChange={setIsVoiceRecording}
                onVoiceReady={async ({ attachmentUrl, durationSec, mimeType, fileSizeBytes }) => {
                  await sendMessage({
                    messageType: ChatMessageType.VOICE,
                    attachmentUrl,
                    durationSec,
                    mimeType,
                    fileSizeBytes,
                  });
                }}
              />

              {!isVoiceRecording && (
                <>
                  <Input
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      notifyTyping(e.target.value.trim().length > 0);
                    }}
                    onBlur={() => notifyTyping(false)}
                    placeholder={isTrainer ? 'Message client or paste a link...' : 'Message your coach...'}
                    className={cn(
                      'h-10 min-w-0 flex-1 text-base sm:h-9 sm:text-sm',
                      isClientPortal ? 'rounded-full bg-[#F4F7F5] px-4' : ''
                    )}
                  />

                  <Button
                    type="submit"
                    size="icon"
                    disabled={!draft.trim() || sending}
                    className={cn(
                      'h-10 w-10 shrink-0 sm:h-9 sm:w-9',
                      isClientPortal ? 'rounded-full bg-[#4ea854] hover:bg-[#439249]' : ''
                    )}
                    aria-label="Send message"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </>
              )}
            </form>
          </>
        )}
      </div>

      {/* Start New Conversation Dialog (Trainer) */}
      {isTrainer && (
        <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>New message</DialogTitle>
              <DialogDescription>Select a client to start or open your 1-on-1 chat.</DialogDescription>
            </DialogHeader>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {roster.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No active clients yet.
                </p>
              ) : (
                roster.map((cl: any) => {
                  const populatedUser =
                    cl.userId && typeof cl.userId === 'object'
                      ? cl.userId
                      : cl.user && typeof cl.user === 'object'
                        ? cl.user
                        : null;
                  const recipientUserId = String(
                    populatedUser?._id || populatedUser?.id || (typeof cl.userId === 'string' ? cl.userId : '')
                  );
                  const displayName = populatedUser?.name || 'Unnamed Client';
                  const displayContact = populatedUser?.email || populatedUser?.phone || cl.goal || '';
                  if (!recipientUserId) return null;

                  return (
                    <button
                      key={String(cl._id || cl.id || recipientUserId)}
                      type="button"
                      onClick={() => void handleStartWithClient(recipientUserId)}
                      className="flex w-full items-center gap-3 rounded-md border p-2.5 text-left transition hover:bg-muted/60"
                    >
                      <Avatar className="h-8 w-8">
                        {populatedUser?.avatarUrl && <AvatarImage src={populatedUser.avatarUrl} />}
                        <AvatarFallback className="text-xs font-medium">
                          {getInitials(displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-foreground">
                          {displayName}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {displayContact}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Share Coaching Plan Modal (Trainer) */}
      {isTrainer && activeConversation && (
        <PlanShareModal
          open={planModalOpen}
          onOpenChange={setPlanModalOpen}
          clientName={activeConversation.participant?.name}
          onShare={async ({ planType, planId, assignToClient }) => {
            await sendMessage({
              messageType: ChatMessageType.PLAN,
              planAttachment: { planType, planId, assignToClient },
            });
            toast.success(
              assignToClient ? 'Plan assigned and shared in chat!' : 'Plan shared in chat!'
            );
          }}
        />
      )}
    </div>
  );
}
