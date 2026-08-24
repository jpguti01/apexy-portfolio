import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

type GapRow = {
  id: string;
  payload: { query?: string; current_route?: string | null };
  created_at: string;
};

type AggregatedGap = {
  query: string;
  count: number;
  routes: string[];
  lastSeen: string;
};

export const dynamic = 'force-dynamic';

export default async function AdminGapsPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await sb.from('profiles').select('role').eq('user_id', user.id).single();
  if ((profile as { role: string } | null)?.role !== 'admin') redirect('/dashboard');

  const sbAny = untyped(sb);
  const { data: gapsData } = await sbAny
    .from('apex_audit')
    .select('id, payload, created_at')
    .eq('tool_name', 'buscar_tutorial')
    .eq('status', 'gap')
    .order('created_at', { ascending: false })
    .limit(200);
  const gaps = (gapsData as GapRow[] | null) ?? [];

  // Aggregate by lower(query)
  const byQuery = new Map<string, AggregatedGap>();
  for (const g of gaps) {
    const q = (g.payload?.query ?? '').toLowerCase().trim();
    if (!q) continue;
    const route = g.payload?.current_route ?? '';
    const existing = byQuery.get(q);
    if (existing) {
      existing.count++;
      if (route && !existing.routes.includes(route)) existing.routes.push(route);
    } else {
      byQuery.set(q, { query: q, count: 1, routes: route ? [route] : [], lastSeen: g.created_at });
    }
  }
  const aggregated = Array.from(byQuery.values()).sort((a, b) => b.count - a.count);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-6">
      <header>
        <h1 className="font-syne text-2xl font-bold">Gaps de tutoriais</h1>
        <p className="text-sm text-text-muted">Perguntas que o Apex não conseguiu mapear pra um vídeo. Use pra priorizar próximos quick-tips.</p>
      </header>
      {aggregated.length === 0 ? (
        <p className="text-text-muted">Nenhum gap registrado ainda.</p>
      ) : (
        <table className="w-full text-sm apex-card">
          <thead>
            <tr className="text-left text-text-muted text-xs uppercase tracking-wider">
              <th className="p-3">Query</th>
              <th className="p-3">Count</th>
              <th className="p-3">Rotas</th>
              <th className="p-3">Última</th>
            </tr>
          </thead>
          <tbody>
            {aggregated.map((g) => (
              <tr key={g.query} className="border-t border-[var(--color-border)]">
                <td className="p-3">{g.query}</td>
                <td className="p-3 font-mono">{g.count}</td>
                <td className="p-3 text-xs text-text-muted">{g.routes.slice(0, 3).join(', ')}</td>
                <td className="p-3 text-xs text-text-faint">{new Date(g.lastSeen).toLocaleDateString('pt-BR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
