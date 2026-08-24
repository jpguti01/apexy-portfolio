import { SectionFrame } from '../../_components/section-frame';
import { ThemePicker } from '@/components/theme/theme-picker';
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  LayoutDashboard,
  Palette,
  Sparkles,
  WalletCards,
} from 'lucide-react';
import type { ReactNode } from 'react';

export default async function Page() {
  return (
    <SectionFrame title="Aparência" subtitle="Tema visual e cor de destaque aplicados no app. Salva automaticamente.">
      <ThemePicker />

      <section className="overflow-hidden rounded-card border border-[var(--color-border)] bg-surface">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-hairline)] p-5">
          <div className="min-w-0">
            <p className="mb-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
              <Palette size={13} />
              Prévia da interface
            </p>
            <h3 className="heading-card text-base">Como sua marca aparece na plataforma</h3>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-text-muted">
              Uma amostra realista de botões, menu, cartões e alertas para validar contraste antes de seguir para o resto do sistema.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--color-primary-rgb)/0.26)] bg-[rgb(var(--color-primary-rgb)/0.10)] px-3 py-1.5 text-[11px] font-semibold text-brand-primary">
            <CheckCircle2 size={13} />
            Atualiza ao trocar tema ou cor
          </span>
        </header>

        <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-card border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-[var(--shadow-elevated)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-brand-primary text-[var(--color-on-primary)] shadow-[var(--shadow-btn-primary)]">
                  <Sparkles size={18} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-text-primary">Apexy OS</p>
                  <p className="truncate text-[11px] text-text-muted">Consultório em operação</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-full border border-[var(--color-border)] bg-[var(--material-control)] text-text-muted">
                  <Bell size={15} />
                </span>
                <span className="rounded-full bg-brand-primary px-3 py-1.5 text-[11px] font-bold text-[var(--color-on-primary)]">
                  Ao vivo
                </span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-[150px_minmax(0,1fr)]">
              <aside className="space-y-2">
                <PreviewNavItem active icon={<LayoutDashboard size={15} />} label="Dashboard" />
                <PreviewNavItem icon={<CalendarCheck size={15} />} label="Agenda" />
                <PreviewNavItem icon={<WalletCards size={15} />} label="Ganhos" />
              </aside>

              <main className="space-y-3">
                <div className="rounded-card border border-[rgb(var(--color-primary-rgb)/0.30)] bg-[linear-gradient(135deg,rgb(var(--color-primary-rgb)/0.14),transparent_58%),var(--material-card)] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-primary">Próxima consulta</p>
                      <h4 className="mt-2 text-xl font-bold leading-tight text-text-primary">Ana Carolina</h4>
                      <p className="mt-1 text-[12px] text-text-muted">Hoje, 16:00 · retorno nutricional</p>
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-10 items-center justify-center rounded-input bg-brand-primary px-4 text-[13px] font-bold text-[var(--color-on-primary)] shadow-[var(--shadow-btn-primary)]"
                    >
                      Abrir briefing
                    </button>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--material-control)]">
                    <div className="h-full w-[72%] rounded-full bg-brand-primary" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <PreviewMetric label="Receita do mês" value="R$ 8.420" detail="+18% vs ciclo anterior" />
                  <PreviewMetric label="Adesão ativa" value="92%" detail="5 pacientes em alta" />
                </div>

                <div className="rounded-input border border-[rgb(var(--color-primary-rgb)/0.22)] bg-[rgb(var(--color-primary-rgb)/0.08)] px-4 py-3">
                  <p className="text-[12px] font-semibold text-text-primary">Apex preparou um lembrete de consulta.</p>
                  <p className="mt-1 text-[11px] text-text-muted">A cor de destaque guia a ação principal sem perder leitura.</p>
                </div>
              </main>
            </div>
          </div>

          <aside className="space-y-3 rounded-card border border-[var(--color-border)] bg-[var(--material-card)] p-4">
            <h4 className="text-sm font-bold text-text-primary">O que esta prévia valida</h4>
            <PreviewLegend
              color="bg-brand-primary"
              title="Ação principal"
              description="Botões e confirmações usam a cor escolhida."
            />
            <PreviewLegend
              color="bg-[rgb(var(--color-primary-rgb)/0.18)]"
              title="Menu ativo"
              description="O item selecionado fica claro sem virar ruído visual."
            />
            <PreviewLegend
              color="bg-[var(--material-card)]"
              title="Superfícies"
              description="Cartões respeitam o tema claro, escuro ou super preto."
            />
            <PreviewLegend
              color="bg-[var(--color-bg)]"
              title="Contraste"
              description="Texto e ícones continuam legíveis sobre fundos diferentes."
            />
          </aside>
        </div>
      </section>
    </SectionFrame>
  );
}

function PreviewNavItem({ active = false, icon, label }: { active?: boolean; icon: ReactNode; label: string }) {
  return (
    <div
      className={[
        'flex h-10 items-center gap-2 rounded-input border px-3 text-[12px] font-semibold transition-colors',
        active
          ? 'border-[rgb(var(--color-primary-rgb)/0.36)] bg-[rgb(var(--color-primary-rgb)/0.12)] text-text-primary'
          : 'border-transparent text-text-muted',
      ].join(' ')}
    >
      <span className={active ? 'text-brand-primary' : 'text-text-faint'}>{icon}</span>
      <span className="truncate">{label}</span>
    </div>
  );
}

function PreviewMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">{label}</p>
      <p className="mt-2 text-2xl font-black text-text-primary">{value}</p>
      <p className="mt-1 text-[11px] text-brand-primary">{detail}</p>
    </div>
  );
}

function PreviewLegend({
  color,
  title,
  description,
}: {
  color: string;
  title: string;
  description: string;
}) {
  return (
    <div className="grid grid-cols-[38px_minmax(0,1fr)] gap-3 rounded-input border border-[var(--color-hairline)] bg-[var(--material-control)] p-3">
      <span className={`h-9 w-9 rounded-input border border-[var(--color-border)] ${color}`} />
      <div className="min-w-0">
        <p className="text-[12px] font-bold text-text-primary">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-text-muted">{description}</p>
      </div>
    </div>
  );
}
