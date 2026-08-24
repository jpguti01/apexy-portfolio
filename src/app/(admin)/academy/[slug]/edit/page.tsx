import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';
import { TutorialForm, type TutorialFormInitial } from '../../_components/tutorial-form';

type Params = Promise<{ slug: string }>;

export const dynamic = 'force-dynamic';

export default async function EditTutorialPage({ params }: { params: Params }) {
  const { slug } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'admin') redirect('/dashboard');

  const sbAny = untyped(sb);
  const { data } = await sbAny.from('tutorials').select('*').eq('slug', slug).maybeSingle();
  const tutorial = data as TutorialFormInitial | null;
  if (!tutorial) notFound();

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="font-syne text-2xl font-bold">Editar tutorial</h1>
      <TutorialForm mode="edit" initial={tutorial} />
    </main>
  );
}
