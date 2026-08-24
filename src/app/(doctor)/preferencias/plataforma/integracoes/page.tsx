import { Info } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { IntegrationsHub } from './_hub';

export default async function Page() {
  const t = await getTranslations('doctor.settings.integrations');
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, public_slug')
    .eq('profile_id', profile.id)
    .maybeSingle();

  const doctorId = doctor?.id ?? null;
  const isAdminWithoutDoctorRow = profile.role === 'admin' && !doctorId;

  if (isAdminWithoutDoctorRow) {
    return (
      <SectionFrame
        title={t('page.title')}
        subtitle={t('page.subtitle_short')}
      >
        <section className="bg-surface border border-[var(--color-border)] rounded-card p-6">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
              <Info size={16} className="text-text-primary" />
            </div>
            <div>
              <h3 className="heading-card text-base">{t('admin.title')}</h3>
              <p className="meta mt-1">
                {t('admin.body')}
              </p>
            </div>
          </div>
        </section>
      </SectionFrame>
    );
  }

  const [settingsRes, tokensRes, webhooksRes] = await Promise.all([
    doctorId
      ? supabase
          .from('doctor_settings')
          .select('meta_pixel_id, ga4_measurement_id, tiktok_pixel_id, ical_feed_token')
          .eq('doctor_id', doctorId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    doctorId
      ? supabase
          .from('api_tokens')
          .select('id, name, prefix, scopes, last_used_at, created_at')
          .eq('doctor_id', doctorId)
          .is('revoked_at', null)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    doctorId
      ? supabase
          .from('webhook_subscriptions')
          .select('id, url, events, active, last_delivery_at, last_delivery_status, created_at')
          .eq('doctor_id', doctorId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apexy.app';
  const whatsappInstance =
    process.env.EVOLUTION_INSTANCE_NAME ?? process.env.EVOLUTION_INSTANCE ?? null;
  const whatsappConfigured = Boolean(
    process.env.EVOLUTION_API_URL &&
      process.env.EVOLUTION_API_KEY &&
      whatsappInstance,
  );

  return (
    <SectionFrame
      title={t('page.title')}
      subtitle={t('page.subtitle')}
    >
      <IntegrationsHub
        siteUrl={siteUrl}
        publicSlug={doctor?.public_slug ?? null}
        pixels={{
          meta: settingsRes.data?.meta_pixel_id ?? null,
          ga4: settingsRes.data?.ga4_measurement_id ?? null,
          tiktok: settingsRes.data?.tiktok_pixel_id ?? null,
        }}
        icalToken={settingsRes.data?.ical_feed_token ?? null}
        tokens={tokensRes.data ?? []}
        webhooks={webhooksRes.data ?? []}
        whatsapp={{
          configured: whatsappConfigured,
          instanceName: whatsappInstance,
        }}
      />
    </SectionFrame>
  );
}
