import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Star,
  Utensils,
  Dumbbell,
  Film,
  type LucideIcon,
} from 'lucide-react';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { listDoctorLeads, type DoctorLeadInfo } from '@/lib/marketplace/matchmaking';
import { RecentLeadsCard } from '@/components/doctor/marketplace/recent-leads-card';
import { MacroLeadWidget } from '@/components/marketplace/macro-lead-widget';
import { getDoctorFunnel, type DoctorFunnel } from '@/lib/marketplace/insights';
import {
  computePresenceScore,
  type PresenceScore,
  type PresenceSignal,
} from '@/lib/marketplace/presence-engine';
import type { RecentReviewItem } from '@/components/doctor/dashboard/recent-reviews-card';
import { PublicationAssistant, type MarketplaceTopicSuggestion } from './_components/publication-assistant';
import { ReviewReplyShortcuts } from './_components/review-reply-shortcuts';

export const dynamic = 'force-dynamic';

type ContentCount = {
  label: string;
  value: number;
  href: string;
  icon: LucideIcon;
  tone: string;
};

type PresenceProgressCopy = {
  eyebrow: string;
  title: string;
  body: string;
  viewProfile: string;
  adjust: string;
  nextAction: string | null;
};

type VitrineSnapshotCopy = {
  eyebrow: string;
  listedTitle: string;
  readyTitle: string;
  contentLabel: string;
  reviewsLabel: string;
  openPublic: string;
  reviews: string;
};

type FunnelSnapshotCopy = {
  eyebrow: string;
  title: string;
  views: string;
  conversion: string;
  bookings: string;
  paid: string;
  openAnalysis: string;
};

type EmptyLeadsCopy = {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
};

type GrowthEngineCopy = {
  eyebrow: string;
  title: string;
  rows: string[];
};

