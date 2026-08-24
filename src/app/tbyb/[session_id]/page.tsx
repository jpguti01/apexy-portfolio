import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/server';
import { getSession, listSessionMessages } from '@/lib/marketplace/tbyb';
import { ChatInterface } from '@/components/tbyb/chat-interface';
import { SessionStatus } from '@/components/tbyb/session-status';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ session_id: string }>;
}

export default async function TbybPage({ params }: PageProps) {
  const { session_id } = await params;
  const admin = createAdminClient();

  const session = await getSession(admin, session_id);
  if (!session) notFound();

  const messages = await listSessionMessages(admin, session_id);

  // Carrega doctor info
  const { data: doctorRow } = await admin
    .from('doctors_marketplace')
    .select('profile_name, public_slug')
    .eq('id', session.doctor_id)
    .maybeSingle();

  const doctorName = doctorRow?.profile_name ?? 'profissional';

  // Outcome se decidido
  type Outcome = { decision: string; doctor_note: string | null };
  let outcome: Outcome | null = null;
  if (session.status === 'approved' || session.status === 'rejected') {
    const { data } = await admin
      .from('tbyb_outcomes')
      .select('decision, doctor_note')
      .eq('session_id', session_id)
      .maybeSingle();
    outcome = (data as Outcome | null) ?? null;
  }

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <header>
          <h1 className="text-xl font-bold">Try-before-you-buy</h1>
          <p className="text-xs text-text-muted mt-1">
            Conversa mediada por IA antes de agendar consulta paga.
          </p>
        </header>

        {(session.status === 'approved' || session.status === 'rejected') && outcome ? (
          <div className="apex-card p-5 space-y-3">
            <SessionStatus status={session.status} />
            {outcome.doctor_note && (
              <div>
                <p className="text-xs text-text-muted mb-1">Mensagem do profissional:</p>
                <p className="text-sm whitespace-pre-line">{outcome.doctor_note}</p>
              </div>
            )}
            {session.status === 'approved' && doctorRow?.public_slug && (
              <Link
                href={`/nutricionistas/${doctorRow.public_slug}#agendar`}
                className="block w-full text-center text-sm py-2 rounded-full bg-brand-primary text-bg-app font-medium"
              >
                Agendar consulta
              </Link>
            )}
            {session.status === 'rejected' && (
              <Link
                href="/matchmaking"
                className="block w-full text-center text-sm py-2 rounded-full border border-[var(--color-border)] text-text-primary"
              >
                Encontrar outros profissionais
              </Link>
            )}
          </div>
        ) : (
          <ChatInterface
            sessionId={session.id}
            initialMessages={messages}
            initialStatus={session.status}
            doctorName={doctorName}
          />
        )}
      </div>
    </main>
  );
}
