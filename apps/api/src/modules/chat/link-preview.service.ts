import dns from 'node:dns/promises';
import net from 'node:net';
import type { ChatLinkPreview } from '@fitpro/shared-types';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^ip6-localhost$/i,
];

export function isPrivateIpAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true;
    }
    // IPv4-mapped IPv6 address (e.g., ::ffff:127.0.0.1)
    if (lower.startsWith('::ffff:')) {
      return isPrivateIpAddress(lower.slice(7));
    }
    return false;
  }
  return true;
}

export function isSafePublicUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) return false;
  if (PRIVATE_HOST_PATTERNS.some((p) => p.test(hostname))) return false;

  if (net.isIP(hostname) !== 0) {
    return !isPrivateIpAddress(hostname);
  }
  return true;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .trim();
}

function extractMetaContent(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const regex2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      'i'
    );
    const m = html.match(regex1) || html.match(regex2);
    if (m?.[1]) return decodeHtmlEntities(m[1]).slice(0, 400);
  }
  return undefined;
}

export async function fetchSafeLinkPreview(rawUrl: string): Promise<ChatLinkPreview | null> {
  if (!isSafePublicUrl(rawUrl)) return null;

  const parsed = new URL(rawUrl);
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

  // Resolve DNS and block private/internal destinations (SSRF mitigation)
  if (net.isIP(hostname) === 0) {
    try {
      const addresses = await dns.lookup(hostname, { all: true });
      if (addresses.length === 0 || addresses.some((a) => isPrivateIpAddress(a.address))) {
        return null;
      }
    } catch {
      return null;
    }
  }

  const domain = hostname.replace(/^www\./i, '');
  const fallback: ChatLinkPreview = { url: parsed.toString(), domain, title: domain };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'FitProBot/1.0 (+https://fitpro.com)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!res.ok) return fallback;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return fallback;

    const reader = res.body?.getReader();
    if (!reader) return fallback;

    const decoder = new TextDecoder('utf-8');
    let html = '';
    const maxBytes = 512 * 1024;
    let totalBytes = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (totalBytes >= maxBytes || html.toLowerCase().includes('</head>')) {
        await reader.cancel().catch(() => {});
        break;
      }
    }

    const title =
      extractMetaContent(html, ['og:title', 'twitter:title']) ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();

    const description = extractMetaContent(html, [
      'og:description',
      'twitter:description',
      'description',
    ]);
    let imageUrl = extractMetaContent(html, ['og:image', 'twitter:image']);
    if (imageUrl) {
      try {
        imageUrl = new URL(imageUrl, parsed).toString();
        if (!/^https?:\/\//i.test(imageUrl)) imageUrl = undefined;
      } catch {
        imageUrl = undefined;
      }
    }

    return {
      url: parsed.toString(),
      domain,
      title: title ? decodeHtmlEntities(title).slice(0, 180) : domain,
      description: description ? description.slice(0, 320) : undefined,
      imageUrl,
    };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}
