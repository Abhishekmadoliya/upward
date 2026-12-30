'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/PageHeader';
import { ChatWorkspace } from '@/components/chat/ChatWorkspace';

function TrainerMessagesInner() {
  const searchParams = useSearchParams();
  const initialClientUserId = searchParams.get('client');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Messages"
        description="Real-time 1-on-1 coaching chat with voice notes, videos, links, and shared plans."
      />
      <ChatWorkspace variant="trainer" initialOtherUserId={initialClientUserId} />
    </div>
  );
}

export default function CoachMessagesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-muted-foreground">Loading messages...</div>}>
      <TrainerMessagesInner />
    </Suspense>
  );
}
