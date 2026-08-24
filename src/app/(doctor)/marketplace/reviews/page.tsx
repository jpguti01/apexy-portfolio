import { getTranslations } from 'next-intl/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getTrustMetrics } from '@/lib/marketplace/trust';
import { TrustSummary } from '@/components/marketplace/trust-summary';
import { RecentReviewsListClient } from './_components/list-client';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage() {
  const t = await getTranslations('doctor.marketplace.reviews_page');
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!doctor) {
    return <p className="text-sm text-text-muted">{t('missing_doctor')}</p>;
  }

  const admin = createAdminClient();
  const [metrics, reviewsRes] = await Promise.all([
    getTrustMetrics(admin, doctor.id),
    admin
      .from('doctor_reviews')
      .select('id, display_name, stars, comment, created_at, reply_text, reply_created_at, status')
      .eq('doctor_id', doctor.id)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const reviews = (reviewsRes.data ?? []) as Array<{
    id: string;
    display_name: string;
    stars: number;
    comment: string | null;
    created_at: string;
    reply_text: string | null;
    reply_created_at: string | null;
    status: string;
  }>;

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-lg font-semibold">{t('title')}</h2>
        <p className="text-xs text-text-muted mt-1">
          {t('subtitle')}
        </p>
      </header>

      <TrustSummary metrics={metrics} />

      <RecentReviewsListClient reviews={reviews} />
    </div>
  );
}
