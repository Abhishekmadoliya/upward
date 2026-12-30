/**
 * Resolves thumbnail URLs safely for exercises, foods, meals, and videos.
 */
export function extractYouTubeThumbnail(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
}

export function resolveExerciseThumbnail(ex?: {
  imageUrl?: string;
  videoUrl?: string;
  media?: { thumbnailUrl?: string; url?: string };
} | null, extraVideos?: { thumbnailUrl?: string; url?: string }[]): string | null {
  if (!ex && !extraVideos?.length) return null;
  if (extraVideos?.[0]?.thumbnailUrl) return extraVideos[0].thumbnailUrl;
  const fromExtraYt = extractYouTubeThumbnail(extraVideos?.[0]?.url);
  if (fromExtraYt) return fromExtraYt;
  if (ex?.media?.thumbnailUrl) return ex.media.thumbnailUrl;
  if (ex?.imageUrl && ex.imageUrl.startsWith('http')) return ex.imageUrl;
  return extractYouTubeThumbnail(ex?.videoUrl || ex?.media?.url);
}

export function resolveMealThumbnail(meal?: {
  items?: { food?: { imageUrl?: string } }[];
} | null): string | null {
  for (const item of meal?.items || []) {
    const img = item?.food?.imageUrl;
    if (img && img.startsWith('http')) return img;
  }
  return null;
}
