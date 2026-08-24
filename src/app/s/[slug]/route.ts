import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import {
  resolveShareLink,
  incrementShareLinkClick,
} from '@/lib/marketplace/short-link';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const admin = createAdminClient();

  const link = await resolveShareLink(admin, slug);
  if (!link) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  // Incrementa click_count antes do redirect (race accepted no M1).
  await incrementShareLinkClick(admin, slug);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? new URL(req.url).origin;
  let dest: URL;

  if (link.content_kind === 'blog') {
    const { data: doctor } = await admin
      .from('doctors')
      .select('public_slug')
      .eq('id', link.doctor_id)
      .maybeSingle();
    const { data: post } = await admin
      .from('doctor_blog_posts')
      .select('slug')
      .eq('id', link.content_id)
      .maybeSingle();

    if (doctor?.public_slug && post?.slug) {
      dest = new URL(
        `/nutricionistas/${doctor.public_slug}/blog/${post.slug}`,
        baseUrl,
      );
    } else {
      dest = new URL('/', baseUrl);
    }
  } else if (link.content_kind === 'profile') {
    const { data: doctor } = await admin
      .from('doctors')
      .select('public_slug')
      .eq('id', link.doctor_id)
      .maybeSingle();
    dest = doctor?.public_slug
      ? new URL(`/nutricionistas/${doctor.public_slug}`, baseUrl)
      : new URL('/', baseUrl);
  } else {
    // recipe/workout/portfolio/lesson/short → /catalogo/c/[slug]
    const { data: item } = await admin
      .from('content_items')
      .select('slug')
      .eq('id', link.content_id)
      .maybeSingle();
    dest = item?.slug
      ? new URL(`/catalogo/c/${item.slug}`, baseUrl)
      : new URL('/', baseUrl);
  }

  // Adiciona UTM
  dest.searchParams.set(
    'utm_source',
    link.channel ? `share:${link.channel}` : 'share',
  );
  dest.searchParams.set('utm_medium', 'social');
  dest.searchParams.set('utm_campaign', link.utm_campaign ?? 'apex-share');

  return NextResponse.redirect(dest, { status: 302 });
}
