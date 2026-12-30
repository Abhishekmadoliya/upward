import React, { useRef, useState } from 'react';
import { Film, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Button, Input, Label } from '@/components/ui/primitives';

interface AdminMediaFieldProps {
  label: string;
  resourceType: 'image' | 'video';
  category: 'food' | 'diet' | 'exercise' | 'recipe' | 'class' | 'workout' | 'general';
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

export function AdminMediaField({
  label,
  resourceType,
  category,
  value,
  onChange,
  placeholder,
}: AdminMediaFieldProps) {
  const api = useAdminApi();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploading(true);
    setProgress(0);
    try {
      const sigRes = await api.getAdminMediaSignature(resourceType, category);
      const sig = sigRes.data;
      if (!sig) throw new Error('Could not get upload signature');

      if (file.size > sig.maxFileSizeBytes) {
        throw new Error(
          `File is too large. Max size is ${Math.round(sig.maxFileSizeBytes / (1024 * 1024))} MB.`
        );
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadedUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', sig.uploadUrl);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const json = JSON.parse(xhr.responseText);
              resolve(json.secure_url || json.url);
            } catch {
              reject(new Error('Invalid upload response'));
            }
          } else {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error('Network error during upload'));
        xhr.send(formData);
      });

      onChange(uploadedUrl);
      toast.success(`${resourceType === 'video' ? 'Video' : 'Image'} uploaded to Cloudinary`);
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed — paste a URL directly instead.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const isVideo = resourceType === 'video';
  const isYouTube = /youtu\.?be/i.test(value);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="flex items-center gap-1.5">
          {isVideo ? (
            <Film className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
          )}
          {label}
        </Label>

        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept={isVideo ? 'video/mp4,video/quicktime,video/webm' : 'image/*'}
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                {progress}%
              </>
            ) : (
              <>
                <Upload className="h-3 w-3" />
                Upload {isVideo ? 'video' : 'image'}
              </>
            )}
          </Button>
          {value && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onChange('')}
              title="Clear media"
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          )}
        </div>
      </div>

      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ||
          (isVideo
            ? 'https://youtube.com/watch?v=... or Cloudinary MP4 URL'
            : 'https://... or /images/...')
        }
      />

      {value && !isVideo && (
        <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-2">
          <img
            src={value}
            alt={label}
            className="h-14 w-20 rounded-sm border bg-muted object-cover"
          />
          <span className="truncate font-mono text-[11px] text-muted-foreground">{value}</span>
        </div>
      )}

      {value && isVideo && !isYouTube && (
        <video
          src={value}
          controls
          className="h-28 w-full max-w-xs rounded-md border bg-black object-cover"
        />
      )}

      {value && isVideo && isYouTube && (
        <div className="rounded-md border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
          YouTube link attached: <span className="font-mono text-foreground">{value}</span>
        </div>
      )}
    </div>
  );
}