export default async function MarketplaceOverviewPage() {
  const t = await getTranslations('doctor.marketplace');
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) {
    return (
      <div className="apex-card p-6 text-sm text-text-muted">
        {t('overview.missing_doctor')}
      </div>
    );
  }

  const admin = createAdminClient();
  const [
    { data: rRows },
    { count: reviewCount },
    { data: settings },
    { data: doctorMkt },
    { data: lastPost },
    { count: blogCount },
    { count: portfolioCount },
    { count: recipeCount },
    { count: workoutCount },
    { count: videoCount },
    leads,
    funnel,
  ] = await Promise.all([
    admin
      .from('doctor_reviews')
      .select('id, display_name, stars, comment, created_at, reply_text, reply_created_at')
      .eq('doctor_id', doctor.id)
      .order('created_at', { ascending: false })
      .limit(4),
    admin
      .from('doctor_reviews')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctor.id),
    admin
      .from('doctor_settings')
      .select('bio, tagline, price_primeira_consulta')
      .eq('doctor_id', doctor.id)
      .maybeSingle(),
    admin
      .from('doctors')
      .select('public_slug, is_listed_in_marketplace, payout_pix_key')
      .eq('id', doctor.id)
      .maybeSingle(),
    admin
      .from('doctor_blog_posts')
      .select('published_at')
      .eq('doctor_id', doctor.id)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from('doctor_blog_posts')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctor.id)
      .eq('status', 'published'),
    admin
      .from('doctor_portfolio')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctor.id)
      .eq('status', 'published'),
    admin
      .from('content_items')
      .select('id', { count: 'exact', head: true })
      .eq('creator_id', profile.id)
      .eq('kind', 'recipe')
      .eq('faixa', 'expert')
      .eq('status', 'published'),
    admin
      .from('content_items')
      .select('id', { count: 'exact', head: true })
      .eq('creator_id', profile.id)
      .eq('kind', 'workout')
      .eq('faixa', 'expert')
      .eq('status', 'published'),
    admin
      .from('content_items')
      .select('id', { count: 'exact', head: true })
      .eq('creator_id', profile.id)
      .in('kind', ['lesson', 'short'])
      .eq('faixa', 'expert')
      .eq('status', 'published'),
    listDoctorLeads(admin, doctor.id, { limit: 5, sinceDays: 30 }),
    getDoctorFunnel(admin, doctor.id, '30d'),
  ]);

  const recentReviews = (rRows ?? []) as RecentReviewItem[];
  const publicSlug = doctorMkt?.public_slug ?? null;
  const isListed = doctorMkt?.is_listed_in_marketplace ?? false;
  const publicProfileHref = publicSlug ? `/nutricionistas/${publicSlug}` : null;
  const totalContent = (blogCount ?? 0) + (portfolioCount ?? 0) + (recipeCount ?? 0) + (workoutCount ?? 0) + (videoCount ?? 0);
  const lastPostMs = lastPost?.published_at ? new Date(lastPost.published_at).getTime() : null;
  const daysSinceLastPost = lastPostMs ? Math.floor((Date.now() - lastPostMs) / 86400_000) : null;
  const topicSuggestions: MarketplaceTopicSuggestion[] = [
    {
      id: 'breakfast-hypertrophy',
      kind: 'recipe',
      source: t('overview.suggestions.breakfast.source'),
      title: t('overview.suggestions.breakfast.title'),
      description: t('overview.suggestions.breakfast.description'),
      angle: t('overview.suggestions.breakfast.angle'),
    },
    {
      id: 'case-adherence',
      kind: 'case',
      source: t('overview.suggestions.case.source'),
      title: t('overview.suggestions.case.title'),
      description: t('overview.suggestions.case.description'),
      angle: t('overview.suggestions.case.angle'),
    },
    {
      id: 'video-plate',
      kind: 'video',
      source: t('overview.suggestions.video.source'),
      title: t('overview.suggestions.video.title'),
      description: t('overview.suggestions.video.description'),
      angle: t('overview.suggestions.video.angle'),
    },
  ];

  const presenceSignals: PresenceSignal[] = [
    {
      id: 'published-profile',
      label: t('overview.signals.published_profile.label'),
      detail: publicSlug && isListed
        ? t('overview.signals.published_profile.detail_done')
        : t('overview.signals.published_profile.detail_missing'),
      done: !!publicSlug && isListed,
      weight: 2,
      href: '/preferencias/perfil/marketplace',
    },
    {
      id: 'positioning',
      label: t('overview.signals.positioning.label'),
      detail: t('overview.signals.positioning.detail', { count: settings?.bio?.length ?? 0 }),
      done: (settings?.bio?.length ?? 0) >= 200 && !!settings?.tagline,
      href: '/preferencias/perfil/identidade#bio',
    },
    {
      id: 'content-engine',
      label: t('overview.signals.content_engine.label'),
      detail: t('overview.signals.content_engine.detail', { count: totalContent }),
      done: totalContent > 0,
      href: '/marketplace/conteudo',
    },
    {
      id: 'social-proof',
      label: t('overview.signals.social_proof.label'),
      detail: t('overview.signals.social_proof.detail', { count: reviewCount ?? 0 }),
      done: (reviewCount ?? 0) >= 5,
      href: '/marketplace/reviews',
    },
    {
      id: 'checkout-ready',
      label: t('overview.signals.checkout_ready.label'),
      detail: settings?.price_primeira_consulta && doctorMkt?.payout_pix_key
        ? t('overview.signals.checkout_ready.detail_done')
        : t('overview.signals.checkout_ready.detail_missing'),
      done: Number(settings?.price_primeira_consulta ?? 0) > 0 && !!doctorMkt?.payout_pix_key,
      weight: 2,
      href: '/preferencias/negocio/recebimentos',
    },
    {
      id: 'lead-magnet',
      label: t('overview.signals.lead_magnet.label'),
      detail: publicSlug && isListed
        ? t('overview.signals.lead_magnet.detail_done')
        : t('overview.signals.lead_magnet.detail_missing'),
      done: !!publicSlug && isListed,
      href: publicProfileHref ?? '/marketplace/pagina-publica',
    },
  ];
  const presence = computePresenceScore(presenceSignals);
  const nextPresenceAction = presence.missing[0];
  const presenceCopy: PresenceProgressCopy = {
    eyebrow: t('overview.presence.eyebrow'),
    title: t('overview.presence.title', { percent: presence.percent }),
    body: daysSinceLastPost === null
      ? t('overview.presence.start')
      : t('overview.presence.last_post', { days: daysSinceLastPost }),
    viewProfile: t('overview.presence.view_profile'),
    adjust: t('overview.presence.adjust'),
    nextAction: nextPresenceAction
      ? t('overview.presence.next_action')
      : null,
  };

  const contentCounts: ContentCount[] = [
    { label: t('overview.content_counts.articles'), value: blogCount ?? 0, href: '/marketplace/conteudo', icon: FileText, tone: 'text-brand-primary' },
    { label: t('overview.content_counts.cases'), value: portfolioCount ?? 0, href: '/marketplace/conteudo?tab=portfolio', icon: ImageIcon, tone: 'text-fuchsia-300' },
    { label: t('overview.content_counts.recipes'), value: recipeCount ?? 0, href: '/marketplace/conteudo?tab=receitas', icon: Utensils, tone: 'text-emerald-300' },
    { label: t('overview.content_counts.workouts'), value: workoutCount ?? 0, href: '/marketplace/conteudo?tab=treinos', icon: Dumbbell, tone: 'text-orange-300' },
    { label: t('overview.content_counts.videos'), value: videoCount ?? 0, href: '/marketplace/conteudo?tab=videos', icon: Film, tone: 'text-sky-300' },
  ];
  const vitrineCopy: VitrineSnapshotCopy = {
    eyebrow: t('overview.snapshot.eyebrow'),
    listedTitle: t('overview.snapshot.listed_title'),
    readyTitle: t('overview.snapshot.ready_title'),
    contentLabel: t('overview.snapshot.content_label'),
    reviewsLabel: t('overview.snapshot.reviews_label'),
    openPublic: t('overview.snapshot.open_public'),
    reviews: t('overview.snapshot.reviews'),
  };
  const funnelCopy: FunnelSnapshotCopy = {
    eyebrow: t('overview.funnel.eyebrow'),
    title: t('overview.funnel.title'),
    views: t('overview.funnel.views'),
    conversion: t('overview.funnel.conversion'),
    bookings: t('overview.funnel.bookings'),
    paid: t('overview.funnel.paid'),
    openAnalysis: t('overview.funnel.open_analysis'),
  };
  const emptyLeadsCopy: EmptyLeadsCopy = {
    eyebrow: t('overview.empty_leads.eyebrow'),
    title: t('overview.empty_leads.title'),
    body: t('overview.empty_leads.body'),
    cta: t('overview.empty_leads.cta'),
  };
  const growthCopy: GrowthEngineCopy = {
    eyebrow: t('overview.growth.eyebrow'),
    title: t('overview.growth.title'),
    rows: [
      t('overview.growth.rows.checkout'),
      t('overview.growth.rows.club'),
      t('overview.growth.rows.content'),
    ],
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]">
        <PresenceProgress presence={presence} publicProfileHref={publicProfileHref} copy={presenceCopy} />
        <MacroLeadWidget doctorId={doctor.id} doctorName={profile.name ?? 'Marina'} mode="preview" />
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">{t('overview.sections.content_eyebrow')}</p>
          <h2 className="font-syne text-2xl font-extrabold text-text-primary">{t('overview.sections.content_title')}</h2>
        </div>
        <PublicationAssistant suggestions={topicSuggestions} />
        <div className="grid gap-3 md:grid-cols-5">
          {contentCounts.map((item) => (
            <ContentStatCard key={item.label} item={item} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <VitrineSnapshot
          publicProfileHref={publicProfileHref}
          isListed={isListed}
          reviewCount={reviewCount ?? 0}
          totalContent={totalContent}
          copy={vitrineCopy}
        />
        <FunnelSnapshot funnel={funnel} copy={funnelCopy} />
        {leads.length > 0 ? <RecentLeadsCard leads={leads as DoctorLeadInfo[]} /> : <EmptyLeadsCard copy={emptyLeadsCopy} />}
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <GrowthEngineCard copy={growthCopy} />
        <ReviewReplyShortcuts reviews={recentReviews} />
      </section>
    </div>
  );
}

function PresenceProgress({
  presence,
  publicProfileHref,
  copy,
}: {
  presence: PresenceScore;
  publicProfileHref: string | null;
  copy: PresenceProgressCopy;
}) {
  const next = presence.missing[0];

  return (
    <section className="apex-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
            <ShieldCheck size={13} /> {copy.eyebrow}
          </p>
          <h2 className="mt-3 font-syne text-3xl font-extrabold text-text-primary">
            {copy.title}
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            {copy.body}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {publicProfileHref && (
            <Link href={publicProfileHref} className="apex-cta-pill">
              <Eye size={14} /> {copy.viewProfile}
            </Link>
          )}
          <Link href="/marketplace/pagina-publica" className="apex-cta-pill apex-cta-pill-primary">
            {copy.adjust} <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-brand-primary transition-[width] duration-500 ease-out"
          style={{ width: `${presence.percent}%` }}
        />
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-3">
        {[...presence.completed, ...presence.missing].map((signal) => (
          <Link
            key={signal.id}
            href={signal.href ?? '/marketplace'}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-primary/45"
          >
            <div className="flex items-center gap-2">
              {signal.done ? (
                <CheckCircle2 size={14} className="text-brand-primary" />
              ) : (
                <span className="size-3 rounded-full border border-text-muted" aria-hidden />
              )}
              <p className="text-xs font-semibold text-text-primary">{signal.label}</p>
            </div>
            <p className="mt-1 text-[11px] text-text-muted">{signal.detail}</p>
          </Link>
        ))}
      </div>

      {next && (
        <p className="mt-4 text-xs text-text-muted">
          {copy.nextAction}{' '}
          <Link href={next.href ?? '/marketplace'} className="font-semibold text-brand-primary underline">
            {next.label}
          </Link>
        </p>
      )}
    </section>
  );
}

function ContentStatCard({ item }: { item: ContentCount }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className="apex-card p-4 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-primary-soft-40"
    >
      <Icon size={18} className={item.tone} />
      <p className="mt-4 text-[10px] uppercase tracking-[0.16em] text-text-muted">{item.label}</p>
      <p className="font-syne text-3xl font-extrabold text-text-primary">{item.value}</p>
    </Link>
  );
}

