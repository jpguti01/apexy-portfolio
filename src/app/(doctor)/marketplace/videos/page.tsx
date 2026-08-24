import { requirePortal } from '@/lib/auth/require';
import { createClient } from '@/lib/supabase/server';
import { listMarketplaceVideoFeed } from '@/lib/marketplace/video-feed';
import { VerticalVideoFeed } from '@/components/marketplace/vertical-video-feed';

export const dynamic = 'force-dynamic';

export default async function MarketplaceVideosPage() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const items = await listMarketplaceVideoFeed(supabase, {
    limit: 24,
    viewerProfileId: profile.id,
  });

  return (
    <VerticalVideoFeed
      items={items}
      surface="doctor"
      viewerLoggedIn
    />
  );
}
