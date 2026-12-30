'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';

interface VoiceRecorderProps {
  conversationId: string;
  onVoiceReady: (payload: {
    attachmentUrl: string;
    durationSec: number;
    mimeType: string;
    fileSizeBytes: number;
  }) => Promise<void>;
  onRecordingChange?: (active: boolean) => void;
  disabled?: boolean;
  rounded?: boolean;
}

export function VoiceRecorder({
  conversationId,
  onVoiceReady,
  onRecordingChange,
  disabled,
  rounded,
}: VoiceRecorderProps) {
  const api = useApiClient();
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelRef = useRef(false);
  const startTimeRef = useRef(0);

  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
  };

  useEffect(() => cleanup, []);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      cancelRef.current = false;
      startTimeRef.current = Date.now();
      setElapsedSec(0);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelRef.current;
        const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const finalType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        cleanup();
        setRecording(false);
        onRecordingChange?.(false);
        setElapsedSec(0);

        if (wasCancelled || blob.size === 0) return;

        setUploading(true);
        try {
          const sigRes = await api.getChatMediaSignature(conversationId, 'voice');
          const sig = sigRes.data;
          const formData = new FormData();
          const ext = finalType.includes('mp4') ? 'm4a' : 'webm';
          formData.append('file', blob, `voice-${Date.now()}.${ext}`);
          formData.append('api_key', sig.apiKey);
          formData.append('timestamp', String(sig.timestamp));
          formData.append('signature', sig.signature);
          formData.append('folder', sig.folder);

          const up = await fetch(sig.uploadUrl, { method: 'POST', body: formData });
          if (!up.ok) throw new Error('Could not upload voice note.');
          const json = await up.json();
          if (!json.secure_url) throw new Error('Missing audio URL from upload.');

          await onVoiceReady({
            attachmentUrl: json.secure_url,
            durationSec: Math.round(Number(json.duration) || durationSec),
            mimeType: finalType,
            fileSizeBytes: blob.size,
          });
        } catch (err: any) {
          toast.error(err.message || 'Voice upload failed. Check Cloudinary configuration.');
        } finally {
          setUploading(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      onRecordingChange?.(true);
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      toast.error('Microphone permission denied.');
      cleanup();
    }
  };

  const stopAndSend = () => {
    cancelRef.current = false;
    recorderRef.current?.stop();
  };

  const cancel = () => {
    cancelRef.current = true;
    recorderRef.current?.stop();
  };

  if (uploading) {
    return (
      <div className="inline-flex h-9 items-center gap-1.5 px-2 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Sending...</span>
      </div>
    );
  }

  if (recording) {
    const mm = Math.floor(elapsedSec / 60);
    const ss = String(elapsedSec % 60).padStart(2, '0');
    return (
      <div className="flex flex-1 items-center justify-between gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-destructive" />
          <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
            {mm}:{ss}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cancel}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive"
            aria-label="Cancel recording"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stopAndSend}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90"
            aria-label="Send voice note"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled}
      onClick={startRecording}
      className={
        rounded
          ? 'h-10 w-10 shrink-0 rounded-full sm:h-9 sm:w-9'
          : 'h-10 w-10 shrink-0 sm:h-9 sm:w-9'
      }
      title="Record voice message"
      aria-label="Record voice message"
    >
      <Mic className="h-4 w-4" />
    </Button>
  );
}
