import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { CategoryTabs } from '@/components/catalog/CategoryTabs';
import { SearchBar } from '@/components/catalog/SearchBar';

export const dynamic = 'force-dynamic';

export default async function CatalogLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let profileId: string | null = null;
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    profileId = data?.id ?? null;
  }
  const enabled = await isFeatureEnabled(supabase, 'catalog_enabled', profileId);
  if (!enabled) notFound();
  // Fase 2: flag separada controla a tab "Seguindo" + UI social no detalhe.
  const socialEnabled = await isFeatureEnabled(supabase, 'catalog_social_enabled', profileId);

  return (
    <div className="min-h-screen bg-app-bg">
      <header className="sticky top-0 z-30 bg-app-bg/95 backdrop-blur">
        <div className="pt-6 pb-1 px-4 max-w-6xl mx-auto">
          <h1 className="font-syne font-extrabold text-2xl tracking-tight text-text-primary">
            Catálogo
          </h1>
        </div>
        <SearchBar />
        <CategoryTabs socialEnabled={socialEnabled} />
      </header>
      <div className="max-w-6xl mx-auto">{children}</div>
    </div>
  );
}
