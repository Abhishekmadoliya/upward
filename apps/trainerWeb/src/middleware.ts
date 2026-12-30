import { NextRequest, NextResponse } from 'next/server';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3001')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '')
  .toLowerCase();

const ROOT_HOST_NO_PORT = ROOT_DOMAIN.split(':')[0];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Bypass framework assets, API routes, and static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return NextResponse.next();
  }

  const rawHost = (req.headers.get('host') || '').toLowerCase();
  const hostNoPort = rawHost.split(':')[0];

  // Local *.localhost wildcard subdomain support (e.g. coach-rahul.localhost:3001)
  if (hostNoPort.endsWith('.localhost')) {
    const slug = hostNoPort.replace(/\.localhost$/, '');
    if (slug && slug !== 'www') {
      const url = req.nextUrl.clone();
      url.pathname = `/sites/${slug}${pathname === '/' ? '' : pathname}`;
      url.search = search;
      return NextResponse.rewrite(url);
    }
  }

  // Production wildcard subdomain support (e.g. coach-rahul.fitpro.com)
  if (
    ROOT_HOST_NO_PORT !== 'localhost' &&
    ROOT_HOST_NO_PORT !== '127.0.0.1' &&
    hostNoPort.endsWith(`.${ROOT_HOST_NO_PORT}`)
  ) {
    const slug = hostNoPort.slice(0, -(ROOT_HOST_NO_PORT.length + 1));
    if (slug && slug !== 'www') {
      const url = req.nextUrl.clone();
      url.pathname = `/sites/${slug}${pathname === '/' ? '' : pathname}`;
      url.search = search;
      return NextResponse.rewrite(url);
    }
  }

  // External custom domain (e.g. coachrahul.com)
  const isBareRoot =
    hostNoPort === 'localhost' ||
    hostNoPort === '127.0.0.1' ||
    hostNoPort === ROOT_HOST_NO_PORT ||
    hostNoPort === `www.${ROOT_HOST_NO_PORT}`;

  if (!isBareRoot && hostNoPort.includes('.')) {
    const url = req.nextUrl.clone();
    url.pathname = `/sites/${encodeURIComponent(hostNoPort)}${pathname === '/' ? '' : pathname}`;
    url.search = search;
    return NextResponse.rewrite(url);
  }

  // Bare root domain path fallback: http://localhost:3001/<slug> -> /sites/<slug>
  if (pathname !== '/' && !pathname.startsWith('/sites/')) {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 1) {
      const url = req.nextUrl.clone();
      url.pathname = `/sites/${segments[0]}`;
      url.search = search;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
