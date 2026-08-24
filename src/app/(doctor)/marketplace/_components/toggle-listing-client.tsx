'use client';
import { VitrineChip } from './vitrine-chip';

export function ToggleListingClient({
  publicSlug,
  initialListed,
}: {
  publicSlug: string | null;
  initialListed: boolean;
}) {
  const onToggle = async (listed: boolean) => {
    const res = await fetch('/api/marketplace/toggle-listing', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ listed }),
    });
    if (!res.ok) throw new Error('toggle_failed');
  };

  return <VitrineChip publicSlug={publicSlug} isListed={initialListed} onToggleListed={onToggle} />;
}
