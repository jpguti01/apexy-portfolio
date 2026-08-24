import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { listOwnPlans } from '@/lib/marketplace/plans';
import { listOwnFaqs } from '@/lib/marketplace/faqs';
import { ApproachEditor } from './_components/approach-editor';
import { PlansManager } from './_components/plans-manager';
import { FaqsManager } from './_components/faqs-manager';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

export default async function PaginaPublicaPage() {
  const { profile } = await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.public_page');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, public_slug')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!doctor) {
    return <p className="text-sm text-text-muted">{t('missing_doctor')}</p>;
  }

  const { data: settings } = await supabase
    .from('doctor_settings')
    .select('approach')
    .eq('doctor_id', doctor.id)
    .maybeSingle();

  const [plans, faqs] = await Promise.all([
    listOwnPlans(supabase, doctor.id),
    listOwnFaqs(supabase, doctor.id),
  ]);

  return (
    <div className="space-y-6">
      <ApproachEditor initial={settings?.approach ?? ''} />
      <PlansManager initial={plans} />
      <FaqsManager initial={faqs} />
    </div>
  );
}
