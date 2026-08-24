import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { listDoctorLeads } from '@/lib/marketplace/matchmaking';
import { listDoctorPendingLeads } from '@/lib/marketplace/tbyb';
import { RecentLeadsCard } from '@/components/doctor/marketplace/recent-leads-card';
import { SessionStatus } from '@/components/tbyb/session-status';

export const dynamic = 'force-dynamic';

function relativeDate(
  iso: string,
  t: (key: string, values?: Record<string, number | string>) => string,
): string {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86400_000);
  if (days < 1) return t('today');
  if (days === 1) return t('yesterday');
  if (days < 7) return t('days_ago', { count: days });
  return t('weeks_ago', { count: Math.floor(days / 7) });
}

export default async function LeadsPage() {
  const t = await getTranslations('doctor.marketplace.leads_page');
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
  const [leads, matchedLeads] = await Promise.all([
    listDoctorPendingLeads(admin, doctor.id),
    listDoctorLeads(admin, doctor.id, { limit: 8, sinceDays: 30 }),
  ]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('title')}</h2>
          <p className="text-xs text-text-muted mt-1">
            {t('subtitle')}
          </p>
        </div>
        <Link href="/marketplace/insights" className="apex-cta-pill">
          {t('view_conversion')}
        </Link>
      </header>

      {matchedLeads.length > 0 && <RecentLeadsCard leads={matchedLeads} />}

      <section>
        <h3 className="text-sm font-semibold">{t('review_title')}</h3>
        <p className="text-xs text-text-muted mt-1">
          {t('review_subtitle')}
        </p>
      </section>

      {leads.length === 0 ? (
        <div className="apex-card p-6 text-center text-sm text-text-muted">
          {t('empty')}
        </div>
      ) : (
        <div className="space-y-2">
          {leads.map((lead) => (
            <Link
              key={lead.session_id}
              href={`/marketplace/leads/${lead.session_id}`}
              className="apex-card p-4 block hover:border-brand-primary-soft-40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="text-sm font-medium">
                  {lead.patient_first_name ?? t('anonymous')}
                </p>
                <SessionStatus status={lead.status} />
              </div>
              {lead.goal && <p className="text-xs text-text-muted line-clamp-2">{lead.goal}</p>}
              <div className="flex items-center gap-3 text-[10px] text-text-muted/70 mt-2">
                <span>
                  {t('messages_count', { count: lead.message_count })}
                </span>
                <span>{relativeDate(lead.started_at, t)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
