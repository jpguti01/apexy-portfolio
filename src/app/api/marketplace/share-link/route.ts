import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { createShareLink } from '@/lib/marketplace/short-link';
import {
  buildCaptions,
  derivePrimaryHashtag,
} from '@/lib/marketplace/share-captions';

const Body = z.object({
  content_kind: z.enum([
    'blog',
    'portfolio',
    'recipe',
    'workout',
    'lesson',
    'short',
    'profile',
  ]),
  content_id: z.string().uuid(),
  channel: z
    .enum([
      'instagram',
      'whatsapp',
      'linkedin',
      'x',
      'copy_link',
      'native',
      'download_image',
    ])
    .optional(),
  utm_campaign: z.string().optional(),
});

type DoctorRow = {
  id: string;
  public_slug: string | null;
  specialty: string | null;
  profiles:
    | { name: string | null }
    | { name: string | null }[]
    | null;
};

function pick<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function POST(req: Request) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, public_slug, specialty, profiles!inner(name)')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) {
    return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });
  }

  const doctorRow = doctor as unknown as DoctorRow;

  // Carregar título + tags do post
  let title = 'Material profissional';
  let tagSlugs: string[] = [];

  if (body.content_kind === 'blog') {
    const { data } = await supabase
      .from('doctor_blog_posts')
      .select('title, tags')
      .eq('id', body.content_id)
      .maybeSingle();
    if (data) {
      title = data.title ?? title;
      tagSlugs = data.tags ?? [];
    }
  } else if (body.content_kind !== 'profile') {
    const { data } = await supabase
      .from('content_items')
      .select(
        `title,
         content_item_tags ( content_tags ( slug ) )`,
      )
      .eq('id', body.content_id)
      .maybeSingle();
    if (data) {
      title = data.title ?? title;
      type TagLink = {
        content_tags:
          | { slug: string | null }
          | { slug: string | null }[]
          | null;
      };
      const links = ((data as unknown as { content_item_tags: TagLink[] | null })
        .content_item_tags ?? []) as TagLink[];
      tagSlugs = links
        .map((l) => pick(l.content_tags)?.slug ?? null)
        .filter((s): s is string => typeof s === 'string');
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://apexy.app';

  const link = await createShareLink(
    supabase,
    {
      doctorId: doctorRow.id,
      contentKind: body.content_kind,
      contentId: body.content_id,
      channel: body.channel,
      utmCampaign: body.utm_campaign,
    },
    baseUrl,
  );

  const profileEmbed = pick(doctorRow.profiles);

  const captions = buildCaptions({
    kind: body.content_kind,
    title,
    doctorName: profileEmbed?.name ?? 'Profissional',
    specialty: doctorRow.specialty ?? null,
    shortUrl: link.shortUrl,
    primaryHashtag: derivePrimaryHashtag(tagSlugs),
  });

  const ogPreviewUrl = `${baseUrl}/api/og/${body.content_kind}/${body.content_id}`;

  return NextResponse.json({
    slug: link.slug,
    shortUrl: link.shortUrl,
    captions,
    ogPreviewUrl,
  });
}
