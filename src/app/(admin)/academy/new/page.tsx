import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { TutorialForm } from '../_components/tutorial-form';

export const dynamic = 'force-dynamic';

export default async function NewTutorialPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'admin') redirect('/dashboard');
  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="font-syne text-2xl font-bold">Novo tutorial</h1>
      <TutorialForm mode="create" />
    </main>
  );
}
