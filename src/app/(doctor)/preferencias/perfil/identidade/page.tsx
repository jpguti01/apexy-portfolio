import { createAdminClient, createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { PublicPreview } from '../../_components/public-preview';
import { PublicPreviewSticky } from '../../_components/public-preview-sticky';
import { IdentidadeForm } from './_form';
import { BrandColorPicker } from '@/components/doctor/preferencias/brand-color-picker';
import { computeLevel, type CompletenessInput } from '@/lib/rewards/completion-criteria';
import { CompletenessTrail } from '../../_components/completeness-trail';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const admin = createAdminClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: fullProfile } = await supabase
    .from('profiles')
    .select('name, phone')
    .eq('id', profile.id)
    .single();
  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, crn, specialty, public_slug, is_listed_in_marketplace, payout_pix_key')
    .eq('profile_id', profile.id)
    .maybeSingle();
  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select('bio, tagline, formation, photo_url, cover_image_url, years_experience, instagram_handle, price_primeira_consulta, accent_color')
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null };

  let tagCount = 0;
  let reviewCount = 0;
  let publicBookings = 0;
  let credentialLock = {
    locked: Boolean(doctor?.crn),
    status: doctor?.crn ? 'locked' : null,
    type: null as string | null,
    number: doctor?.crn ?? null,
    issuing_body: null as string | null,
  };
  if (doctor?.id) {
    const [{ count: tags }, { count: reviews }, { count: bookings }, credentialResult] = await Promise.all([
      admin.from('doctor_tags').select('*', { count: 'exact', head: true }).eq('doctor_id', doctor.id),
      admin.from('doctor_reviews').select('*', { count: 'exact', head: true }).eq('doctor_id', doctor.id).eq('status', 'published'),
      admin
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('doctor_id', doctor.id)
        .eq('acquisition_source', 'marketplace'),
      supabase
        .from('professional_credentials')
        .select('credential_type, credential_number, issuing_body, verification_status')
        .eq('doctor_id', doctor.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    tagCount = tags ?? 0;
    reviewCount = reviews ?? 0;
    publicBookings = bookings ?? 0;
    if (credentialResult.data) {
      credentialLock = {
        locked: true,
        status: credentialResult.data.verification_status ?? 'pending',
        type: credentialResult.data.credential_type ?? null,
        number: credentialResult.data.credential_number ?? doctor.crn ?? null,
        issuing_body: credentialResult.data.issuing_body ?? null,
      };
    }
  }

  const completenessInput: CompletenessInput = {
    photo_url: settings?.photo_url ?? null,
    cover_image_url: settings?.cover_image_url ?? null,
    bio: settings?.bio ?? null,
    formation: settings?.formation ?? null,
    tagline: settings?.tagline ?? null,
    years_experience: settings?.years_experience ?? null,
    tag_count: tagCount,
    public_slug: doctor?.public_slug ?? null,
    is_listed_in_marketplace: doctor?.is_listed_in_marketplace ?? false,
    price_primeira_consulta: settings?.price_primeira_consulta ?? null,
    payout_pix_key: doctor?.payout_pix_key ?? null,
    instagram_handle: settings?.instagram_handle ?? null,
    review_count: reviewCount,
    public_bookings: publicBookings,
  };
  const completeness = computeLevel(completenessInput);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
      <div className="min-w-0">
        <PublicPreviewSticky />
        <SectionFrame
          id="editar-identidade"
          title="Identidade & público"
          subtitle="Como você aparece no sistema e no marketplace"
        >
          <IdentidadeForm
            initial={{
              name: fullProfile?.name ?? profile.name,
              email: user?.email ?? '',
              phone: fullProfile?.phone ?? null,
              specialty: doctor?.specialty ?? null,
              crn: doctor?.crn ?? null,
              tagline: settings?.tagline ?? null,
              bio: settings?.bio ?? null,
              formation: settings?.formation ?? null,
              years_experience: settings?.years_experience ?? null,
              instagram_handle: settings?.instagram_handle ?? null,
              credential_lock: credentialLock,
            }}
          />

          {doctor?.id && (
            <section className="bg-surface rounded-card border border-[var(--color-border)] p-6">
              <header className="mb-4">
                <h3 className="heading-card text-base">Marca visual</h3>
                <p className="meta mt-0.5">Cor de destaque usada nos PDFs branded enviados ao paciente.</p>
              </header>
              <BrandColorPicker
                doctorId={doctor.id}
                initialColor={settings?.accent_color ?? null}
              />
            </section>
          )}

          <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
            <h3 className="heading-card text-sm mb-3">Sua trilha de completude</h3>
            <CompletenessTrail variant="expanded" result={completeness} />
          </div>
        </SectionFrame>
      </div>
      <PublicPreview />
    </div>
  );
}
