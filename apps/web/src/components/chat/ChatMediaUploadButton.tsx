'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Paperclip, Video } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';

interface ChatMediaUploadButtonProps {
  conversationId: string;
  disabled?: boolean;
  rounded?: boolean;
  onMediaReady: (payload: {
    kind: 'image' | 'video';
    attachmentUrl: string;
    thumbnailUrl?: string;
    mimeType?: string;
    durationSec?: number;
    fileSizeBytes?: number;
  }) => Promise<void>;
}

export function ChatMediaUploadButton({
  conversationId,
  disabled,
  rounded,
  onMediaReady,
}: ChatMediaUploadButtonProps) {
  const api = useApiClient();
  const imgInputRef = useRef<HTMLInputElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const uploadFile = async (file: File, kind: 'image' | 'video') => {
    setMenuOpen(false);
    const maxBytes = kind === 'image' ? 10 * 1024 * 1024 : 100 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(
        kind === 'image' ? 'Images must be 10 MB or smaller.' : 'Videos must be 100 MB or smaller.'
      );
      return;
    }

    setUploading(true);
    try {
      const sigRes = await api.getChatMediaSignature(conversationId, kind);
      const sig = sigRes.data;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const res = await fetch(sig.uploadUrl, { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed.');
      const json = await res.json();
      if (!json.secure_url) throw new Error('Upload did not return a URL.');

      const thumbnailUrl =
        kind === 'video'
          ? String(json.secure_url).replace(/\.(mp4|mov|webm|mkv)(\?.*)?$/i, '.jpg')
          : undefined;

      await onMediaReady({
        kind,
        attachmentUrl: json.secure_url,
        thumbnailUrl,
        mimeType: file.type,
        durationSec: json.duration ? Math.round(Number(json.duration)) : undefined,
        fileSizeBytes: file.size,
      });
    } catch (err: any) {
      toast.error(err.message || 'Media upload failed. Check Cloudinary env settings.');
    } finally {
      setUploading(false);
      if (imgInputRef.current) imgInputRef.current.value = '';
      if (vidInputRef.current) vidInputRef.current.value = '';
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void uploadFile(f, 'image');
        }}
      />
      <input
        ref={vidInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void uploadFile(f, 'video');
        }}
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled || uploading}
        onClick={() => setMenuOpen((prev) => !prev)}
        className={rounded ? 'h-9 w-9 shrink-0 rounded-full' : 'h-9 w-9 shrink-0'}
        title="Attach photo or video"
        aria-label="Attach photo or video"
      >
        {uploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Paperclip className="h-4 w-4" />
        )}
      </Button>

      {menuOpen && (
        <div className="absolute bottom-11 left-0 z-40 w-44 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Send Photo (≤10 MB)
          </button>
          <button
            type="button"
            onClick={() => vidInputRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground"
          >
            <Video className="h-3.5 w-3.5" />
            Send Video (≤100 MB)
          </button>
        </div>
      )}
    </div>
  );
}
