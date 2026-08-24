import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { effectiveTier } from '@/lib/tiers';
import { SaveProvider } from './_components/save-provider';
import { SaveIndicator } from './_components/save-indicator';
import { SettingsHero } from './_components/settings-hero';
import { SettingsSidebar } from './_components/settings-sidebar';
import { PublicPreviewProvider, type PublicPreviewState } from './_components/public-preview-provider';
import { PreferenciasShellGate } from './_components/shell-gate';
import { computeLevel, type CompletenessInput } from '@/lib/rewards/completion-criteria';

export default async function PreferenciasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, specialty, public_slug, is_listed_in_marketplace, public_city, payout_pix_key, subscription_tier, subscription_expires_at')
    .eq('profile_id', profile.id)
    .maybeSingle();

  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select('bio, tagline, formation, photo_url, cover_image_url, cover_position_y, years_experience, instagram_handle, price_primeira_consulta')
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null };

  let tagCount = 0;
  let reviewCount = 0;
  let publicBookings = 0;
  if (doctor?.id) {
    const [{ count: tags }, { count: reviews }, { count: bookings }] = await Promise.all([
      admin.from('doctor_tags').select('*', { count: 'exact', head: true }).eq('doctor_id', doctor.id),
      admin.from('doctor_reviews').select('*', { count: 'exact', head: true }).eq('doctor_id', doctor.id).eq('status', 'published'),
      admin
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('doctor_id', doctor.id)
        .eq('acquisition_source', 'marketplace'),
    ]);
    tagCount = tags ?? 0;
    reviewCount = reviews ?? 0;
    publicBookings = bookings ?? 0;
  }

  const tier = profile.role === 'admin'
    ? 'master' as const
    : effectiveTier(
        (doctor?.subscription_tier as 'free' | 'pro' | 'master' | null) ?? null,
        doctor?.subscription_expires_at ?? null,
      );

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

  const previewInitial: PublicPreviewState = {
    name: profile.name,
    photoUrl: settings?.photo_url ?? null,
    coverImageUrl: settings?.cover_image_url ?? null,
    coverPositionY: settings?.cover_position_y ?? 50,
    tagline: settings?.tagline ?? null,
    bio: settings?.bio ?? null,
    city: doctor?.public_city ?? null,
    yearsExperience: settings?.years_experience ?? null,
    publicSlug: doctor?.public_slug ?? null,
    isListedInMarketplace: doctor?.is_listed_in_marketplace ?? false,
    pricePrimeiraConsulta: settings?.price_primeira_consulta ?? null,
    tagSlugs: [],
  };

  return (
    <SaveProvider>
      <PublicPreviewProvider initial={previewInitial}>
        <PreferenciasShellGate
          hero={
            <SettingsHero
              name={profile.name}
              tagline={settings?.tagline ?? null}
              photoUrl={settings?.photo_url ?? null}
              coverImageUrl={settings?.cover_image_url ?? null}
              coverPositionY={settings?.cover_position_y ?? 50}
              tier={tier}
              city={doctor?.public_city ?? null}
              yearsExperience={settings?.years_experience ?? null}
              instagramHandle={settings?.instagram_handle ?? null}
              publicSlug={doctor?.public_slug ?? null}
              isListedInMarketplace={doctor?.is_listed_in_marketplace ?? false}
              completeness={completeness}
            />
          }
          sidebar={<SettingsSidebar tier={tier} />}
          saveIndicator={<SaveIndicator />}
        >
          {children}
        </PreferenciasShellGate>
      </PublicPreviewProvider>
    </SaveProvider>
  );
}