function VitrineSnapshot({
  publicProfileHref,
  isListed,
  reviewCount,
  totalContent,
  copy,
}: {
  publicProfileHref: string | null;
  isListed: boolean;
  reviewCount: number;
  totalContent: number;
  copy: VitrineSnapshotCopy;
}) {
  return (
    <section className="apex-card p-5 space-y-4">
      <div>
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
          <BadgeCheck size={12} /> {copy.eyebrow}
        </p>
        <h2 className="mt-2 font-syne text-xl font-extrabold text-text-primary">
          {isListed ? copy.listedTitle : copy.readyTitle}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Metric label={copy.contentLabel} value={totalContent} icon={Sparkles} />
        <Metric label={copy.reviewsLabel} value={reviewCount} icon={Star} />
      </div>
      <div className="flex flex-wrap gap-2">
        {publicProfileHref && (
          <Link href={publicProfileHref} className="apex-cta-pill">
            {copy.openPublic}
          </Link>
        )}
        <Link href="/marketplace/reviews" className="apex-cta-pill">
          {copy.reviews}
        </Link>
      </div>
    </section>
  );
}

function FunnelSnapshot({ funnel, copy }: { funnel: DoctorFunnel; copy: FunnelSnapshotCopy }) {
  const conversion = funnel.profile_views > 0
    ? Math.round((funnel.bookings_confirmed / funnel.profile_views) * 1000) / 10
    : 0;

  return (
    <section className="apex-card p-5 space-y-4">
      <div>
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
          <BarChart3 size={12} /> {copy.eyebrow}
        </p>
        <h2 className="mt-2 font-syne text-xl font-extrabold text-text-primary">{copy.title}</h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Metric label={copy.views} value={funnel.profile_views} icon={Eye} />
        <Metric label={copy.conversion} value={`${conversion}%`} icon={MousePointerClick} />
        <Metric label={copy.bookings} value={funnel.bookings_initiated} icon={CalendarCheck} />
        <Metric label={copy.paid} value={funnel.bookings_confirmed} icon={CreditCard} />
      </div>
      <Link href="/marketplace/insights" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary underline">
        {copy.openAnalysis} <ArrowRight size={12} />
      </Link>
    </section>
  );
}

