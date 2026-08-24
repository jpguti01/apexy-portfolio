import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Gift,
  Sparkles,
  ShieldCheck,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { ReferralCapture } from "@/components/rewards/referral-capture";
import { createAdminClient } from "@/lib/supabase/server";
import { isRewardsEnabled } from "@/lib/rewards";

interface SearchParams {
  ref?: string;
}

export default async function IndiquePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const refCode = sp.ref?.trim().toUpperCase();
  const enabled = await isRewardsEnabled();

  // Tenta achar o nome do indicador pra personalizar a landing
  let referrerName: string | null = null;
  if (refCode && enabled) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("doctor_rewards")
        .select("doctor_id, doctors!inner(profile_id, profiles!inner(name))")
        .eq("referral_code", refCode)
        .maybeSingle();
      if (data) {
        const doctors = data.doctors as { profiles: { name: string } | { name: string }[] } | null;
        const profiles = doctors?.profiles;
        const profile = Array.isArray(profiles) ? profiles[0] : profiles;
        referrerName = profile?.name?.split(" ")[0] ?? null;
      }
    } catch {
      /* ignored */
    }
  }

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <ReferralCapture />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            background:
              "radial-gradient(ellipse at top right, rgb(212 175 95 / 0.18), transparent 50%), radial-gradient(ellipse at bottom left, rgb(168 85 247 / 0.12), transparent 50%)",
          }}
          aria-hidden
        />
        <div className="relative max-w-4xl mx-auto px-5 py-16 md:py-24">
          {refCode && (
            <div className="mb-6">
              <span
                className="inline-flex items-center gap-2 text-xs font-semibold rounded-full px-3 py-1.5 border"
                style={{
                  background: "rgb(212 175 95 / 0.12)",
                  borderColor: "rgb(212 175 95 / 0.4)",
                  color: "rgb(212 175 95)",
                }}
              >
                <Tag size={12} />
                {referrerName
                  ? `${referrerName} indicou Apex pra você`
                  : `Você foi indicado · código ${refCode}`}
              </span>
            </div>
          )}

          <h1
            className="text-4xl md:text-6xl font-bold text-text-primary leading-[1.05] mb-4"
            style={{ letterSpacing: "-0.025em" }}
          >
            Apex Rewards
            <br />
            <span style={{ background: "linear-gradient(90deg, rgb(212 175 95), rgb(168 85 247))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              vocês ganham juntos
            </span>
          </h1>
          <p className="text-base md:text-lg text-text-muted leading-relaxed max-w-2xl mb-8">
            Apex é a plataforma de gestão pra nutricionistas que combina IA, marketplace e CRM
            num único app. Quem usa código de indicação ganha desconto. Quem indica ganha pontos.
            Todo mundo sai ganhando.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href={refCode ? `/login?ref=${refCode}` : "/login"}
              className="inline-flex items-center gap-2 text-sm font-semibold rounded-input px-5 py-3 hover:opacity-90 transition-opacity"
              style={{
                background: "linear-gradient(135deg, rgb(212 175 95), rgb(212 175 95 / 0.85))",
                color: "var(--color-on-primary, #0a0a0d)",
              }}
            >
              {refCode ? `Cadastrar com 10% off` : "Conhecer a plataforma"}
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/nutricionistas"
              className="inline-flex items-center gap-2 text-sm font-medium rounded-input px-5 py-3 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors"
            >
              Ver nutricionistas
            </Link>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="max-w-4xl mx-auto px-5 py-12 md:py-16">
        <p className="text-[10px] uppercase tracking-widest text-text-muted text-center mb-3">Como funciona</p>
        <h2
          className="text-2xl md:text-3xl font-bold text-text-primary text-center mb-10"
          style={{ letterSpacing: "-0.02em" }}
        >
          Dois lados ganhando, sem letra miúda
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BenefitCard
            icon={Tag}
            rgb="212 245 106"
            title={refCode ? "Você ganha 10% off" : "Quem é indicado ganha"}
            items={[
              "10% de desconto na primeira fatura (Pro ou Master)",
              "Acesso completo ao programa Apex Rewards",
              "Onboarding rápido com link de ativação",
            ]}
          />
          <BenefitCard
            icon={Coins}
            rgb="212 175 95"
            title="Quem indica ganha"
            items={[
              "R$ 30 de crédito + 300 pts por conversão",
              "Bônus: 5 indicações pagantes = 1 mês grátis",
              "Tracking transparente em /recompensas",
            ]}
          />
        </div>
      </section>

      {/* Rewards bigger picture */}
      <section className="max-w-4xl mx-auto px-5 py-12 md:py-16 border-t border-[var(--color-border)]">
        <p className="text-[10px] uppercase tracking-widest text-text-muted text-center mb-3">
          O que mais o programa Apex Rewards entrega
        </p>
        <h2
          className="text-2xl md:text-3xl font-bold text-text-primary text-center mb-10"
          style={{ letterSpacing: "-0.02em" }}
        >
          Cada ação na plataforma vira ponto
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <FeatureCard
            icon={Sparkles}
            rgb="var(--color-primary-rgb)"
            title="Ganhe por uso real"
            description="Consultas pagas, avaliações 5★, conteúdo no catálogo, missões semanais — tudo conta."
          />
          <FeatureCard
            icon={Gift}
            rgb="234 179 8"
            title="Troca por benefícios"
            description="R$ 50 desconto, mensagens IA extras, boost no marketplace, badge Top Nutri ou meses grátis."
          />
          <FeatureCard
            icon={Award}
            rgb="168 85 247"
            title="Suba de nível"
            description="Bronze → Prata → Ouro → Platina. Cada nível desbloqueia perks permanentes."
          />
        </div>
      </section>

      {/* Trust signals */}
      <section className="max-w-4xl mx-auto px-5 py-12 md:py-16 border-t border-[var(--color-border)]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <TrustCard icon={ShieldCheck} label="LGPD compliance" />
          <TrustCard icon={Users} label="Sem fidelidade" />
          <TrustCard icon={CheckCircle2} label="7 dias garantia" />
          <TrustCard icon={TrendingUp} label="Cancele quando quiser" />
        </div>
      </section>

      {/* CTA final */}
      <section className="max-w-3xl mx-auto px-5 py-12 md:py-20 text-center">
        <h2
          className="text-3xl md:text-4xl font-bold text-text-primary mb-3"
          style={{ letterSpacing: "-0.02em" }}
        >
          {refCode
            ? "Aproveita o desconto enquanto tá quente"
            : "Pronto pra começar?"}
        </h2>
        <p className="text-sm md:text-base text-text-muted mb-6 max-w-xl mx-auto">
          7 dias de garantia depois da ativação. Sem cartão de crédito agora — só chega lá quando
          você quiser assinar.
        </p>
        <Link
          href={refCode ? `/login?ref=${refCode}` : "/login"}
          className="inline-flex items-center gap-2 text-sm font-semibold rounded-input px-6 py-3 hover:opacity-90 transition-opacity"
          style={{
            background: "linear-gradient(135deg, rgb(212 175 95), rgb(168 85 247))",
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          {refCode ? `Cadastrar com código ${refCode}` : "Começar agora"}
          <ArrowRight size={14} />
        </Link>
      </section>

      <footer className="border-t border-[var(--color-border)] py-8 text-center text-xs text-text-muted">
        Apex · Performance · Cancele quando quiser, sem multa.
      </footer>
    </main>
  );
}

function BenefitCard({
  icon: Icon,
  rgb,
  title,
  items,
}: {
  icon: typeof Tag;
  rgb: string;
  title: string;
  items: string[];
}) {
  return (
    <div
      className="rounded-card border p-6"
      style={{
        borderColor: `rgb(${rgb} / 0.3)`,
        background: `linear-gradient(135deg, rgb(${rgb} / 0.06), transparent 70%), var(--color-surface)`,
      }}
    >
      <span
        className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4"
        style={{
          background: `linear-gradient(135deg, rgb(${rgb} / 0.22), rgb(${rgb} / 0.06))`,
          border: `1px solid rgb(${rgb} / 0.35)`,
          color: `rgb(${rgb})`,
        }}
      >
        <Icon size={20} strokeWidth={1.85} />
      </span>
      <h3 className="text-lg font-semibold text-text-primary mb-3">{title}</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="text-sm text-text-muted flex items-start gap-2">
            <CheckCircle2 size={13} className="mt-0.5 flex-shrink-0" style={{ color: `rgb(${rgb})` }} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  rgb,
  title,
  description,
}: {
  icon: typeof Sparkles;
  rgb: string;
  title: string;
  description: string;
}) {
  return (
    <div
      className="rounded-card border p-5"
      style={{
        borderColor: "var(--color-border)",
        background: "var(--color-surface)",
      }}
    >
      <span
        className="inline-flex items-center justify-center w-10 h-10 rounded-full mb-3"
        style={{
          background: `rgb(${rgb} / 0.12)`,
          border: `1px solid rgb(${rgb} / 0.28)`,
          color: `rgb(${rgb})`,
        }}
      >
        <Icon size={16} strokeWidth={1.85} />
      </span>
      <h3 className="text-sm font-semibold text-text-primary mb-1">{title}</h3>
      <p className="text-xs text-text-muted leading-relaxed">{description}</p>
    </div>
  );
}

function TrustCard({ icon: Icon, label }: { icon: typeof ShieldCheck; label: string }) {
  return (
    <div className="flex items-center gap-2 text-text-muted">
      <Icon size={14} className="text-brand-primary flex-shrink-0" />
      <span className="text-xs">{label}</span>
    </div>
  );
}
