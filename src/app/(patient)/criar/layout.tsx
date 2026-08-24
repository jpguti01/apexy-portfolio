import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';

export const dynamic = 'force-dynamic';

export default async function CriarLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  const enabled = await isFeatureEnabled(supabase, 'catalog_enabled', profile?.id ?? null);
  if (!enabled) notFound();
  return <div className="min-h-screen bg-app-bg">{children}</div>;
}
