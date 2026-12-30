import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const host = h.get('host') || 'localhost:3001';
  const proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${proto}://${host}/sitemap.xml`,
  };
}
