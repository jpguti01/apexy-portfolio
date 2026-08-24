import { createAdminClient } from '@/lib/supabase/server';

export const metadata = { title: 'Emails — Admin' };

interface EmailEvent {
  id: string;
  email_template: string;
  email_category: string;
  event_type: string;
  to_email: string;
  subject: string | null;
  created_at: string;
}

async function getMetrics(): Promise<{
  recent: EmailEvent[];
  totals24h: Record<string, number>;
}> {
  const supabase = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: recent } = await supabase
    .from('email_events')
    .select('id, email_template, email_category, event_type, to_email, subject, created_at')
    .order('created_at', { ascending: false })
    .limit(100);

  const { data: last24h } = await supabase
    .from('email_events')
    .select('event_type')
    .gte('created_at', since);

  const totals24h: Record<string, number> = {};
  for (const row of (last24h ?? []) as { event_type: string }[]) {
    totals24h[row.event_type] = (totals24h[row.event_type] ?? 0) + 1;
  }

  return { recent: (recent ?? []) as unknown as EmailEvent[], totals24h };
}

export default async function AdminEmailPage() {
  const { recent, totals24h } = await getMetrics();
  const cards: { key: string; label: string }[] = [
    { key: 'delivered', label: 'Entregues' },
    { key: 'bounced', label: 'Bounces' },
    { key: 'complained', label: 'Reclamações' },
    { key: 'sent', label: 'Enviados' },
  ];

  return (
    <main className="mx-auto max-w-5xl">
      <h1 className="font-syne text-3xl mb-2">Emails</h1>
      <p className="text-sm opacity-60 mb-8">
        Observabilidade de envios. Dados últimos 100 eventos + totais 24h.
      </p>

      <section className="mb-10">
        <h2 className="font-syne text-xl mb-3">Últimas 24h</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {cards.map((c) => (
            <div key={c.key} className="rounded-xl border p-4">
              <div className="text-xs opacity-60 uppercase tracking-wide">{c.label}</div>
              <div className="text-3xl font-syne mt-1">{totals24h[c.key] ?? 0}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-syne text-xl mb-3">Últimos 100 eventos</h2>
        {recent.length === 0 ? (
          <p className="text-sm opacity-60">Nenhum evento registrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left opacity-60">
                <tr>
                  <th className="py-2 pr-3">Quando</th>
                  <th className="pr-3">Template</th>
                  <th className="pr-3">Categoria</th>
                  <th className="pr-3">Status</th>
                  <th>Destinatário</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((e) => (
                  <tr key={e.id} className="border-t">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {new Date(e.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="pr-3">{e.email_template}</td>
                    <td className="pr-3">{e.email_category}</td>
                    <td className="pr-3">{e.event_type}</td>
                    <td className="opacity-70 truncate">{e.to_email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