function EmptyLeadsCard({ copy }: { copy: EmptyLeadsCopy }) {
  return (
    <section className="apex-card p-5 space-y-3">
      <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
        <MessageCircle size={12} /> {copy.eyebrow}
      </p>
      <h2 className="font-syne text-xl font-extrabold text-text-primary">{copy.title}</h2>
      <p className="text-sm text-text-muted">
        {copy.body}
      </p>
      <Link href="/marketplace/leads" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary underline">
        {copy.cta} <ArrowRight size={12} />
      </Link>
    </section>
  );
}

function GrowthEngineCard({ copy }: { copy: GrowthEngineCopy }) {
  return (
    <section className="apex-card p-5">
      <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-brand-primary font-bold">
        <Sparkles size={12} /> {copy.eyebrow}
      </p>
      <h2 className="mt-2 font-syne text-xl font-extrabold text-text-primary">{copy.title}</h2>
      <div className="mt-4 space-y-2">
        {copy.rows.map((row) => (
          <div key={row} className="flex gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3">
            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-primary" />
            <p className="text-xs leading-relaxed text-text-muted">{row}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Metric({ label, value, icon: Icon }: { label: string; value: string | number; icon: LucideIcon }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-control)] p-3">
      <Icon size={14} className="text-brand-primary" />
      <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-text-muted">{label}</p>
      <p className="font-syne text-xl font-extrabold text-text-primary">{value}</p>
    </div>
  );
}
