import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { getContentBySlug } from '@/lib/catalog/queries';
import { listCommentsByContent } from '@/lib/catalog/social/queries';
import { checkCommentQuotaWithClient } from '@/lib/catalog/social/quota';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { ContentDetail } from '@/components/catalog/ContentDetail';
import { ProfessionalBadge } from '@/components/catalog/professional-badge';
import { ProfessionalAuthorRail } from '@/components/catalog/professional-author-rail';
import type { CommentItemData } from '@/components/catalog/social/CommentItem';
import { setAttrCookie } from '@/lib/marketplace/attribution-server';
import { TrackPostView } from '@/components/marketplace/track-post-view';
import { getVideoDetails, getPublicVideoUrl } from '@/lib/marketplace/videos';
import { VideoPlayer } from '@/components/marketplace/video-player';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ utm_source?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const data = await getContentBySlug(supabase, slug);
  if (!data) return { title: 'Conteúdo não encontrado' };
  return {
    title: `${data.title} · Apexy`,
    description: data.description ?? undefined,
    openGraph: {
      title: data.title,
      description: data.description ?? undefined,
      images: data.cover_url ? [{ url: data.cover_url }] : undefined,
      type: 'article',
    },
  };
}

const COMMENTS_PAGE_SIZE = 20;

