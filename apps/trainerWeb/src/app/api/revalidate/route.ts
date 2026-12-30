import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATION_SECRET;
  const authHeader = request.headers.get('x-revalidation-secret');

  if (secret && authHeader !== secret) {
    return NextResponse.json({ success: false, message: 'Invalid secret' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';

  if (!slug) {
    return NextResponse.json({ success: false, message: 'slug is required' }, { status: 400 });
  }

  revalidateTag(`site-${slug}`);
  revalidatePath(`/sites/${slug}`);

  return NextResponse.json({ revalidated: true, slug, timestamp: Date.now() });
}
