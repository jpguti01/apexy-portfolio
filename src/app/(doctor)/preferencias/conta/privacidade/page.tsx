import Link from 'next/link';
import { ExternalLink, Mail, ShieldCheck, FileText, Cookie, BookOpen } from 'lucide-react';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { ExportDataCard, DeleteAccountCard } from './_actions';

export default async function PrivacidadePage() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, created_at')
    .eq('profile_id', profile.id)
    .maybeSingle();

  const [appointments, reviews, portfolio, payments] = await Promise.all([
    doctor?.id
      ? admin.from('appointments').select('id', { count: 'exact', head: true }).eq('doctor_id', doctor.id)
      : Promise.resolve({ count: 0 }),
    doctor?.id
      ? admin.from('doctor_reviews').select('id', { count: 'exact', head: true }).eq('doctor_id', doctor.id)
      : Promise.resolve({ count: 0 }),
    doctor?.id
      ? admin.from('doctor_portfolio').select('id', { count: 'exact', head: true }).eq('doctor_id', doctor.id)
      : Promise.resolve({ count: 0 }),
    doctor?.id
      ? admin
          .from('payments')
          .select('id, appointments!inner(doctor_id)', { count: 'exact', head: true })
          .eq('appointments.doctor_id', doctor.id)
      : Promise.resolve({ count: 0 }),
  ]);

  const stats = [
    { label: 'Consultas', value: appointments.count ?? 0 },
    { label: 'Pagamentos', value: payments.count ?? 0 },
    { label: 'Avaliações recebidas', value: reviews.count ?? 0 },
    { label: 'Itens de portfólio', value: portfolio.count ?? 0 },
  ];

  const since = doctor?.created_at
    ? new Date(doctor.created_at).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <SectionFrame
      title="Privacidade"
      subtitle="Seus dados, seu controle. Conformidade com a LGPD (Lei nº 13.709/2018)."
    >
      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header className="flex items-start gap-3">
          <div className="size-9 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
            <ShieldCheck size={16} className="text-brand-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="heading-card text-base">Seus direitos como titular</h3>
            <p className="meta mt-0.5">
              A LGPD garante que você decide o que acontece com os seus dados. A Apexy
              implementa todos os direitos do art. 18.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 ml-12">
          {[
            'Confirmar que estamos tratando seus dados',
            'Acessar e exportar tudo que temos sobre você',
            'Corrigir dados incompletos ou desatualizados',
            'Solicitar anonimização ou eliminação',
            'Portabilidade — levar seus dados pra outro serviço',
            'Revogar consentimento quando quiser',
          ].map((right) => (
            <div key={right} className="text-[12px] text-text-muted flex gap-2">
              <span className="text-text-faint">•</span>
              <span>{right}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header>
          <h3 className="heading-card text-base">Resumo dos dados que temos sobre você</h3>
          <p className="meta mt-0.5">
            {since
              ? `Sua conta foi criada em ${since}.`
              : 'Sua conta acabou de ser criada.'}
            {' '}Estes números refletem o que vai estar no arquivo de exportação.
          </p>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-3"
            >
              <p className="font-syne text-2xl font-bold text-text-primary numeric leading-tight">
                {s.value.toLocaleString('pt-BR')}
              </p>
              <p className="text-[11px] text-text-muted mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <ExportDataCard />

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header className="flex items-start gap-3">
          <div className="size-9 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
            <FileText size={16} className="text-text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="heading-card text-base">Documentos legais</h3>
            <p className="meta mt-0.5">
              Leia como tratamos os dados, com quem compartilhamos e por quanto tempo guardamos.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 ml-12">
          <Link
            href="/legal/privacidade"
            target="_blank"
            className="flex items-center gap-2 text-[13px] text-text-primary hover:text-brand-primary transition-colors group"
          >
            <BookOpen size={14} className="shrink-0" />
            <span className="flex-1">Política de Privacidade</span>
            <ExternalLink size={12} className="opacity-50 group-hover:opacity-100" />
          </Link>
          <Link
            href="/legal/privacidade#cookies"
            target="_blank"
            className="flex items-center gap-2 text-[13px] text-text-primary hover:text-brand-primary transition-colors group"
          >
            <Cookie size={14} className="shrink-0" />
            <span className="flex-1">Cookies & rastreamento</span>
            <ExternalLink size={12} className="opacity-50 group-hover:opacity-100" />
          </Link>
        </div>
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header className="flex items-start gap-3">
          <div className="size-9 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
            <Mail size={16} className="text-text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="heading-card text-base">Encarregado de Dados (DPO)</h3>
            <p className="meta mt-0.5">
              Pra solicitações específicas, contestações ou denúncias relacionadas
              aos seus dados, fale direto com nosso encarregado.
            </p>
          </div>
        </header>

        <div className="ml-12 space-y-1">
          <a
            href="mailto:privacidade@apexy.app"
            className="block text-[13px] text-brand-primary hover:underline"
          >
            privacidade@apexy.app
          </a>
          <p className="text-[11px] text-text-faint">
            Resposta em até 15 dias úteis, conforme art. 19, II da LGPD.
          </p>
        </div>
      </section>

      <DeleteAccountCard />
    </SectionFrame>
  );
}
