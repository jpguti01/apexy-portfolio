import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { PublicPreview } from '../../_components/public-preview';
import { PublicPreviewSticky } from '../../_components/public-preview-sticky';
import { MarketplaceForm } from './_form';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, public_slug, is_listed_in_marketplace, public_city, public_consultation_mode')
    .eq('profile_id', profile.id)
    .maybeSingle();
  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select('bio, photo_url, price_primeira_consulta')
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null };

  const hasMinProfile = !!(settings?.bio && settings?.photo_url && settings?.price_primeira_consulta);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
      <div className="min-w-0">
        <PublicPreviewSticky />
        <SectionFrame
          title="Marketplace"
          subtitle="Como você aparece em /nutricionistas"
        >
          <MarketplaceForm
            initial={{
              public_slug: doctor?.public_slug ?? null,
              is_listed_in_marketplace: doctor?.is_listed_in_marketplace ?? false,
              public_city: doctor?.public_city ?? null,
              public_consultation_mode: (doctor?.public_consultation_mode ?? 'online') as 'online' | 'presencial' | 'both',
              has_min_profile: hasMinProfile,
            }}
          />
        </SectionFrame>
      </div>
      <PublicPreview />
    </div>
  );
}
