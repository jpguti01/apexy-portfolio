import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listSavedByUser } from '@/lib/catalog/queries';
import { ContentCard } from '@/components/catalog/ContentCard';

export const dynamic = 'force-dynamic';

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/catalogo/salvos');
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  if (!profile) redirect('/login');

  const { items } = await listSavedByUser(supabase, profile.id, { limit: 50 });
  return (
    <div className="px-4 py-6 pb-40">
      <h2 className="font-syne font-bold text-lg text-text-primary mb-4">Salvos</h2>
      {items.length === 0 ? (
        <div className="py-12 text-center text-text-muted font-syne">
          Nada salvo ainda. Use o botão de salvar em qualquer conteúdo para guardar aqui.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((i) => (
            <ContentCard key={i.id} data={i} />
          ))}
        </div>
      )}
    </div>
  );
}
