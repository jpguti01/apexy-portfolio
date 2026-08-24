import { createClient } from '@/lib/supabase/server';
import { listMarketplaceVideoFeed } from '@/lib/marketplace/video-feed';
import { VerticalVideoFeed } from '@/components/marketplace/vertical-video-feed';
import { FounderPioneerBanner } from '@/components/catalog/founder-pioneer-banner';
import { getFounderPioneerStatus } from '@/lib/catalog/pioneer';

export const dynamic = 'force-dynamic';

export default async function CatalogVideosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileId: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    profileId = profile?.id ?? null;
  }

  const [items, pioneerStatus] = await Promise.all([
    listMarketplaceVideoFeed(supabase, {
      limit: 24,
      viewerProfileId: profileId,
    }),
    getFounderPioneerStatus(supabase, profileId),
  ]);

  return (
    <div className="space-y-4 px-4 py-4">
      <FounderPioneerBanner status={pioneerStatus} compact />
      <VerticalVideoFeed
        items={items}
        surface="patient"
        viewerLoggedIn={Boolean(user)}
      />
    </div>
  );
}
