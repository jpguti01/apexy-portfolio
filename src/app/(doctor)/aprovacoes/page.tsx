import { redirect } from 'next/navigation';
import { Bell, Bot, Camera, CheckCircle2, Inbox, type LucideIcon } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { buildDemoPendingApprovals, listPendingApprovals } from '@/lib/agents/approvals';
import { listPatientMediaNotifications } from '@/lib/doctor/media-notifications';
import { ApprovalsList } from './_components/approvals-list';
import { PatientMediaInbox } from './_components/patient-media-inbox';

export const dynamic = 'force-dynamic';

const TEMPLATE_LABELS: Record<string, { label: string }> = {
  cobranca_educada: { label: 'Cobrança Educada' },
  reengajamento: { label: 'Reengajamento' },
  rascunho_plano: { label: 'Rascunho de Plano' },
  analise_adesao: { label: 'Análise de Adesão' },
  radar_oportunidade: { label: 'Radar de Oportunidade' },
  campanhas_inteligentes: { label: 'Campanhas Inteligentes' },
  copiloto_aprovacoes: { label: 'Copiloto de Aprovacoes' },
};

export default async function AprovacoesPage() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await sb
    .from('profiles')
    .select('id, role, is_demo')
    .eq('user_id', user.id)
    .single();

  const profileRow = profile as { id: string; role?: string; is_demo?: boolean } | null;
  if (!profileRow || (profileRow.role !== 'doctor' && profileRow.role !== 'admin')) redirect('/dashboard');

  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <h1 className="mb-3 font-syne text-2xl font-bold">Aprovações</h1>
        <p className="text-sm text-text-muted">Você precisa ter um perfil de profissional configurado.</p>
      </main>
    );
  }

  const isDemo = Boolean(profileRow?.is_demo);
  const [approvalRows, patientMediaItems] = await Promise.all([
    listPendingApprovals(sb as never, doctorId),
    listPatientMediaNotifications(sb as never, {
      doctorProfileId: profileRow.id,
      isDemo,
    }),
  ]);

  const approvals = isDemo && approvalRows.length === 0 ? buildDemoPendingApprovals() : approvalRows;
  const unreadMediaCount = patientMediaItems.filter((item) => item.readAt === null).length;
  const isDemoFilled = isDemo && approvalRows.length === 0;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header className="space-y-4">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 font-syne text-3xl font-bold">
            <Inbox className="size-6 text-brand-primary" /> Aprovações
          </h1>
          <p className="max-w-3xl text-sm text-text-muted">
            Revise rascunhos dos agentes IA e acompanhe fotos, vídeos e evidências enviados pelos pacientes.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={Bot}
            label="Fila IA"
            value={approvals.length.toString()}
            detail={isDemoFilled ? 'simulações demo ativas' : 'rascunhos pendentes'}
          />
          <MetricCard
            icon={Camera}
            label="Mídias"
            value={patientMediaItems.length.toString()}
            detail="refeições, treinos e evolução"
          />
          <MetricCard
            icon={Bell}
            label="Não lidas"
            value={unreadMediaCount.toString()}
            detail="envios para revisar"
          />
          <MetricCard
            icon={CheckCircle2}
            label="Ciclo"
            value={approvals.length === 0 && unreadMediaCount === 0 ? 'Limpo' : 'Ativo'}
            detail={isDemo ? 'conta demo populada' : 'operação real'}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-primary">Agentes</p>
            <h2 className="font-syne text-xl font-bold text-text-primary">Rascunhos para aprovação</h2>
          </div>

          {approvals.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-[var(--color-border,rgba(255,255,255,0.1))] bg-[var(--material-card,rgba(255,255,255,0.03))] p-8 text-center">
              <Inbox className="mx-auto size-12 text-text-muted/40" />
              <p className="text-sm text-text-muted">Sem aprovações pendentes. Tudo limpo e pronto para o próximo ciclo.</p>
              <p className="text-xs text-text-muted/70">
                Agentes ativos aparecem aqui quando geram mensagens, planos ou relatórios para revisão.
              </p>
            </div>
          ) : (
            <ApprovalsList approvals={approvals} templateLabels={TEMPLATE_LABELS} />
          )}
        </section>

        <PatientMediaInbox items={patientMediaItems} />
      </div>
    </main>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--material-card,rgba(255,255,255,0.03))] p-4">
      <Icon className="size-5 text-brand-primary" />
      <p className="mt-4 font-syne text-2xl font-bold text-text-primary">{value}</p>
      <p className="text-xs font-semibold text-text-primary">{label}</p>
      <p className="mt-1 text-[11px] text-text-muted">{detail}</p>
    </div>
  );
}
