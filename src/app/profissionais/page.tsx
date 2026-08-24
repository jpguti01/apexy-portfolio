import Link from 'next/link';
import {
  Sparkles,
  Wallet,
  Trophy,
  Bot,
  CalendarCheck,
  ArrowRight,
  Check,
  Users,
  TrendingUp,
  Shield,
} from 'lucide-react';
import { ApexySymbol } from '@/components/brand/apexy-logo';

export const metadata = {
  title: 'Apexy pra profissionais — Receba pacientes prontos pra começar',
  description:
    'Plataforma de saúde, treino e nutrição. Cadastre-se grátis, defina sua agenda e receba pacientes via marketplace. Split transparente 60/40 no plano Master. Apex Rewards. Repasses automáticos via PIX.',
};

export default function ProfissionaisPage() {
  return (
    <main className="min-h-screen bg-[var(--color-bg)] text-text-primary">
      {/* Topo simples (não estamos no shell autenticado) */}
      <header className="border-b border-[var(--color-hairline)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <ApexySymbol size={32} />
            <span className="font-syne text-lg font-extrabold">APEXY</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-text-muted hover:text-text-primary transition-colors hidden sm:inline"
            >
              Já tenho conta
            </Link>
            <Link
              href="/signup-pro"
              className="bg-brand-primary text-on-primary font-syne font-bold text-sm px-4 py-2 rounded-card hover:opacity-90 transition-opacity"
            >
              Cadastrar grátis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--color-hairline)]">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 70% 30%, rgb(var(--color-primary-rgb) / 0.18) 0%, transparent 55%)',
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24">
          <p className="font-syne text-[11px] uppercase tracking-widest font-bold text-brand-primary mb-4">
            Pra nutricionistas, personal trainers e médicos
          </p>
          <h1 className="font-syne text-4xl md:text-6xl font-extrabold text-text-primary leading-[1.05] max-w-3xl">
            Receba pacientes
            <br />
            prontos pra começar.
          </h1>
          <p className="text-base md:text-lg text-text-muted mt-5 max-w-2xl leading-relaxed">
            Apexy é a plataforma marketplace de saúde que conecta pacientes
            buscando acompanhamento real com profissionais sérios. Cadastra,
            define sua agenda, recebe pacientes. Sem fricção, sem agente,
            sem assinatura pra você.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link
              href="/signup-pro"
              className="inline-flex items-center justify-center gap-2 bg-brand-primary text-on-primary font-syne text-sm font-bold px-6 py-3.5 rounded-card hover:opacity-90 transition-opacity"
            >
              Quero entrar pro Apex <ArrowRight size={16} />
            </Link>
            <Link
              href="#como-funciona"
              className="inline-flex items-center justify-center gap-2 border border-[var(--color-border)] text-text-primary font-syne text-sm font-bold px-6 py-3.5 rounded-card hover:bg-[var(--material-control)] transition-colors"
            >
              Ver como funciona
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Check size={12} className="text-brand-primary" /> Cadastro grátis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={12} className="text-brand-primary" /> Sem mensalidade pra profissional
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={12} className="text-brand-primary" /> Repasses automáticos via PIX
            </span>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
        <h2 className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary mb-3">
          Por que profissionais escolhem o Apex
        </h2>
        <p className="text-sm text-text-muted mb-10 max-w-2xl">
          Plataforma desenhada pra você focar no que importa: atender bem.
          O resto a gente cuida.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ValueCard
            icon={Wallet}
            title="Split transparente"
            body="No Master Duo do paciente, cada especialista recebe R$ 110 por ciclo e a Apexy fica com a fatia operacional. Em consulta avulsa, 85%. Sem surpresas."
            rgb="var(--color-primary-rgb)"
          />
          <ValueCard
            icon={Trophy}
            title="Apex Rewards"
            body="Programa de fidelidade exclusivo: pontos por consulta, indicação, conteúdo. Troque por créditos, boost no marketplace, mês grátis Master."
            rgb="245 135 74"
          />
          <ValueCard
            icon={Bot}
            title="IA integrada"
            body="Apex, sua assistente IA: gera planos nutricionais e treinos baseados em protocolos brasileiros, redige rascunhos, organiza prontuário."
            rgb="168 85 247"
          />
          <ValueCard
            icon={CalendarCheck}
            title="Agenda + pagamento"
            body="Defina horários disponíveis, paciente agenda e paga via PIX direto na plataforma. Confirmação automática, lembretes por WhatsApp."
            rgb="212 245 106"
          />
        </div>
      </section>

      {/* Como funciona */}
      <section
        id="como-funciona"
        className="border-y border-[var(--color-hairline)] bg-[var(--color-bg2)]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
          <h2 className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary mb-3">
            Em 3 passos você está atendendo
          </h2>
          <p className="text-sm text-text-muted mb-10 max-w-2xl">
            Onboarding leva 10 minutos. Sem complicação, sem letra miúda.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StepCard
              n="1"
              title="Cadastro + verificação"
              body="Conselho profissional (CRN, CREF, CRM), foto, bio, tagline, especialidades. Define preço da primeira consulta e PIX pra receber. 5 minutos."
            />
            <StepCard
              n="2"
              title="Defina sua agenda"
              body="Marca horários disponíveis na semana. Pode bloquear, mudar, abrir slots a qualquer momento. Patient só agenda no que você liberar."
            />
            <StepCard
              n="3"
              title="Receba pacientes"
              body="Quando paciente agendar e pagar, você recebe notificação. Atende presencial ou online. Plano nutricional e treino dentro do app. Payout no fim do mês."
            />
          </div>
        </div>
      </section>

      {/* Diferenciais */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="w-10 h-10 rounded-full bg-brand-primary-soft-15 flex items-center justify-center mb-4">
              <Users size={18} className="text-brand-primary" />
            </div>
            <h3 className="font-syne font-bold text-text-primary mb-1">Pacientes engajados</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              App de check-in diário, sequência de hábito, conquistas. O paciente
              chega na consulta com dados — não com desculpa.
            </p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-full bg-brand-primary-soft-15 flex items-center justify-center mb-4">
              <Shield size={18} className="text-brand-primary" />
            </div>
            <h3 className="font-syne font-bold text-text-primary mb-1">Sem letra miúda</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Sem mensalidade do profissional. Comissão só quando você ganha.
              Saia quando quiser, mantenha seus pacientes via WhatsApp.
            </p>
          </div>
          <div>
            <div className="w-10 h-10 rounded-full bg-brand-primary-soft-15 flex items-center justify-center mb-4">
              <TrendingUp size={18} className="text-brand-primary" />
            </div>
            <h3 className="font-syne font-bold text-text-primary mb-1">Crescimento real</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Trust Layer (Bronze/Prata/Ouro), reviews públicas, perfil ranqueável
              no marketplace. Quanto melhor atende, mais aparece.
            </p>
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="border-t border-[var(--color-hairline)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 md:py-20 text-center">
          <Sparkles size={28} className="text-brand-primary mx-auto mb-4" />
          <h2 className="font-syne text-3xl md:text-4xl font-extrabold text-text-primary leading-tight">
            Pronto pra começar?
          </h2>
          <p className="text-sm text-text-muted mt-3 max-w-xl mx-auto">
            Cadastro leva 10 minutos. Seu perfil entra no marketplace na hora,
            visível pra pacientes da sua especialidade na sua cidade.
          </p>
          <Link
            href="/signup-pro"
            className="inline-flex items-center justify-center gap-2 bg-brand-primary text-on-primary font-syne text-sm font-bold px-6 py-3.5 rounded-card hover:opacity-90 transition-opacity mt-6"
          >
            Cadastrar agora — grátis <ArrowRight size={16} />
          </Link>
          <p className="text-[11px] text-text-faint mt-4">
            Já tem conta? <Link href="/login" className="underline text-text-muted hover:text-text-primary">Entrar</Link>
          </p>
        </div>
      </section>

      <footer className="border-t border-[var(--color-hairline)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 text-[11px] text-text-faint flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <p>© 2026 Apexy Tecnologia em Saúde Ltda.</p>
          <div className="flex gap-4">
            <Link href="/legal/privacidade" className="hover:text-text-muted">Privacidade</Link>
            <Link href="/legal/termos" className="hover:text-text-muted">Termos</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function ValueCard({
  icon: Icon,
  title,
  body,
  rgb,
}: {
  icon: typeof Wallet;
  title: string;
  body: string;
  rgb: string;
}) {
  return (
    <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-5">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center mb-4"
        style={{ background: `rgb(${rgb} / 0.15)` }}
      >
        <Icon size={18} style={{ color: `rgb(${rgb})` }} />
      </div>
      <h3 className="font-syne font-bold text-text-primary mb-1.5">{title}</h3>
      <p className="text-sm text-text-muted leading-relaxed">{body}</p>
    </div>
  );
}

function StepCard({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg)] p-6">
      <div className="font-syne text-3xl font-extrabold text-brand-primary mb-3">
        {n}
      </div>
      <h3 className="font-syne font-bold text-text-primary mb-2">{title}</h3>
      <p className="text-sm text-text-muted leading-relaxed">{body}</p>
    </div>
  );
}
