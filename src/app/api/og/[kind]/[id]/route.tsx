import { ImageResponse } from 'next/og';
import { createAdminClient } from '@/lib/supabase/server';
import { BlogOgTemplate } from '@/lib/marketplace/og-templates/blog';
import { ProfileOgTemplate } from '@/lib/marketplace/og-templates/profile';

export const runtime = 'nodejs';

const KIND_TO_LABEL: Record<string, string> = {
  blog: 'ARTIGO',
  recipe: 'RECEITA · PROFISSIONAL',
  workout: 'TREINO · PROFISSIONAL',
  portfolio: 'PORTFOLIO',
  lesson: 'AULA',
  short: 'SHORT',
};

type DoctorEmbed = {
  specialty: string | null;
  profiles?:
    | { name: string | null; avatar_url: string | null }
    | { name: string | null; avatar_url: string | null }[]
    | null;
};

function pickProfile<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await params;
  const url = new URL(req.url);
  const variant = url.searchParams.get('variant') === 'story' ? 'story' : 'feed';
  const dimensions =
    variant === 'story'
      ? { width: 1080, height: 1920 }
      : { width: 1200, height: 630 };

  const admin = createAdminClient();

  let title = 'Apexy';
  let doctorName = 'Profissional';
  let specialty: string | null = null;
  let avatarUrl: string | null = null;
  const isProfile = kind === 'profile';

  if (kind === 'blog') {
    const { data: post } = await admin
      .from('doctor_blog_posts')
      .select(
        `title, doctor_id,
         doctors!inner (
           specialty,
           profiles!inner ( name, avatar_url )
         )`,
      )
      .eq('id', id)
      .maybeSingle();

    if (post) {
      title = post.title ?? title;
      const doctor = pickProfile<DoctorEmbed>(
        (post as unknown as { doctors: DoctorEmbed | DoctorEmbed[] | null }).doctors,
      );
      const profile = pickProfile(doctor?.profiles ?? null);
      doctorName = profile?.name ?? doctorName;
      specialty = doctor?.specialty ?? null;
      avatarUrl = profile?.avatar_url ?? null;
    }
  } else if (isProfile) {
    const { data: doctor } = await admin
      .from('doctors')
      .select(
        `specialty,
         profiles!inner ( name, avatar_url )`,
      )
      .eq('id', id)
      .maybeSingle();

    if (doctor) {
      const profile = pickProfile(
        (doctor as unknown as DoctorEmbed).profiles ?? null,
      );
      doctorName = profile?.name ?? doctorName;
      specialty = (doctor as unknown as DoctorEmbed).specialty ?? null;
      avatarUrl = profile?.avatar_url ?? null;
    }
  } else {
    const { data: item } = await admin
      .from('content_items')
      .select(
        `title, creator_id,
         profiles!inner ( name, avatar_url )`,
      )
      .eq('id', id)
      .maybeSingle();

    if (item) {
      title = item.title ?? title;
      const profile = pickProfile(
        (item as unknown as {
          profiles:
            | { name: string | null; avatar_url: string | null }
            | { name: string | null; avatar_url: string | null }[]
            | null;
        }).profiles ?? null,
      );
      doctorName = profile?.name ?? doctorName;
      avatarUrl = profile?.avatar_url ?? null;
    }
  }

  const chipLabel = KIND_TO_LABEL[kind] ?? 'APEXY';

  const element = isProfile ? (
    <ProfileOgTemplate
      doctorName={doctorName}
      specialty={specialty}
      avatarUrl={avatarUrl}
    />
  ) : (
    <BlogOgTemplate
      title={title}
      doctorName={doctorName}
      specialty={specialty}
      avatarUrl={avatarUrl}
      chipLabel={chipLabel}
    />
  );

  return new ImageResponse(element, {
    ...dimensions,
    headers: {
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
