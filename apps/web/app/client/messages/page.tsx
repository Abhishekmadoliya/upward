'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Dumbbell, MessageSquare, Utensils } from 'lucide-react';
import { useApiClient } from '@/hooks/useApiClient';
import { ChatWorkspace } from '@/components/chat/ChatWorkspace';
import { Button } from '@/components/ui/button';

export default function ClientMessagesPage() {
  const api = useApiClient();
  const [trainerUserId, setTrainerUserId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getMyHealthProfile()
      .then((res) => {
        if (cancelled) return;
        const rawTrainer = res.data?.trainerId || (res.data?.trainer as any)?._id || res.data?.trainer?.id;
        setTrainerUserId(rawTrainer ? String(rawTrainer) : null);
      })
      .catch(() => {
        if (!cancelled) setTrainerUserId(null);
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const noTrainerEmpty = (
    <div className="mx-auto max-w-lg rounded-[26px] border border-[#E5EAE7] bg-white p-5 text-center shadow-sm sm:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF6EB] text-[#4ea854]">
        <MessageSquare className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-[#101828]">You&apos;re in self-guided mode</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
        Direct 1-on-1 Coach Chat activates automatically once you connect with a trainer. Meanwhile, keep building and tracking your own plans.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button asChild className="rounded-full bg-[#4ea854] hover:bg-[#439249]">
          <Link href="/client/workout">
            <Dumbbell className="h-4 w-4" />
            My Workouts
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/client/diet">
            <Utensils className="h-4 w-4" />
            My Meal Plan
          </Link>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Coach Chat</h1>
        <p className="text-sm text-[#667085]">
          Send voice notes, form-check videos, and questions straight to your coach.
        </p>
      </div>

      {!checked ? (
        <div className="flex h-64 items-center justify-center rounded-[26px] border border-[#E5EAE7] bg-white text-xs text-muted-foreground">
          Checking coach connection...
        </div>
      ) : !trainerUserId ? (
        noTrainerEmpty
      ) : (
        <ChatWorkspace
          variant="client"
          initialOtherUserId={trainerUserId}
          emptyStateNode={noTrainerEmpty}
        />
      )}
    </div>
  );
}
