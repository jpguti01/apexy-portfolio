// src/app/(doctor)/marketplace/insights/page.tsx
import Link from 'next/link';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorFunnel } from '@/lib/marketplace/insights';
import { FunnelStepper } from '@/components/doctor/marketplace/funnel-stepper';
import { InsightsHeatmap } from '@/components/doctor/marketplace/insights-heatmap';
import { ShareDistributionCard } from '@/components/doctor/marketplace/share-distribution-card';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ range?: string }>;
}

const VALID_RANGES = ['7d', '30d', '90d', 'all'] as const;

export default async function InsightsPage({ searchParams }: PageProps) {
  const { profile } = await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.insights_page');
  const sp = await searchParams;
  const rangeRaw = sp.range ?? '30d';
  const range = (VALID_RANGES as readonly string[]).includes(rangeRaw)
    ? (rangeRaw as typeof VALID_RANGES[number])
    : '30d';

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) {
    return (
      <div className="apex-card p-6 text-center text-sm text-text-muted">
        {t('missing_doctor')}
      </div>
    );
  }

  const admin = createAdminClient();
  const funnel = await getDoctorFunnel(admin, doctor.id, range);

  // Heatmap data grouped by day of week and hour.
  const sinceDate = range === 'all'
    ? null
    : new Date(Date.now() - (range === '7d' ? 7 : range === '30d' ? 30 : 90) * 86400_000).toISOString();

  let mpvQuery = admin
    .from('marketplace_post_views')
    .select('viewed_at')
    .eq('doctor_id', doctor.id);
  if (sinceDate) mpvQuery = mpvQuery.gte('viewed_at', sinceDate);
  const { data: viewsRows } = await mpvQuery;

  const heatmap: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const row of viewsRows ?? []) {
    const dt = new Date(row.viewed_at as string);
    const day = dt.getDay();
    const hour = dt.getHours();
    heatmap[day][hour] += 1;
  }
  let shareEventsQuery = admin
    .from('marketplace_share_events')
    .select('channel')
    .eq('doctor_id', doctor.id);
  if (sinceDate) shareEventsQuery = shareEventsQuery.gte('created_at', sinceDate);
  const { data: shareEvents } = await shareEventsQuery;

  const distribution = (shareEvents ?? []).reduce<Record<string, number>>((acc, e) => {
    const ch = (e as { channel: string }).channel;
    acc[ch] = (acc[ch] ?? 0) + 1;
    return acc;
  }, {});
  const distributionArray = Object.entries(distribution)
    .map(([channel, count]) => ({ channel, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-4">
      <nav className="flex gap-1" aria-label={t('range_aria')}>
        {VALID_RANGES.map((r) => (
          <Link
            key={r}
            href={`/marketplace/insights?range=${r}`}
            className={`px-3 py-1 rounded-full text-xs ${
              range === r
                ? 'bg-brand-primary-soft-15 text-brand-primary font-medium'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {r === 'all' ? t('all') : r}
          </Link>
        ))}
      </nav>

      <FunnelStepper funnel={funnel} />

      <InsightsHeatmap data={heatmap} />

      <ShareDistributionCard data={distributionArray} />

      {funnel.profile_views === 0 && (
        <p className="text-xs text-text-muted text-center py-6">
          {t('empty')}
        </p>
      )}
    </div>
  );
}