export default async function Page({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const hasUtm = !!sp.utm_source;
  const supabase = await createClient();
  const data = await getContentBySlug(supabase, slug);
  if (!data) notFound();

  // Vídeos (kind=lesson|short) carregam content_video_details + public URL
  // pra renderizar o VideoPlayer no lugar do cover hero.
  const isVideo = data.kind === 'lesson' || data.kind === 'short';
  const videoDetails = isVideo ? await getVideoDetails(supabase, data.id) : null;
  const videoUrl = videoDetails ? getPublicVideoUrl(supabase, videoDetails.storage_path) : null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let viewerProfileId: string | null = null;
  let viewerState = { liked: false, saved: false };
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profile) {
      viewerProfileId = profile.id;
      const { data: interactions } = await supabase
        .from('content_interactions')
        .select('kind')
        .eq('user_id', profile.id)
        .eq('content_id', data.id)
        .in('kind', ['like', 'save']);

      const kinds = new Set((interactions ?? []).map((i) => i.kind));
      viewerState = { liked: kinds.has('like'), saved: kinds.has('save') };

      await supabase.from('content_interactions').insert({
        user_id: profile.id,
        content_id: data.id,
        kind: 'view',
      });
    }
  }

  // Social block é gated pela feature flag. Quando off, NUNCA renderizamos
  // FollowButton/Thread — passa `socialEnabled: false` e o ContentDetail
  // ignora o bloco. Anônimos ainda passam pelo gate (a flag é avaliada com
  // viewerProfileId null → só passa se enabled_globally).
  const socialEnabled = await isFeatureEnabled(
    supabase,
    'catalog_social_enabled',
    viewerProfileId
  );

  // Identifica o creator_id do conteúdo. content_items.creator_id é a chave
  // canônica usada pelas tabelas de follow/comment. Mantemos como `unknown`
  // controlado porque getContentBySlug retorna `data` com o spread completo
  // (e o tipo gerado do Supabase é largo demais pra inferir aqui).
  const creatorProfileId = (data as unknown as { creator_id: string | null }).creator_id;
  const faixa = (data as unknown as { faixa: string | null }).faixa;
  const isExpert = faixa === 'expert';

  const isContentCreator = !!viewerProfileId && viewerProfileId === creatorProfileId;

  // Frame profissional: quando faixa='expert', tenta hidratar dados do doctor
  // (specialty/CRN/tagline/avatar) pra renderizar AuthorRail + badge md.
  let doctorInfo: {
    id: string;
    doctorName: string;
    doctorSlug: string | null;
    specialty: string | null;
    crn: string | null;
    tagline: string | null;
    avatarUrl: string | null;
  } | null = null;

  if (isExpert && creatorProfileId) {
    const { data: doctor } = await supabase
      .from('doctors')
      .select(
        `
        id, public_slug, specialty, crn,
        doctor_settings ( tagline ),
        profiles!inner ( name, avatar_url )
      `
      )
      .eq('profile_id', creatorProfileId)
      .maybeSingle();

    if (doctor) {
      type EmbedProfile = { name: string | null; avatar_url: string | null };
      type EmbedSettings = { tagline: string | null };
      const profile: EmbedProfile | null = Array.isArray(doctor.profiles)
        ? doctor.profiles[0] ?? null
        : (doctor.profiles as EmbedProfile | null);
      const settings: EmbedSettings | null = Array.isArray(doctor.doctor_settings)
        ? doctor.doctor_settings[0] ?? null
        : (doctor.doctor_settings as EmbedSettings | null);

      doctorInfo = {
        id: (doctor as { id: string }).id,
        doctorName: profile?.name ?? 'Profissional',
        doctorSlug: (doctor as { public_slug: string | null }).public_slug,
        specialty: (doctor as { specialty: string | null }).specialty,
        crn: (doctor as { crn: string | null }).crn,
        tagline: settings?.tagline ?? null,
        avatarUrl: profile?.avatar_url ?? null,
      };
    }
  }

  // Atribuição last-touch: setamos cookie quando o conteúdo é atribuível
  // (faixa=expert, doctor identificado). Faixa creator/free não atribui.
  if (isExpert && doctorInfo) {
    await setAttrCookie({
      kind: data.kind as 'recipe' | 'workout' | 'lesson' | 'short',
      id: data.id,
      doctor_id: doctorInfo.id,
      source: hasUtm ? 'utm' : 'cookie',
    });
  }

  let initialComments: CommentItemData[] = [];
  let initialNextCursor: string | null = null;
  let viewerIsFollowingCreator = false;
  let quotaInfo: { remaining: number; resetAt: string } | null = null;

  if (socialEnabled) {
    const list = await listCommentsByContent(supabase, {
      content_id: data.id,
      viewer_profile_id: viewerProfileId,
      limit: COMMENTS_PAGE_SIZE,
    });
    initialComments = list.comments;
    initialNextCursor = list.next_cursor;

    if (viewerProfileId && creatorProfileId) {
      // Apenas uma linha basta — composite PK garante O(1).
      const { data: followRow } = await supabase
        .from('creator_follows')
        .select('follower_profile_id')
        .eq('follower_profile_id', viewerProfileId)
        .eq('followee_profile_id', creatorProfileId)
        .maybeSingle();
      viewerIsFollowingCreator = !!followRow;
    }

    if (viewerProfileId) {
      const quota = await checkCommentQuotaWithClient(supabase, viewerProfileId);
      // Mapeamos pro shape do client (ISO + remaining finito). Infinity vira
      // `null` para o thread interpretar como "sem cota a exibir".
      quotaInfo = Number.isFinite(quota.remaining)
        ? {
            remaining: quota.remaining,
            resetAt: quota.resetAt.toISOString(),
          }
        : null;
    }
  }

  const detail = {
    id: data.id,
    slug: data.slug,
    title: data.title,
    description: data.description,
    cover_url: data.cover_url,
    kind: data.kind as 'recipe' | 'workout',
    creator: (() => {
      const c = data.creator as unknown as { handle: string; rank: string; bio: string | null };
      return { handle: c.handle, rank: c.rank, bio: c.bio };
    })(),
    creator_profile_id: creatorProfileId,
    recipe: data.recipe
      ? {
          meal_type: data.recipe.meal_type,
          prep_min: data.recipe.prep_min,
          servings: data.recipe.servings,
          kcal: data.recipe.kcal,
          protein_g: data.recipe.protein_g,
          carb_g: data.recipe.carb_g,
          fat_g: data.recipe.fat_g,
          diet_flags: data.recipe.diet_flags ?? [],
        }
      : undefined,
    workout: data.workout
      ? {
          muscle_groups: data.workout.muscle_groups ?? [],
          difficulty: data.workout.difficulty,
          equipment: data.workout.equipment,
          duration_min: data.workout.duration_min,
        }
      : undefined,
    ingredients: data.ingredients,
    steps: data.steps,
    exercises: data.exercises,
    tags: data.tags,
  };

  const videoNode =
    isVideo && videoDetails && videoUrl ? (
      <div className="mb-6">
        <VideoPlayer
          videoUrl={videoUrl}
          thumbnailUrl={videoDetails.thumbnail_url ?? data.cover_url}
          title={data.title}
          durationSeconds={videoDetails.duration_seconds}
        />
      </div>
    ) : null;

  const detailNode = (
    <ContentDetail
      data={detail}
      viewerState={viewerState}
      isAuthenticated={!!user}
      viewerProfileId={viewerProfileId}
      socialEnabled={socialEnabled}
      isContentCreator={isContentCreator}
      viewerIsFollowingCreator={viewerIsFollowingCreator}
      initialComments={initialComments}
      initialNextCursor={initialNextCursor}
      quotaInfo={quotaInfo}
    />
  );

  if (!isExpert || !doctorInfo) {
    if (videoNode) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-6">
          {videoNode}
          {detailNode}
        </div>
      );
    }
    return detailNode;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <TrackPostView
        contentKind={data.kind as 'recipe' | 'workout' | 'lesson' | 'short'}
        contentId={data.id}
        doctorId={doctorInfo.id}
      />
      <div className="mb-4">
        <ProfessionalBadge size="md" />
      </div>
      <div className="grid md:grid-cols-[1fr_280px] gap-6">
        <article className="min-w-0">
          {videoNode}
          {detailNode}
        </article>
        <ProfessionalAuthorRail
          doctorName={doctorInfo.doctorName}
          doctorSlug={doctorInfo.doctorSlug}
          specialty={doctorInfo.specialty}
          crn={doctorInfo.crn}
          tagline={doctorInfo.tagline}
          avatarUrl={doctorInfo.avatarUrl}
        />
      </div>
    </div>
  );
}
