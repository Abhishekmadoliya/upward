'use client';

import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  Play,
  Plus,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import type { WorkoutMediaItem } from '@fitpro/shared-types';
import { useApiClient } from '@/hooks/useApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];

export function parseYouTubeVideo(rawUrl: string): {
  videoId: string;
  url: string;
  embedUrl: string;
  thumbnailUrl: string;
} | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return {
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

export function buildCloudinaryThumbnailUrl(secureUrl: string): string {
  // Insert Cloudinary frame transformation so it generates a lightweight JPEG thumbnail
  if (secureUrl.includes('/video/upload/')) {
    return secureUrl
      .replace('/video/upload/', '/video/upload/so_0,w_640,c_fill,f_jpg/')
      .replace(/\.[^/.?#]+(\?.*)?$/, '.jpg$1');
  }
  return secureUrl.replace(/\.[^/.?#]+(\?.*)?$/, '.jpg$1');
}

interface UploadTask {
  id: string;
  fileName: string;
  progress: number;
  status: 'uploading' | 'error';
  error?: string;
}

interface VideoMediaManagerProps {
  videos: WorkoutMediaItem[];
  onChange: (next: WorkoutMediaItem[]) => void;
  compact?: boolean;
  allowUpload?: boolean;
  title?: string;
  description?: string;
  maxVideos?: number;
}

export function VideoMediaManager({
  videos,
  onChange,
  compact = false,
  allowUpload = true,
  title = 'Workout Videos',
  description = 'Upload multiple clips directly to Cloudinary (MP4/MOV, max 100 MB, ≤ 60s) or paste YouTube Unlisted URLs.',
  maxVideos = 20,
}: VideoMediaManagerProps) {
  const api = useApiClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(true);
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [previewVideo, setPreviewVideo] = useState<WorkoutMediaItem | null>(null);

  const handleAddYouTube = () => {
    if (!rightsConfirmed) {
      toast.error('Please confirm you have the rights to use this video');
      return;
    }
    if (videos.length >= maxVideos) {
      toast.error(`You can attach up to ${maxVideos} videos here`);
      return;
    }

    const parsed = parseYouTubeVideo(youtubeUrl);
    if (!parsed) {
      toast.error(
        'Enter a valid YouTube URL (supports Unlisted links like youtube.com/watch?v=..., youtu.be/..., or /shorts/...)'
      );
      return;
    }

    const newItem: WorkoutMediaItem = {
      id: `yt-${parsed.videoId}-${Date.now()}`,
      provider: 'youtube',
      url: parsed.url,
      embedUrl: parsed.embedUrl,
      thumbnailUrl: parsed.thumbnailUrl,
      title: videoTitle.trim() || 'YouTube Coaching Video',
      status: 'ready',
      rightsConfirmed: true,
    };

    onChange([...videos, newItem]);
    toast.success('YouTube video attached');
    setYoutubeUrl('');
    setVideoTitle('');
  };

  const uploadFileToCloudinary = async (file: File) => {
    const taskId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (!ACCEPTED_VIDEO_TYPES.includes(file.type) && !/\.(mp4|mov|webm)$/i.test(file.name)) {
      toast.error(`"${file.name}" is not a supported format. Use MP4, MOV, or WebM.`);
      return;
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      toast.error(`"${file.name}" exceeds the 100 MB per-video limit`);
      return;
    }

    setUploadTasks((prev) => [
      ...prev,
      { id: taskId, fileName: file.name, progress: 0, status: 'uploading' },
    ]);

    try {
      const sigRes = await api.getCloudinaryUploadSignature();
      const sig = sigRes.data;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploaded = await new Promise<{
        secure_url: string;
        public_id: string;
        duration?: number;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', sig.uploadUrl);

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            const pct = Math.round((ev.loaded / ev.total) * 100);
            setUploadTasks((prev) =>
              prev.map((t) => (t.id === taskId ? { ...t, progress: pct } : t))
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error('Invalid response from Cloudinary'));
            }
          } else {
            let msg = `Cloudinary upload failed (${xhr.status})`;
            try {
              const errJson = JSON.parse(xhr.responseText);
              if (errJson?.error?.message) msg = errJson.error.message;
            } catch {
              // ignore
            }
            reject(new Error(msg));
          }
        };

        xhr.onerror = () => reject(new Error('Network error during Cloudinary upload'));
        xhr.send(formData);
      });

      const baseTitle = file.name.replace(/\.[^/.]+$/, '');
      const newMedia: WorkoutMediaItem = {
        id: `cld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        provider: 'cloudinary',
        url: uploaded.secure_url,
        thumbnailUrl: buildCloudinaryThumbnailUrl(uploaded.secure_url),
        publicId: uploaded.public_id,
        title: videoTitle.trim() || baseTitle,
        durationSec: uploaded.duration ? Math.round(uploaded.duration) : undefined,
        status: 'ready',
        rightsConfirmed: true,
      };

      onChange([...videos, newMedia]);
      setUploadTasks((prev) => prev.filter((t) => t.id !== taskId));
      setVideoTitle('');
      toast.success(`Uploaded "${newMedia.title}"`);
    } catch (err: any) {
      setUploadTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, status: 'error', error: err.message || 'Upload failed' }
            : t
        )
      );
      toast.error(err.message || 'Could not upload video to Cloudinary');
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    if (!rightsConfirmed) {
      toast.error('Please confirm you have the rights to use these videos before uploading');
      return;
    }

    const remainingSlots = maxVideos - videos.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum of ${maxVideos} videos reached`);
      return;
    }

    const toUpload = files.slice(0, remainingSlots);
    // Upload sequentially or in parallel; parallel up to 3 is snappy, sequential keeps state clean
    for (const file of toUpload) {
      await uploadFileToCloudinary(file);
    }
  };

  const removeVideo = (id: string) => {
    onChange(videos.filter((v) => v.id !== id));
  };

  return (
    <div className="space-y-3">
      {!compact && (
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Film className="h-4 w-4 text-primary" />
            <span>{title}</span>
            {videos.length > 0 && (
              <Badge variant="secondary" className="tabular-nums text-[11px]">
                {videos.length} video{videos.length === 1 ? '' : 's'}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
      )}

      {/* Existing video thumbnails grid */}
      {videos.length > 0 && (
        <div
          className={
            compact
              ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          {videos.map((v) => (
            <div
              key={v.id}
              className="group relative flex items-center gap-3 rounded-md border bg-background/80 p-2"
            >
              <button
                type="button"
                onClick={() => setPreviewVideo(v)}
                className="relative h-14 w-24 shrink-0 overflow-hidden rounded-sm bg-muted"
                title="Preview video"
              >
                {v.thumbnailUrl ? (
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title || 'Video thumbnail'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Film className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-90 transition-opacity group-hover:bg-black/50">
                  <Play className="h-5 w-5 fill-white text-white" />
                </div>
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="truncate text-xs font-medium text-foreground">
                  {v.title || (v.provider === 'youtube' ? 'YouTube Video' : 'Uploaded Video')}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="h-4 gap-1 px-1 text-[10px]">
                    {v.provider === 'youtube' ? (
                      <>
                        <Youtube className="h-2.5 w-2.5 text-red-500" />
                        YouTube
                      </>
                    ) : (
                      <>
                        <Upload className="h-2.5 w-2.5 text-primary" />
                        Cloudinary
                      </>
                    )}
                  </Badge>
                  {typeof v.durationSec === 'number' && (
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {v.durationSec}s
                    </span>
                  )}
                  <Badge variant="success" className="h-4 gap-0.5 px-1 text-[10px]">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    {v.status}
                  </Badge>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => removeVideo(v.id)}
                title="Remove video"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Active upload progress bars */}
      {uploadTasks.length > 0 && (
        <div className="space-y-2">
          {uploadTasks.map((task) => (
            <div key={task.id} className="rounded-md border bg-muted/30 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate font-medium">
                  {task.status === 'uploading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-destructive" />
                  )}
                  {task.fileName}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {task.status === 'uploading' ? `${task.progress}%` : 'Failed'}
                </span>
              </div>
              {task.status === 'uploading' && (
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
              )}
              {task.error && <p className="mt-1 text-[11px] text-destructive">{task.error}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Add Video Controls */}
      <div className="space-y-2.5 rounded-lg border border-dashed bg-muted/20 p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <Input
              className="h-8 text-xs"
              placeholder="Video label (optional, e.g. Warm-up)"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
            />
          </div>
          <div className="flex gap-1.5 sm:col-span-5">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                className="h-8 pl-8 text-xs"
                placeholder="Paste YouTube Unlisted URL..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddYouTube();
                  }
                }}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 shrink-0 px-2.5 text-xs"
              onClick={handleAddYouTube}
              disabled={!youtubeUrl.trim()}
            >
              <Plus className="h-3.5 w-3.5" />
              Add URL
            </Button>
          </div>

          <div className="sm:col-span-3">
          {allowUpload && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                multiple
                className="hidden"
                onChange={handleFilesSelected}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 w-full text-xs"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Video(s)
              </Button>
            </>
          )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <label className="flex cursor-pointer items-center gap-2">
            <Checkbox
              checked={rightsConfirmed}
              onCheckedChange={(checked) => setRightsConfirmed(Boolean(checked))}
            />
            <span>I confirm I have the right to use these videos</span>
          </label>
          <span>MP4 / MOV / WebM · Max 100 MB per clip</span>
        </div>
      </div>

      {/* Video Player Preview Modal */}
      <Dialog open={Boolean(previewVideo)} onOpenChange={(o) => !o && setPreviewVideo(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewVideo?.title || 'Video Preview'}</DialogTitle>
            <DialogDescription>
              {previewVideo?.provider === 'youtube'
                ? 'YouTube Unlisted / Embedded Player'
                : 'Cloudinary Direct Stream'}
            </DialogDescription>
          </DialogHeader>
          {previewVideo && (
            <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
              {previewVideo.provider === 'youtube' && previewVideo.embedUrl ? (
                <iframe
                  src={previewVideo.embedUrl}
                  title={previewVideo.title || 'Workout video'}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={previewVideo.url}
                  poster={previewVideo.thumbnailUrl}
                  controls
                  playsInline
                  className="h-full w-full"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
