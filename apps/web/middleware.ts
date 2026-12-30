import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/invite(.*)',
  '/api/revalidate',
]);

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;

  // Keep /site/preview authenticated for trainers editing drafts, while /site/:slug stays public
  const isPublicTrainerSite =
    pathname.startsWith('/site/') &&
    pathname !== '/site/preview' &&
    !pathname.startsWith('/site/preview/');

  if (!isPublicRoute(request) && !isPublicTrainerSite) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
