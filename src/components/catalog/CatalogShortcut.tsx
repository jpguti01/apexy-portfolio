import Link from 'next/link';
import { Search, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';

interface Props {
  kind: 'recipe' | 'workout';
  label?: string;
}

export async function CatalogShortcut({ kind, label }: Props) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  const enabled = await isFeatureEnabled(supabase, 'catalog_enabled', profile?.id ?? null);
  if (!enabled) return null;

  const defaultLabel =
    kind === 'recipe' ? 'Buscar variação no catálogo' : 'Adicionar treino do catálogo';
  return (
    <Link
      href={`/catalogo/buscar?kind=${kind}`}
      className="flex items-center gap-3 bg-app-bg2 border border-dashed border-brand-primary/40 rounded-card px-4 py-3 hover:border-brand-primary hover:bg-brand-primary/5 transition-colors"
    >
      <div className="w-9 h-9 rounded-full bg-brand-primary/15 text-brand-primary flex items-center justify-center flex-shrink-0">
        <Sparkles size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-syne font-bold text-[13.5px] text-text-primary truncate">
          {label ?? defaultLabel}
        </p>
        <p className="text-[11.5px] text-text-muted truncate">Da comunidade Apexy</p>
      </div>
      <Search size={16} className="text-text-muted flex-shrink-0" />
    </Link>
  );
}
