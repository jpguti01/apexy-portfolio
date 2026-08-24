"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Award,
  Calculator,
  Check,
  ChevronDown,
  Clock,
  Coins,
  Crown,
  Gem,
  Gift,
  Heart,
  Lock,
  Mail,
  Medal,
  MessageSquare,
  Minus,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { TIER_HIERARCHY, type Tier } from "@/lib/tiers";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import {
  formatCheckoutPrice,
  formatSubscriptionPrice,
  resolveSubscriptionPrice,
  type PaidTier,
} from "@/lib/pricing/catalog";

type BillingPeriod = "monthly" | "yearly";
type RewardLevelKey = "bronze" | "prata" | "ouro" | "platina";
type ComparisonCategory = "all" | "ai" | "crm" | "automation";

interface RewardsBalanceSnapshot {
  totalPoints: number;
  lifetimePoints: number;
  level: RewardLevelKey;
  multiplier: number;
  next: { next: RewardLevelKey | null; pointsToNext: number };
  estimatedBRL?: number;
}

interface RewardsBalanceResponse {
  enabled: boolean;
  balance: RewardsBalanceSnapshot | null;
}

interface PlanFeature {
  label: string;
  strong?: boolean;
  href?: string;
  actionLabel?: string;
}

interface PlanData {
  tier: Tier;
  title: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  hasTrial: boolean;
  icon: LucideIcon;
  rgb: string;
  description: string;
  badge?: string;
  features: PlanFeature[];
  limitations?: string[];
  perSeat?: { price: number; included: number; label: string };
}

type PlansTranslator = (key: string, values?: Record<string, string | number>) => string;

function buildPlans(t: PlansTranslator): PlanData[] {
  return [
    {
      tier: "free", title: "Free", tagline: t("catalog.free.tagline"), priceMonthly: 0, priceYearly: 0, hasTrial: false, icon: Zap, rgb: "245 158 11", description: t("catalog.free.description"),
      features: [
        { label: t("catalog.free.features.patients"), strong: true, href: "/pacientes", actionLabel: t("catalog.free.actions.patients") },
        { label: t("catalog.free.features.appointments"), href: "/agenda", actionLabel: t("catalog.free.actions.appointments") },
        { label: t("catalog.free.features.schedule") }, { label: t("catalog.free.features.prescriptions") }, { label: t("catalog.free.features.taco") }, { label: t("catalog.free.features.apex") }, { label: t("catalog.free.features.payment") },
        { label: t("catalog.free.features.rewards"), strong: true, href: "/recompensas", actionLabel: t("catalog.free.actions.rewards") },
      ],
      limitations: [t("catalog.free.limitations.brands"), t("catalog.free.limitations.csv"), t("catalog.free.limitations.branding"), t("catalog.free.limitations.team")],
    },
    {
      tier: "pro", title: "Pro", tagline: t("catalog.pro.tagline"), priceMonthly: 79, priceYearly: 790, hasTrial: true, icon: Sparkles, rgb: "var(--color-primary-rgb)", description: t("catalog.pro.description"), badge: t("catalog.pro.badge"),
      features: [
        { label: t("catalog.pro.features.patients"), strong: true }, { label: t("catalog.pro.features.appointments") }, { label: t("catalog.pro.features.schedule") }, { label: t("catalog.pro.features.brands"), strong: true }, { label: t("catalog.pro.features.own_brands") }, { label: t("catalog.pro.features.csv") }, { label: t("catalog.pro.features.apex") },
        { label: t("catalog.pro.features.reports"), href: "/pacientes", actionLabel: t("catalog.pro.actions.reports") }, { label: t("catalog.pro.features.payment") }, { label: t("catalog.pro.features.rewards"), strong: true, href: "/recompensas", actionLabel: t("catalog.pro.actions.rewards") },
      ],
    },
    {
      tier: "master", title: "Master", tagline: t("catalog.master.tagline"), priceMonthly: 199, priceYearly: 1990, hasTrial: true, icon: Crown, rgb: "168 85 247", description: t("catalog.master.description"), perSeat: { price: 49, included: 3, label: t("catalog.master.seat_label") },
      features: [
        { label: t("catalog.master.features.professionals"), strong: true }, { label: t("catalog.master.features.branding"), strong: true, href: "/preferencias/perfil/identidade", actionLabel: t("catalog.master.actions.branding") }, { label: t("catalog.master.features.apex") },
        { label: t("catalog.master.features.whatsapp"), href: "/preferencias/plataforma/integracoes", actionLabel: t("catalog.master.actions.whatsapp") }, { label: t("catalog.master.features.crm") }, { label: t("catalog.master.features.support") }, { label: t("catalog.master.features.webhooks"), href: "/preferencias/plataforma/integracoes", actionLabel: t("catalog.master.actions.webhooks") }, { label: t("catalog.master.features.onboarding") }, { label: t("catalog.master.features.rewards"), strong: true, href: "/recompensas", actionLabel: t("catalog.master.actions.rewards") },
      ],
    },
  ];
}

const ENTERPRISE_RGB = "212 175 95";
const ENTERPRISE_FEATURES = [
  "Apex Clínico com IA customizada (system prompt e tools próprias)",
  "CRM totalmente customizado pro fluxo da clínica",
  "White-label completo (domínio, e-mails, branding total)",
  "Servidor e banco dedicados (LGPD-grade isolado)",
  "WhatsApp dedicado por profissional",
  "Migração de dados existentes (planilhas, outros sistemas)",
  "API privada + integrações sob medida (ERP, contabilidade)",
  "SLA negociável + gerente de sucesso dedicado",
];

interface ComparisonRow {
  label: string;
  category: Exclude<ComparisonCategory, "all">;
  free: string | boolean;
  pro: string | boolean;
  master: string | boolean;
  enterprise: string | boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { label: "Pacientes ativos", category: "crm", free: "5", pro: "Ilimitado", master: "Ilimitado", enterprise: "Ilimitado" },
  { label: "Consultas/mês", category: "crm", free: "20", pro: "Ilimitado", master: "Ilimitado", enterprise: "Ilimitado" },
  { label: "Profissionais inclusos", category: "crm", free: "1", pro: "1", master: "3", enterprise: "Ilimitado" },
  { label: "Apex Clínico (msg/dia)", category: "ai", free: "10", pro: "50", master: "Ilimitado", enterprise: "Ilimitado + IA própria" },
  { label: "Biblioteca de alimentos", category: "crm", free: "TACO", pro: "+ Marcas", master: "+ Marcas", enterprise: "Custom" },
  { label: "Importação CSV em lote", category: "automation", free: false, pro: true, master: true, enterprise: true },
  { label: "Pagamento integrado (PIX)", category: "automation", free: "Manual", pro: "AbacatePay", master: "AbacatePay", enterprise: "Custom" },
  { label: "Branding nos planos", category: "crm", free: false, pro: false, master: true, enterprise: "White-label" },
  { label: "WhatsApp", category: "automation", free: "Pessoal", pro: "Pessoal", master: "Dedicado", enterprise: "Por profissional" },
  { label: "CRM + pipeline", category: "crm", free: "Básico", pro: "Pipeline", master: "Apex CRM", enterprise: "Customizado" },
  { label: "Relatórios de evolução", category: "ai", free: false, pro: true, master: true, enterprise: true },
  { label: "Webhooks / API", category: "automation", free: false, pro: false, master: true, enterprise: "API privada" },
  { label: "Apex Rewards (multiplicador)", category: "crm", free: "1×", pro: "1.5×", master: "2×", enterprise: "Custom" },
  { label: "Indicação (ref. program)", category: "crm", free: true, pro: true, master: true, enterprise: true },
  { label: "Suporte", category: "crm", free: "Comunidade", pro: "Email", master: "4h", enterprise: "Gerente" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Posso mudar de plano a qualquer momento?",
    a: "Sim. Upgrades são imediatos e a diferença é cobrada proporcional ao período restante. Downgrades entram em vigor no fim do ciclo atual.",
  },
  {
    q: "Tem fidelidade ou multa por cancelamento?",
    a: "Não. Cancele quando quiser. Plano anual: você mantém o acesso até o fim do período pago. Mensal: até o fim do mês corrente.",
  },
  {
    q: "Como funciona o trial de 14 dias?",
    a: "A proteção comercial ativa hoje é a garantia de 7 dias com reembolso total. O checkout deixa claro o valor, o ciclo e o plano antes da confirmação, e você pode cancelar sem multa.",
  },
  {
    q: "Como funciona o Apex Rewards?",
    a: "Você ganha pontos por cada ação que faz a Apex melhor (atender pacientes, indicar colegas, postar conteúdo). Troca pontos por créditos Apex Clínico, descontos na fatura, boost no marketplace, ou upgrades temporários. Multiplicador maior em planos pagos: 1× Free, 1.5× Pro, 2× Master. Pontos expiram após 12 meses sem uso — é um programa pra quem usa de verdade.",
  },
  {
    q: "Quanto vale 1 ponto Apex?",
    a: "Os pontos são curados por categoria de prêmio: 500 pts = +50 mensagens Apex Clínico (small win), 1.500 pts = boost no marketplace por 7 dias, 2.500 pts = R$ 50 de desconto na fatura, 6.000 pts = badge Top Nutri permanente, 10.000 pts = 1 mês grátis no plano, 15.000 pts = Master por 30 dias (R$ 199 de valor pleno). Não tem conversão linear — cada prêmio reflete o valor real entregue. As trophies (6k+) levam meses de uso ativo pra alcançar; é nessas que o programa entrega o efeito wow.",
  },
  {
    q: "Como funciona o programa de indicação?",
    a: "Cada nutri tem um código único. Quando alguém usa seu código pra virar Pro/Master, você ganha R$ 30 em crédito + 300 pontos. O indicado ganha 10% off na primeira fatura. A partir de 5 indicados pagantes: 1 mês grátis bônus. Vale a pena indicar — em 5 indicações você zera meses da sua mensalidade.",
  },
  {
    q: "Quanto custa adicionar profissionais no Master?",
    a: "Master inclui até 3 profissionais. Acima disso: R$ 49/mês por profissional adicional, com login separado, agenda própria e pacientes próprios.",
  },
  {
    q: "Quem fica com a propriedade dos dados?",
    a: "Você. Todos os dados clínicos, prescrições e histórico são seus — exporte a qualquer momento (Pro+). Cumprimos LGPD; não usamos dados de pacientes pra treinar modelos.",
  },
  {
    q: "Quando faz sentido o plano Sob Medida?",
    a: "Marca própria total, infra dedicada, IA customizada pro seu protocolo, ou integrações com sistemas legados. A partir de ~10 profissionais ou requisitos regulatórios específicos.",
  },
];

interface Props {
  currentTier: Tier;
  country?: string | null;
  locale?: string;
}

function fmtBRL(value: number, locale = "pt-BR") {
  return value.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function PricingSection({ currentTier, country = null, locale = "pt-BR" }: Props) {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [rewardsBalance, setRewardsBalance] = useState<RewardsBalanceSnapshot | null>(null);
  const [couponFromUrl, setCouponFromUrl] = useState("");
  const t = useTranslations("professional.plans");
  const plans = buildPlans(t);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    const coupon = params.get("cupom") ?? params.get("coupon");
    if (coupon) setCouponFromUrl(coupon.trim().toUpperCase().slice(0, 32));
    fetch("/api/rewards/balance", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((payload: RewardsBalanceResponse | null) => {
        if (alive && payload?.enabled && payload.balance) setRewardsBalance(payload.balance);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  function scrollToCoupon() {
    document.getElementById("coupon-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <GuaranteeBanner />

      <BillingToggle period={period} onChange={setPeriod} />

      <AnnualSavingsStrip
        period={period}
        country={country}
        locale={locale}
        onCouponClick={scrollToCoupon}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {plans.map((plan) => (
          <PlanCard
            key={plan.tier}
            plan={plan}
            currentTier={currentTier}
            period={period}
            country={country}
            locale={locale}
            couponCode={couponFromUrl}
          />
        ))}
      </div>

      <p className="text-xs text-text-muted text-center">
        {t("payment_note")}
      </p>

      <EnterpriseCard />

      {/* PROTAGONISTA — programa de fidelidade */}
      <RewardsHero currentTier={currentTier} locale={locale} balance={rewardsBalance} />

      <ROICalculator />

      <ComparisonTable currentTier={currentTier} />

      <CompetitorComparison />

      <ROIBlock />

      <RoadmapPerTier />

      <CouponInput />

      <FAQSection />

      <TrustSignals />

      <MobileStickyCTA currentTier={currentTier} period={period} country={country} locale={locale} />
    </div>
  );
}

// ============================================================================
// Componentes auxiliares
// ============================================================================

function GuaranteeBanner() {
  const t = useTranslations("professional.plans");
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-text-muted">
      <span className="inline-flex items-center gap-1">
        <ShieldCheck size={12} className="text-brand-primary" />
        {t("guarantee")}
      </span>
      <span className="text-text-muted/40">·</span>
      <span className="inline-flex items-center gap-1">
        <Clock size={12} className="text-brand-primary" />
        {t("cancel_anytime")}
      </span>
      <span className="text-text-muted/40">·</span>
      <span className="inline-flex items-center gap-1">
        <Gift size={12} className="text-brand-primary" />
        {t("rewards_all_plans")}
      </span>
    </div>
  );
}

function BillingToggle({
  period,
  onChange,
}: {
  period: BillingPeriod;
  onChange: (p: BillingPeriod) => void;
}) {
  const t = useTranslations("professional.plans");
  return (
    <div className="flex justify-center">
      <div className="inline-flex bg-surface border border-[var(--color-border)] rounded-full p-1">
        <button
          onClick={() => onChange("monthly")}
          className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors ${
            period === "monthly"
              ? "bg-[var(--material-active)] text-text-primary"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {t("monthly")}
        </button>
        <button
          onClick={() => onChange("yearly")}
          className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium rounded-full transition-colors ${
            period === "yearly"
              ? "bg-[var(--material-active)] text-text-primary"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {t("yearly")}
          <span className="text-[10px] uppercase tracking-wider font-bold bg-brand-primary text-on-primary rounded-full px-1.5 py-0.5">
            {t("free_months")}
          </span>
        </button>
      </div>
    </div>
  );
}

function AnnualSavingsStrip({
  period,
  country,
  locale,
  onCouponClick,
}: {
  period: BillingPeriod;
  country: string | null;
  locale: string;
  onCouponClick: () => void;
}) {
  const rows = (["pro", "master"] as PaidTier[]).map((tier) => {
    const monthly = resolveSubscriptionPrice({ audience: "doctor", tier, period: "monthly", country });
    const yearly = resolveSubscriptionPrice({ audience: "doctor", tier, period: "yearly", country });
    const monthlyEquivalent = {
      ...yearly,
      amountCents: Math.round(yearly.amountCents / 12),
    };
    const savings = {
      ...yearly,
      amountCents: Math.max(0, monthly.amountCents * 12 - yearly.amountCents),
    };
    return {
      tier,
      label: tier === "pro" ? "Pro" : "Master",
      monthly: formatSubscriptionPrice(monthly, locale),
      monthlyEquivalent: formatSubscriptionPrice(monthlyEquivalent, locale),
      savings: formatSubscriptionPrice(savings, locale),
    };
  });

  return (
    <div className="rounded-card border border-brand-primary/25 bg-[radial-gradient(circle_at_10%_0%,rgb(var(--color-primary-rgb)_/_0.18),transparent_38%),var(--color-surface)] p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-text-primary">
            {period === "yearly" ? "Plano anual ativo: economia ja calculada" : "No anual, voce paga 10 meses e usa 12"}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Fica facil comparar: preco mensal cheio versus equivalente mensal do anual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rows.map((row) => (
            <span
              key={row.tier}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-background/55 px-3 py-1.5 text-[11px] text-text-muted"
            >
              <strong className="text-text-primary">{row.label}</strong>
              <span className="line-through opacity-60">{row.monthly}/mes</span>
              <span className="font-semibold text-brand-primary">{row.monthlyEquivalent}/mes</span>
              <span className="hidden sm:inline text-text-muted/70">economize {row.savings}/ano</span>
            </span>
          ))}
          <button
            type="button"
            onClick={onCouponClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-card)] px-3 py-1.5 text-[11px] font-semibold text-text-primary transition-all hover:border-brand-primary/45 hover:bg-brand-primary-soft-10"
          >
            <Tag size={12} />
            Tem um cupom?
          </button>
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  currentTier,
  period,
  country,
  locale,
  couponCode,
}: {
  plan: PlanData;
  currentTier: Tier;
  period: BillingPeriod;
  country: string | null;
  locale: string;
  couponCode: string;
}) {
  const t = useTranslations("professional.plans");
  const isCurrent = plan.tier === currentTier;
  const isAbove = TIER_HIERARCHY[plan.tier] > TIER_HIERARCHY[currentTier];
  const Icon = plan.icon;
  const { rgb } = plan;

  const isFree = plan.tier === "free";
  const paidTier = isFree ? null : (plan.tier as PaidTier);
  const currentPrice = paidTier
    ? resolveSubscriptionPrice({
        audience: "doctor",
        tier: paidTier,
        period,
        country,
      })
    : null;
  const monthlyPrice = paidTier
    ? resolveSubscriptionPrice({
        audience: "doctor",
        tier: paidTier,
        period: "monthly",
        country,
      })
    : null;
  const yearlyPrice = paidTier
    ? resolveSubscriptionPrice({
        audience: "doctor",
        tier: paidTier,
        period: "yearly",
        country,
      })
    : null;
  const displayedPriceLabel =
    isFree || !currentPrice
    ? new Intl.NumberFormat(locale, { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(0)
      : period === "yearly" && yearlyPrice
        ? formatSubscriptionPrice({ ...yearlyPrice, amountCents: Math.round(yearlyPrice.amountCents / 12) }, locale)
        : formatSubscriptionPrice(currentPrice, locale);
  const billedNote = isFree
    ? t("forever")
    : period === "yearly"
    ? t("billed_yearly", { price: yearlyPrice ? formatSubscriptionPrice(yearlyPrice, locale) : "" })
    : t("billed_monthly");
  const savings =
    period === "yearly" && monthlyPrice && yearlyPrice
      ? monthlyPrice.amountCents * 12 - yearlyPrice.amountCents
      : 0;
  const savingsLabel =
    yearlyPrice && savings > 0
      ? formatSubscriptionPrice({ ...yearlyPrice, amountCents: savings }, locale)
      : null;
  const retentionCopy =
    plan.tier === "pro"
      ? "Recupere pacientes sumidos e evite cancelamentos com lembretes, relatórios e reengajamento."
      : plan.tier === "master"
        ? "Apex CRM detecta risco de cancelamento, prepara mensagens e organiza a operação da equipe."
        : null;
  const upgradeHref = `/preferencias/plano/upgrade?tier=${plan.tier}&period=${period}${
    couponCode ? `&coupon=${encodeURIComponent(couponCode)}` : ""
  }`;

  return (
    <div
      className="relative bg-surface rounded-card border p-6 flex flex-col transition-all"
      style={{
        borderColor: isCurrent ? `rgb(${rgb} / 0.5)` : "var(--color-border)",
        boxShadow: isCurrent ? `0 0 32px -10px rgb(${rgb} / 0.45)` : undefined,
      }}
    >
      {isCurrent ? (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold rounded-full px-2.5 py-0.5 whitespace-nowrap"
          style={{
            background: `linear-gradient(135deg, rgb(${rgb}), rgb(${rgb} / 0.85))`,
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          <Star size={10} fill="currentColor" />
          {t("current_badge")}
        </span>
      ) : plan.badge ? (
        <span
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-wider font-semibold rounded-full px-2.5 py-0.5 whitespace-nowrap border"
          style={{
            background: `rgb(${rgb} / 0.12)`,
            borderColor: `rgb(${rgb} / 0.35)`,
            color: `rgb(${rgb})`,
          }}
        >
          {plan.badge}
        </span>
      ) : null}

      <div className="flex items-start gap-3 mb-4">
        <ApexyIconBadge
          icon={Icon}
          rgb={rgb}
          tone={apexyIconToneFromRgb(rgb)}
          size="lg"
          active={isCurrent}
        />
        <div className="min-w-0">
          <p className="text-lg font-semibold text-text-primary leading-tight">{plan.title}</p>
          <p className="text-[11px] text-text-muted mt-0.5">{plan.tagline}</p>
        </div>
      </div>

      <div className="mb-1">
        <p className="text-3xl font-bold text-text-primary leading-none" style={{ letterSpacing: "-0.02em" }}>
          {displayedPriceLabel}
          {!isFree && <span className="text-sm font-normal text-text-muted ml-1.5">{t("per_month")}</span>}
        </p>
      </div>
      <p className="text-[10px] text-text-muted/80 mb-1">{billedNote}</p>
      {savingsLabel && (
        <p className="text-[10px] font-medium mb-2" style={{ color: `rgb(${rgb})` }}>
          {t("saving_yearly", { amount: savingsLabel })}
        </p>
      )}
      {currentPrice && currentPrice.currency !== "BRL" && (
        <p className="text-[10px] text-text-muted/80 mb-2">
          {t("checkout_brazil", { price: formatCheckoutPrice(currentPrice) })}
        </p>
      )}
      {plan.perSeat && (
        <p className="text-[10px] text-text-muted/80 mb-2">
          {t("per_seat", {
            price: new Intl.NumberFormat(locale, {
              style: "currency",
              currency: currentPrice?.currency ?? "BRL",
              maximumFractionDigits: 0,
            }).format(plan.perSeat.price),
            label: plan.perSeat.label,
            included: plan.perSeat.included,
          })}
        </p>
      )}

      <p className="text-xs text-text-muted leading-relaxed mb-4 mt-1">{plan.description}</p>

      {retentionCopy && (
        <div
          className="mb-4 rounded-input border px-3 py-2 text-[11px] leading-relaxed"
          style={{
            background: `linear-gradient(135deg, rgb(${rgb} / 0.1), transparent 70%)`,
            borderColor: `rgb(${rgb} / 0.22)`,
            color: "var(--color-text-muted)",
          }}
        >
          <span className="font-semibold text-text-primary">Retenção:</span> {retentionCopy}
        </div>
      )}

      <ul className="space-y-2 mb-4 flex-1">
        {plan.features.map((f) => (
          <li key={f.label} className="text-sm flex items-start gap-2">
            <Check
              size={13}
              className="mt-0.5 flex-shrink-0"
              style={{ color: `rgb(${rgb})` }}
            />
            <span className={`min-w-0 ${f.strong ? "text-text-primary font-medium" : "text-text-muted"}`}>
              <span>{f.label}</span>
              {f.href && (
                <Link
                  href={f.href}
                  className="ml-1.5 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold align-middle hover:underline"
                  style={{ color: `rgb(${rgb})` }}
                >
                  {f.actionLabel ?? t("open")}
                  <ArrowRight size={10} />
                </Link>
              )}
            </span>
          </li>
        ))}
      </ul>

      {plan.limitations && plan.limitations.length > 0 && (
        <ul className="space-y-1.5 mb-4 pt-3 border-t border-[var(--color-hairline)]">
          {plan.limitations.map((l) => (
            <li key={l} className="text-[11px] flex items-start gap-2 text-text-muted/70">
              <X size={11} className="mt-0.5 flex-shrink-0 text-text-muted/40" />
              <span>{l}</span>
            </li>
          ))}
        </ul>
      )}

      {isCurrent ? (
        <button
          disabled
          className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-input py-2.5 cursor-default"
          style={{
            background: `rgb(${rgb} / 0.12)`,
            color: `rgb(${rgb})`,
            border: `1px solid rgb(${rgb} / 0.3)`,
          }}
        >
          <Star size={11} fill="currentColor" />
          {t("you_are_here")}
        </button>
      ) : isAbove ? (
        <Link
          href={upgradeHref}
          className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-input py-2.5 hover:opacity-90 transition-opacity"
          style={{
            background: `linear-gradient(135deg, rgb(${rgb}), rgb(${rgb} / 0.85))`,
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          {t("upgrade")} <ArrowRight size={12} />
        </Link>
      ) : (
        <button
          disabled
          className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold bg-transparent border border-[var(--color-border)] text-text-muted rounded-input py-2.5 cursor-default"
        >
          {t("included")}
        </button>
      )}
    </div>
  );
}

function EnterpriseCard() {
  const rgb = ENTERPRISE_RGB;
  return (
    <div
      className="relative bg-surface rounded-card border p-6 md:p-8"
      style={{
        borderColor: `rgb(${rgb} / 0.4)`,
        background: `linear-gradient(135deg, rgb(${rgb} / 0.06), transparent 70%), var(--color-surface)`,
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3 mb-3">
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                background: `linear-gradient(135deg, rgb(${rgb} / 0.22), rgb(${rgb} / 0.08))`,
                border: `1px solid rgb(${rgb} / 0.4)`,
                color: `rgb(${rgb})`,
              }}
            >
              <Crown size={18} strokeWidth={1.85} />
            </span>
            <div>
              <p className="text-lg font-semibold text-text-primary leading-tight">Sob medida</p>
              <p className="text-[11px]" style={{ color: `rgb(${rgb})` }}>
                Enterprise · projeto único
              </p>
            </div>
          </div>

          <p className="text-2xl font-bold text-text-primary leading-tight" style={{ letterSpacing: "-0.02em" }}>
            A partir de R$ 15.000
            <span className="block text-xs font-normal text-text-muted mt-0.5">setup único</span>
          </p>
          <p className="text-lg font-semibold text-text-primary mt-2 leading-tight" style={{ letterSpacing: "-0.01em" }}>
            + R$ 2.500
            <span className="text-xs font-normal text-text-muted ml-1">/mês</span>
          </p>
          <p className="text-[10px] text-text-muted/80 mt-1">infra dedicada + manutenção</p>

          <p className="text-xs text-text-muted leading-relaxed mt-4">
            Pra clínicas grandes, franquias ou times que precisam da Apex como solução proprietária —
            não compartilhada com outros profissionais.
          </p>
        </div>

        <div className="md:col-span-2">
          <p className="text-[10px] uppercase tracking-widest text-text-muted mb-3">O que está incluído</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
            {ENTERPRISE_FEATURES.map((f) => (
              <li key={f} className="text-sm flex items-start gap-2">
                <Check size={13} className="mt-0.5 flex-shrink-0" style={{ color: `rgb(${rgb})` }} />
                <span className="text-text-muted">{f}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3 mt-5">
            <a
              href="mailto:sales@example.com?subject=Apex%20Sob%20Medida%20-%20Orcamento"
              className="inline-flex items-center gap-2 text-xs font-semibold rounded-input px-4 py-2.5 hover:opacity-90 transition-opacity"
              style={{
                background: `linear-gradient(135deg, rgb(${rgb}), rgb(${rgb} / 0.85))`,
                color: "var(--color-on-primary, #0a0a0d)",
              }}
            >
              <Mail size={12} />
              Falar com vendas
            </a>
            <a
              href="https://wa.me/5500000000000?text=Quero%20saber%20mais%20sobre%20o%20Apex%20Sob%20Medida"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold rounded-input px-4 py-2.5 border border-[var(--color-border)] text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
            >
              WhatsApp
              <ArrowRight size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// APEX REWARDS — Programa de fidelidade (PROTAGONISTA)
// ============================================================================

interface EarnAction {
  icon: LucideIcon;
  label: string;
  points: number;
  cap?: string;
}

interface RedeemReward {
  icon: LucideIcon;
  label: string;
  points: number;
  highlight?: boolean;
}

interface RewardLevel {
  key: RewardLevelKey;
  name: string;
  minPoints: number;
  perk: string;
  icon: LucideIcon;
  rgb: string;
}

const EARN: EarnAction[] = [
  { icon: Heart, label: "Consulta confirmada via Apex", points: 5, cap: "até 100/mês" },
  { icon: Users, label: "Paciente novo via marketplace", points: 25 },
  { icon: Star, label: "Avaliação 5★ recebida do paciente", points: 50 },
  { icon: UserPlus, label: "Indicação aceita (vira Pro/Master)", points: 300 },
  { icon: Sparkles, label: "Conteúdo postado no catálogo", points: 500, cap: "até 2/mês" },
  { icon: TrendingUp, label: "Streak de 30 dias ativo", points: 200, cap: "mensal" },
  { icon: Award, label: "Mês completo como assinante", points: 25, cap: "loyalty" },
  { icon: Trophy, label: "Onboarding 100% completo", points: 100, cap: "1×" },
];

const REDEEM: RedeemReward[] = [
  { icon: MessageSquare, label: "+50 mensagens Apex Clínico", points: 500 },
  { icon: Rocket, label: "Boost marketplace 7 dias", points: 1500 },
  { icon: Wallet, label: "R$ 50 desconto na fatura", points: 2500, highlight: true },
  { icon: Award, label: "Badge Top Nutricionista no perfil", points: 6000 },
  { icon: Gift, label: "1 mês grátis no plano atual", points: 10000, highlight: true },
  { icon: Crown, label: "Upgrade Pro→Master por 30 dias", points: 15000 },
];

const LEVELS: RewardLevel[] = [
  { key: "bronze", name: "Bronze", minPoints: 0, perk: "Acesso ao programa", icon: Award, rgb: "180 130 80" },
  { key: "prata", name: "Prata", minPoints: 1000, perk: "+10% pontos em consultas", icon: Medal, rgb: "180 180 195" },
  { key: "ouro", name: "Ouro", minPoints: 5000, perk: "Boost marketplace permanente", icon: Trophy, rgb: "234 179 8" },
  { key: "platina", name: "Platina", minPoints: 20000, perk: "Acesso early + canal direto", icon: Gem, rgb: "212 245 106" },
];

type RewardsCopy = {
  status: string;
  headline: string;
  description: string;
  multiplierTitle: string;
  multiplierDetail: (tier: Tier) => string;
  earnTitle: string;
  redeemTitle: string;
  levelsTitle: string;
  zeroPoints: string;
  minPoints: (points: number) => string;
  pointsSuffix: string;
  earnLabels: string[];
  earnCaps: Array<string | null>;
  redeemLabels: string[];
  levelNames: string[];
  levelPerks: string[];
};

const REWARDS_COPY: Record<string, RewardsCopy> = {
  "pt-BR": {
    status: "programa ativo · missões, indicação e resgates",
    headline: "Você cresce, a gente recompensa.",
    description: "Cada consulta atendida, paciente trazido, conteúdo criado e indicação ativada vira pontos Apex. Troque por créditos de IA, desconto na fatura, boost no marketplace ou meses grátis. É um ciclo de valor: você cresce, a plataforma cresce junto.",
    multiplierTitle: "Seu multiplicador",
    multiplierDetail: (tier) => `em todos os pontos ganhos no plano ${tier}`,
    earnTitle: "Como ganhar pontos",
    redeemTitle: "Como trocar",
    levelsTitle: "Níveis e perks",
    zeroPoints: "A partir de 0 pts",
    minPoints: (points) => `${fmtBRL(points)}+ pts`,
    pointsSuffix: "pts",
    earnLabels: [
      "Consulta confirmada via Apex",
      "Paciente novo via marketplace",
      "Avaliação 5★ recebida do paciente",
      "Indicação aceita (vira Pro/Master)",
      "Conteúdo postado no catálogo",
      "Streak de 30 dias ativo",
      "Mês completo como assinante",
      "Onboarding 100% completo",
    ],
    earnCaps: ["até 100/mês", null, null, null, "até 2/mês", "mensal", "loyalty", "1×"],
    redeemLabels: [
      "+50 mensagens Apex Clínico",
      "Boost marketplace por 7 dias",
      "R$ 50 de desconto na fatura",
      "Badge Top Nutricionista no perfil",
      "1 mês grátis no plano atual",
      "Upgrade Pro para Master por 30 dias",
    ],
    levelNames: ["Bronze", "Prata", "Ouro", "Platina"],
    levelPerks: ["Acesso ao programa", "+10% pontos em consultas", "Boost marketplace permanente", "Acesso early + canal direto"],
  },
  en: {
    status: "active program · missions, referrals and redemptions",
    headline: "You grow, we reward you.",
    description: "Every appointment served, patient acquired, content published, and referral activated becomes Apex points. Redeem them for AI credits, invoice discounts, marketplace boosts, or free months. It is a value loop: you grow, and the platform grows with you.",
    multiplierTitle: "Your multiplier",
    multiplierDetail: (tier) => `on every point earned on the ${tier} plan`,
    earnTitle: "How to earn points",
    redeemTitle: "How to redeem",
    levelsTitle: "Levels and perks",
    zeroPoints: "Starting at 0 pts",
    minPoints: (points) => `${fmtBRL(points, "en")}+ pts`,
    pointsSuffix: "pts",
    earnLabels: [
      "Confirmed appointment via Apex",
      "New patient from marketplace",
      "5-star review received from a patient",
      "Accepted referral that becomes Pro/Master",
      "Content published in the catalog",
      "Active 30-day streak",
      "Full month as a subscriber",
      "100% onboarding completed",
    ],
    earnCaps: ["up to 100/month", null, null, null, "up to 2/month", "monthly", "loyalty", "1×"],
    redeemLabels: [
      "+50 Apex Clinical messages",
      "7-day marketplace boost",
      "R$50 invoice discount",
      "Top Nutritionist badge on profile",
      "1 free month on current plan",
      "Upgrade Pro to Master for 30 days",
    ],
    levelNames: ["Bronze", "Silver", "Gold", "Platinum"],
    levelPerks: ["Program access", "+10% points on appointments", "Permanent marketplace boost", "Early access + direct channel"],
  },
  es: {
    status: "programa activo · misiones, referidos y canjes",
    headline: "Tú creces, nosotros te recompensamos.",
    description: "Cada consulta atendida, paciente captado, contenido publicado e invitación activada se convierte en puntos Apex. Canjéalos por créditos de IA, descuentos en factura, boost en el marketplace o meses gratis.",
    multiplierTitle: "Tu multiplicador",
    multiplierDetail: (tier) => `en todos los puntos ganados en el plan ${tier}`,
    earnTitle: "Cómo ganar puntos",
    redeemTitle: "Cómo canjear",
    levelsTitle: "Niveles y beneficios",
    zeroPoints: "Desde 0 pts",
    minPoints: (points) => `${fmtBRL(points, "es")}+ pts`,
    pointsSuffix: "pts",
    earnLabels: [
      "Consulta confirmada vía Apex",
      "Paciente nuevo vía marketplace",
      "Reseña de 5★ recibida",
      "Referido aceptado que pasa a Pro/Master",
      "Contenido publicado en el catálogo",
      "Racha activa de 30 días",
      "Mes completo como suscriptor",
      "Onboarding 100% completado",
    ],
    earnCaps: ["hasta 100/mes", null, null, null, "hasta 2/mes", "mensual", "loyalty", "1×"],
    redeemLabels: [
      "+50 mensajes Apex Clínico",
      "Boost marketplace por 7 días",
      "R$ 50 de descuento en factura",
      "Insignia Top Nutricionista en el perfil",
      "1 mes gratis en el plan actual",
      "Upgrade Pro a Master por 30 días",
    ],
    levelNames: ["Bronce", "Plata", "Oro", "Platino"],
    levelPerks: ["Acceso al programa", "+10% puntos en consultas", "Boost marketplace permanente", "Acceso anticipado + canal directo"],
  },
  fr: {
    status: "programme actif · missions, parrainages et récompenses",
    headline: "Vous progressez, nous vous récompensons.",
    description: "Chaque consultation réalisée, patient acquis, contenu publié et parrainage activé devient des points Apex. Échangez-les contre des crédits IA, remises de facture, boosts marketplace ou mois gratuits.",
    multiplierTitle: "Votre multiplicateur",
    multiplierDetail: (tier) => `sur tous les points gagnés avec le forfait ${tier}`,
    earnTitle: "Comment gagner des points",
    redeemTitle: "Comment échanger",
    levelsTitle: "Niveaux et avantages",
    zeroPoints: "À partir de 0 pts",
    minPoints: (points) => `${fmtBRL(points, "fr")}+ pts`,
    pointsSuffix: "pts",
    earnLabels: [
      "Consultation confirmée via Apex",
      "Nouveau patient via marketplace",
      "Avis 5★ reçu d'un patient",
      "Parrainage accepté vers Pro/Master",
      "Contenu publié dans le catalogue",
      "Série active de 30 jours",
      "Mois complet comme abonné",
      "Onboarding terminé à 100%",
    ],
    earnCaps: ["jusqu'à 100/mois", null, null, null, "jusqu'à 2/mois", "mensuel", "loyalty", "1×"],
    redeemLabels: [
      "+50 messages Apex Clinique",
      "Boost marketplace 7 jours",
      "50 R$ de remise sur facture",
      "Badge Top Nutritionniste sur le profil",
      "1 mois gratuit sur le forfait actuel",
      "Upgrade Pro vers Master pendant 30 jours",
    ],
    levelNames: ["Bronze", "Argent", "Or", "Platine"],
    levelPerks: ["Accès au programme", "+10% de points sur les consultations", "Boost marketplace permanent", "Accès anticipé + canal direct"],
  },
  de: {
    status: "aktives Programm · Missionen, Empfehlungen und Prämien",
    headline: "Sie wachsen, wir belohnen Sie.",
    description: "Jeder betreute Termin, neue Patient, veröffentlichte Inhalt und aktivierte Empfehlung wird zu Apex-Punkten. Diese lassen sich gegen KI-Credits, Rechnungsrabatte, Marketplace-Boosts oder Gratis-Monate einlösen.",
    multiplierTitle: "Ihr Multiplikator",
    multiplierDetail: (tier) => `auf alle Punkte im ${tier}-Tarif`,
    earnTitle: "So sammeln Sie Punkte",
    redeemTitle: "So lösen Sie Punkte ein",
    levelsTitle: "Stufen und Vorteile",
    zeroPoints: "Ab 0 Pkt.",
    minPoints: (points) => `${fmtBRL(points, "de")}+ Pkt.`,
    pointsSuffix: "Pkt.",
    earnLabels: [
      "Bestätigter Termin über Apex",
      "Neuer Patient über Marketplace",
      "5-Sterne-Bewertung vom Patienten",
      "Akzeptierte Empfehlung zu Pro/Master",
      "Inhalt im Katalog veröffentlicht",
      "Aktive 30-Tage-Serie",
      "Voller Monat als Abonnent",
      "Onboarding zu 100% abgeschlossen",
    ],
    earnCaps: ["bis 100/Monat", null, null, null, "bis 2/Monat", "monatlich", "loyalty", "1×"],
    redeemLabels: [
      "+50 Apex Clinical Nachrichten",
      "Marketplace-Boost für 7 Tage",
      "R$ 50 Rechnungsrabatt",
      "Top-Ernährungsberater Badge im Profil",
      "1 Gratis-Monat im aktuellen Tarif",
      "Upgrade Pro zu Master für 30 Tage",
    ],
    levelNames: ["Bronze", "Silber", "Gold", "Platin"],
    levelPerks: ["Programmzugang", "+10% Punkte auf Termine", "Dauerhafter Marketplace-Boost", "Early Access + direkter Kanal"],
  },
  "zh-CN": {
    status: "计划已启用 · 任务、推荐与兑换",
    headline: "你的成长，值得奖励。",
    description: "每一次服务、获客、内容发布和推荐激活都会转换为 Apex 积分。积分可兑换 AI 额度、账单折扣、市场推广加速或免费月份。",
    multiplierTitle: "你的倍数",
    multiplierDetail: (tier) => `适用于 ${tier} 计划获得的所有积分`,
    earnTitle: "如何赚取积分",
    redeemTitle: "如何兑换",
    levelsTitle: "等级与权益",
    zeroPoints: "0 积分起",
    minPoints: (points) => `${fmtBRL(points, "zh-CN")}+ 积分`,
    pointsSuffix: "积分",
    earnLabels: [
      "通过 Apex 确认咨询",
      "来自市场的新患者",
      "收到患者 5★ 评价",
      "推荐成功升级 Pro/Master",
      "在目录发布内容",
      "保持 30 天连续活跃",
      "完成一个订阅月",
      "100% 完成入门流程",
    ],
    earnCaps: ["最多 100/月", null, null, null, "最多 2/月", "每月", "loyalty", "1×"],
    redeemLabels: [
      "+50 条 Apex Clinical 消息",
      "市场推广加速 7 天",
      "账单立减 R$50",
      "资料页 Top Nutritionist 徽章",
      "当前计划免费 1 个月",
      "Pro 升级 Master 30 天",
    ],
    levelNames: ["青铜", "白银", "黄金", "铂金"],
    levelPerks: ["进入奖励计划", "咨询积分 +10%", "永久市场推广加速", "抢先体验 + 直接通道"],
  },
};

function getRewardsCopy(locale: string) {
  return REWARDS_COPY[locale] ?? REWARDS_COPY["pt-BR"];
}

function RewardsHero({
  currentTier,
  locale,
  balance,
}: {
  currentTier: Tier;
  locale: string;
  balance: RewardsBalanceSnapshot | null;
}) {
  const copy = getRewardsCopy(locale);
  const multiplier = currentTier === "master" ? "2×" : currentTier === "pro" ? "1.5×" : "1×";
  const tierColor =
    currentTier === "master" ? "168 85 247" : currentTier === "pro" ? "var(--color-primary-rgb)" : "245 158 11";

  return (
    <div
      className="relative rounded-card border overflow-hidden"
      style={{
        borderColor: "rgb(212 175 95 / 0.35)",
        background:
          "radial-gradient(ellipse at top right, rgb(212 175 95 / 0.08), transparent 50%), radial-gradient(ellipse at bottom left, rgb(168 85 247 / 0.06), transparent 50%), var(--color-surface)",
      }}
    >
      {/* Pill de destaque */}
      <div className="px-6 md:px-8 pt-6 md:pt-8 pb-2">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold rounded-full px-2.5 py-1"
            style={{
              background: "linear-gradient(135deg, rgb(212 175 95 / 0.2), rgb(168 85 247 / 0.15))",
              border: "1px solid rgb(212 175 95 / 0.4)",
              color: "rgb(212 175 95)",
            }}
          >
            <Coins size={11} />
            Apex Rewards
          </span>
          <span className="text-[10px] uppercase tracking-wider text-text-muted">
            {copy.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-4 items-start">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-text-primary leading-tight" style={{ letterSpacing: "-0.02em" }}>
              {copy.headline}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed mt-2 max-w-2xl">
              {copy.description}
            </p>
          </div>

          <div className="space-y-3">
            <div
              className="rounded-card p-4"
              style={{
                background: `linear-gradient(135deg, rgb(${tierColor} / 0.12), rgb(${tierColor} / 0.04))`,
                border: `1px solid rgb(${tierColor} / 0.3)`,
              }}
            >
              <p className="text-[10px] uppercase tracking-widest text-text-muted">{copy.multiplierTitle}</p>
              <p
                className="text-3xl font-bold leading-none mt-1"
                style={{ color: `rgb(${tierColor})`, letterSpacing: "-0.02em" }}
              >
                {multiplier}
              </p>
              <p className="text-[11px] text-text-muted mt-1.5">
                {copy.multiplierDetail(currentTier)}
              </p>
            </div>
            <RewardLevelProgress balance={balance} locale={locale} />
          </div>
        </div>
      </div>

      {/* 2 colunas: Como ganhar | Como trocar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--color-border)] mt-6">
        <RewardsEarn copy={copy} />
        <RewardsRedeem copy={copy} balance={balance} />
      </div>

      {/* Níveis horizontais */}
      <div className="px-6 md:px-8 py-6 border-t border-[var(--color-border)] bg-[var(--material-card)]/30">
        <div className="flex items-center gap-2 mb-4">
          <Trophy size={14} className="text-brand-primary" />
          <p className="text-[10px] uppercase tracking-widest text-text-muted">{copy.levelsTitle}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {LEVELS.map((lv, index) => (
            <div
              key={lv.name}
              className="rounded-card p-3 transition-all hover:scale-[1.02]"
              style={{
                background: `linear-gradient(135deg, rgb(${lv.rgb} / 0.08), transparent 80%)`,
                border: `1px solid rgb(${lv.rgb} / 0.2)`,
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <ApexyIconBadge
                  icon={lv.icon}
                  rgb={lv.rgb}
                  tone={apexyIconToneFromRgb(lv.rgb)}
                  size="xs"
                  active
                />
                <span className="text-sm font-semibold" style={{ color: `rgb(${lv.rgb})` }}>
                  {copy.levelNames[index] ?? lv.name}
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted/80 mb-1">
                {lv.minPoints === 0 ? copy.zeroPoints : copy.minPoints(lv.minPoints)}
              </p>
              <p className="text-[11px] text-text-muted leading-snug">{copy.levelPerks[index] ?? lv.perk}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Programa de Indicação */}
      <ReferralBlock />
    </div>
  );
}

function RewardLevelProgress({
  balance,
  locale,
}: {
  balance: RewardsBalanceSnapshot | null;
  locale: string;
}) {
  if (!balance) {
    return (
      <div
        className="rounded-card border p-4"
        style={{
          background: "linear-gradient(135deg, rgb(180 180 195 / 0.08), rgb(212 245 106 / 0.03))",
          borderColor: "rgb(180 180 195 / 0.22)",
        }}
      >
        <p className="text-[10px] uppercase tracking-widest text-text-muted">Proximo nivel</p>
        <p className="mt-1 text-sm font-semibold text-text-primary">Conectando seu saldo Rewards...</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-brand-primary/60" />
        </div>
      </div>
    );
  }

  const currentKey = balance?.level ?? "bronze";
  const currentIndex = Math.max(0, LEVELS.findIndex((level) => level.key === currentKey));
  const current = LEVELS[currentIndex] ?? LEVELS[0];
  const nextKey = balance?.next.next ?? LEVELS[currentIndex + 1]?.key ?? null;
  const next = nextKey ? LEVELS.find((level) => level.key === nextKey) ?? null : null;
  const lifetime = balance?.lifetimePoints ?? 0;
  const total = balance?.totalPoints ?? 0;
  const range = next ? Math.max(1, next.minPoints - current.minPoints) : 1;
  const progress = next ? Math.min(100, Math.max(0, ((lifetime - current.minPoints) / range) * 100)) : 100;
  const pointsToNext = next ? Math.max(0, next.minPoints - lifetime) : 0;

  return (
    <div
      className="rounded-card border p-4"
      style={{
        background: "linear-gradient(135deg, rgb(180 180 195 / 0.12), rgb(212 245 106 / 0.04))",
        borderColor: "rgb(180 180 195 / 0.28)",
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-text-muted">Proximo nivel</p>
          <p className="mt-1 text-sm font-semibold text-text-primary">
            {next ? `Faltam ${fmtBRL(pointsToNext, locale)} pts para ${next.name}` : "Voce ja esta no topo"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-text-primary tabular-nums">{fmtBRL(total, locale)}</p>
          <p className="text-[10px] uppercase tracking-wider text-text-muted">{current.name}</p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
        <div
          className="h-full rounded-full bg-brand-primary shadow-[0_0_14px_rgb(var(--color-primary-rgb)_/_0.45)] transition-[width] duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="mt-2 text-[10px] text-text-muted/80">
        Saldo estimado em credits: R$ {(balance?.estimatedBRL ?? 0).toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
      </p>
    </div>
  );
}

function RewardsEarn({ copy }: { copy: RewardsCopy }) {
  return (
    <div className="bg-surface px-6 md:px-7 py-5">
      <div className="flex items-center gap-2 mb-4">
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center"
          style={{
            background: "rgb(212 175 95 / 0.15)",
            border: "1px solid rgb(212 175 95 / 0.35)",
            color: "rgb(212 175 95)",
          }}
        >
          <Coins size={13} />
        </span>
        <p className="text-sm font-semibold text-text-primary">{copy.earnTitle}</p>
      </div>
      <ul className="space-y-2.5">
        {EARN.map((e, index) => {
          const Icon = e.icon;
          const label = copy.earnLabels[index] ?? e.label;
          const cap = copy.earnCaps[index] === undefined ? e.cap : copy.earnCaps[index];
          return (
            <li key={`${e.points}-${index}`} className="flex items-start gap-3">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{
                  background: "rgb(212 175 95 / 0.1)",
                  color: "rgb(212 175 95)",
                }}
              >
                <Icon size={12} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm text-text-primary">{label}</p>
                  <p className="text-sm font-semibold tabular-nums whitespace-nowrap" style={{ color: "rgb(212 175 95)" }}>
                    +{fmtBRL(e.points)}
                  </p>
                </div>
                {cap && <p className="text-[10px] text-text-muted/70 mt-0.5">{cap}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RewardsRedeem({ copy, balance }: { copy: RewardsCopy; balance: RewardsBalanceSnapshot | null }) {
  const availablePoints = balance?.totalPoints ?? 0;
  const hasBalance = !!balance;
  return (
    <div className="bg-surface px-6 md:px-7 py-5">
      <div className="flex items-center gap-2 mb-4">
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center"
          style={{
            background: "rgb(168 85 247 / 0.15)",
            border: "1px solid rgb(168 85 247 / 0.35)",
            color: "rgb(168 85 247)",
          }}
        >
          <Gift size={13} />
        </span>
        <p className="text-sm font-semibold text-text-primary">{copy.redeemTitle}</p>
      </div>
      <ul className="space-y-2.5">
        {REDEEM.map((r, index) => {
          const Icon = r.icon;
          const label = copy.redeemLabels[index] ?? r.label;
          const canRedeem = hasBalance && availablePoints >= r.points;
          const missing = Math.max(0, r.points - availablePoints);
          return (
            <li
              key={`${r.points}-${index}`}
              className={`flex items-start gap-3 ${r.highlight || canRedeem ? "rounded-input -mx-2 px-2 py-1.5" : ""}`}
              style={
                canRedeem
                  ? { background: "rgb(var(--color-primary-rgb) / 0.08)", border: "1px solid rgb(var(--color-primary-rgb) / 0.22)" }
                  : r.highlight
                    ? { background: "rgb(168 85 247 / 0.06)", border: "1px solid rgb(168 85 247 / 0.2)" }
                  : undefined
              }
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{
                  background: "rgb(168 85 247 / 0.1)",
                  color: "rgb(168 85 247)",
                }}
              >
                <Icon size={12} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`text-sm ${r.highlight ? "text-text-primary font-medium" : "text-text-primary"}`}>
                    {label}
                  </p>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums whitespace-nowrap" style={{ color: canRedeem ? "rgb(var(--color-primary-rgb))" : "rgb(168 85 247)" }}>
                      {fmtBRL(r.points)} {copy.pointsSuffix}
                    </p>
                    <Link
                      href="/recompensas"
                      className={`mt-1 inline-flex items-center justify-end text-[10px] font-semibold uppercase tracking-wider ${
                        canRedeem ? "text-brand-primary hover:underline" : "text-text-muted/55"
                      }`}
                    >
                      {!hasBalance ? "ver saldo" : canRedeem ? "Resgatar agora" : `faltam ${fmtBRL(missing)} pts`}
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface ReferralData {
  code: string | null;
  invited: number;
  registered: number;
  converted: number;
  totalCreditBRL: number;
  bonusFreeMonthThreshold: number;
  bonusFreeMonthEligible: boolean;
}

function ReferralBlock() {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/rewards/referral', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.enabled && j.stats) {
          setData({
            code: j.stats.referralCode,
            invited: j.stats.invited,
            registered: j.stats.registered,
            converted: j.stats.converted,
            totalCreditBRL: j.stats.totalCreditBRL,
            bonusFreeMonthThreshold: j.stats.bonusFreeMonthThreshold,
            bonusFreeMonthEligible: j.stats.bonusFreeMonthEligible,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Quando programa desligado ou sem doctor row: mostra placeholder com código exemplo
  const code = data?.code ?? 'APEX-INDICA15';
  const enabled = !!data?.code;
  const shareUrl = enabled
    ? `https://apexy.com.br/indique?ref=${code}`
    : '';
  const referralMessage = enabled
    ? `Oi! Estou usando a Apexy no meu consultorio e ela me ajudou muito a organizar pacientes, agenda, planos e automacoes de retencao. Se voce se cadastrar pelo meu link, ganha 10% OFF na primeira fatura: ${shareUrl}`
    : "";

  async function copy() {
    if (!enabled) return;
    try {
      await navigator.clipboard?.writeText(shareUrl || code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignored */
    }
  }

  async function copyMessage() {
    if (!enabled) return;
    try {
      await navigator.clipboard?.writeText(referralMessage);
      setMessageCopied(true);
      setTimeout(() => setMessageCopied(false), 2000);
    } catch {
      /* ignored */
    }
  }

  async function sharePreparedMessage() {
    if (!enabled) return;
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await (navigator as Navigator & { share: (data: ShareData) => Promise<void> }).share({
          title: 'Apexy para nutricionistas',
          text: referralMessage,
          url: shareUrl,
        });
        setShared(true);
        setTimeout(() => setShared(false), 2000);
        return;
      } catch {
        /* fallback */
      }
    }
    // Fallback: WhatsApp
    window.open(`https://wa.me/?text=${encodeURIComponent(referralMessage)}`, '_blank');
  }

  return (
    <div className="px-6 md:px-8 py-6 border-t border-[var(--color-border)] space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-4 items-center">
        <span
          className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, rgb(212 175 95 / 0.2), rgb(168 85 247 / 0.15))",
            border: "1px solid rgb(212 175 95 / 0.35)",
            color: "rgb(212 175 95)",
          }}
        >
          <Share2 size={20} strokeWidth={1.85} />
        </span>
        <div>
          <p className="text-sm font-semibold text-text-primary">Indique um colega · ganhem juntos</p>
          <p className="text-xs text-text-muted leading-relaxed mt-0.5">
            Você ganha <strong className="text-text-primary">R$ 30 + 300 pts</strong> quando o indicado vira Pro/Master.
            Ele ganha <strong className="text-text-primary">10% off na 1ª fatura</strong>. A partir de 5 indicados pagantes:
            <strong className="text-text-primary"> 1 mês grátis bônus</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <code
            className={`text-xs bg-background border rounded-input px-3 py-2 font-mono ${
              enabled ? 'text-text-primary border-[var(--color-border)]' : 'text-text-muted/60 border-[var(--color-border)]'
            }`}
          >
            {loading ? '...' : code}
          </code>
          <button
            onClick={copy}
            disabled={!enabled || loading}
            className="text-xs font-semibold bg-brand-primary text-on-primary rounded-input px-3 py-2 disabled:opacity-50 active:scale-[0.98] transition-transform whitespace-nowrap"
            title={enabled ? 'Copiar link de indicação' : 'Gerando seu código de indicação'}
          >
            {!enabled ? 'Gerando...' : copied ? 'Copiado!' : 'Copiar link'}
          </button>
          {enabled && (
            <button
              onClick={() => setMessageOpen(true)}
              className="text-xs font-semibold bg-transparent border border-[var(--color-border)] text-text-primary rounded-input px-3 py-2 hover:border-[var(--color-border-mid)] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              Mensagem pronta
            </button>
          )}
        </div>
      </div>

      {/* Stats de indicação — só renderiza quando programa ligado E há ações */}
      {enabled && data && (data.invited > 0 || data.converted > 0) && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-[var(--color-hairline)]">
          <ReferralStat label="Indicações" value={data.invited.toString()} />
          <ReferralStat label="Cadastraram" value={data.registered.toString()} />
          <ReferralStat label="Pagantes" value={data.converted.toString()} highlight />
          <ReferralStat
            label="Créditos ganhos"
            value={`R$ ${data.totalCreditBRL.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
          />
        </div>
      )}

      {enabled && data && data.converted > 0 && data.converted < data.bonusFreeMonthThreshold && (
        <p className="text-[11px] text-text-muted/80 text-center">
          Faltam <strong style={{ color: 'rgb(212 175 95)' }}>{data.bonusFreeMonthThreshold - data.converted}</strong> indicações pagantes pra ganhar 1 mês grátis bônus.
        </p>
      )}
      {enabled && data?.bonusFreeMonthEligible && (
        <p className="text-[11px] font-semibold text-center" style={{ color: 'rgb(212 175 95)' }}>
          Você já desbloqueou o bônus de mês grátis. Será creditado na próxima renovação.
        </p>
      )}

      {messageOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          onClick={() => setMessageOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-card border border-[var(--color-border)] bg-surface p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-text-primary">Mensagem pronta para indicar</p>
                <p className="mt-1 text-xs text-text-muted">
                  Ajuste se quiser e envie direto para colegas pelo WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMessageOpen(false)}
                className="rounded-full border border-[var(--color-border)] p-1.5 text-text-muted transition-colors hover:text-text-primary"
                aria-label="Fechar"
              >
                <X size={14} />
              </button>
            </div>

            <div className="rounded-card border border-[var(--color-border)] bg-background/70 p-4 text-sm leading-relaxed text-text-primary">
              {referralMessage}
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={copyMessage}
                className="inline-flex items-center justify-center gap-2 rounded-input border border-[var(--color-border)] px-4 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-[var(--color-border-mid)]"
              >
                {messageCopied ? "Copiado!" : "Copiar texto"}
              </button>
              <button
                type="button"
                onClick={sharePreparedMessage}
                className="inline-flex items-center justify-center gap-2 rounded-input bg-brand-primary px-4 py-2 text-xs font-semibold text-on-primary transition-transform active:scale-[0.98]"
              >
                {shared ? "Compartilhado!" : "Enviar agora"}
                <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReferralStat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className="rounded-card border px-3 py-2.5 text-center"
      style={{
        borderColor: highlight ? 'rgb(212 175 95 / 0.3)' : 'var(--color-border)',
        background: highlight ? 'rgb(212 175 95 / 0.06)' : 'transparent',
      }}
    >
      <p
        className="text-lg font-bold tabular-nums leading-none"
        style={{
          color: highlight ? 'rgb(212 175 95)' : 'var(--color-text)',
          letterSpacing: '0',
        }}
      >
        {value}
      </p>
      <p className="text-[10px] uppercase tracking-wider text-text-muted/70 mt-1">{label}</p>
    </div>
  );
}

// ============================================================================
// ROI Calculator
// ============================================================================

interface CalcResult {
  recommendedTier: Tier;
  reason: string;
  planCost: number;
  revenue: number;
  costPctOfRevenue: number;
  hoursSavedPerMonth: number;
  monthlyManualCost: number;
  monthlySavings: number;
  payoffConsults: number;
  estimatedPointsPerMonth: number;
}

function calculateROI(patients: number, avgPrice: number, consultsPerPatient: number): CalcResult {
  const consultsPerMonth = patients * consultsPerPatient;
  const revenue = consultsPerMonth * avgPrice;

  const recommendedTier: Tier = patients <= 5 ? "free" : patients <= 30 ? "pro" : "master";
  const reason =
    recommendedTier === "free"
      ? "Free atende até 5 pacientes ativos sem custo."
      : recommendedTier === "pro"
      ? "Pro libera pacientes ilimitados e catálogo de marcas."
      : "Master inclui multi-profissionais, branding e Apex ilimitado.";

  const planCost = recommendedTier === "free" ? 0 : recommendedTier === "pro" ? 79 : 199;
  const costPctOfRevenue = revenue > 0 ? (planCost / revenue) * 100 : 0;

  const hoursSavedPerMonth = (consultsPerMonth * 8) / 60 + 2;
  const monthlyManualCost =
    patients <= 5 ? 0 : patients >= 30 ? 1800 : Math.round(((patients - 5) / 25) * 1800);
  const monthlySavings = monthlyManualCost - planCost;
  const payoffConsults = planCost === 0 ? 0 : Math.ceil(planCost / Math.max(avgPrice, 1));

  // Apex Rewards estimate: 5 pts × consulta (cap 100/mês) × multiplicador.
  // Não inclui ações esporádicas (indicação, conteúdo) — só baseline conservador.
  const multiplier = recommendedTier === "master" ? 2 : recommendedTier === "pro" ? 1.5 : 1;
  const consultsCapped = Math.min(consultsPerMonth, 100);
  const estimatedPointsPerMonth = Math.round(consultsCapped * 5 * multiplier);

  return {
    recommendedTier,
    reason,
    planCost,
    revenue,
    costPctOfRevenue,
    hoursSavedPerMonth,
    monthlyManualCost,
    monthlySavings,
    payoffConsults,
    estimatedPointsPerMonth,
  };
}

function ROICalculator() {
  const [patients, setPatients] = useState(15);
  const [avgPrice, setAvgPrice] = useState(150);
  const [consultsPerPatient, setConsultsPerPatient] = useState(1.5);

  const r = useMemo(
    () => calculateROI(patients, avgPrice, consultsPerPatient),
    [patients, avgPrice, consultsPerPatient]
  );

  const tierMeta: Record<Tier, { label: string; rgb: string; icon: LucideIcon }> = {
    free: { label: "Free", rgb: "245 158 11", icon: Zap },
    pro: { label: "Pro", rgb: "var(--color-primary-rgb)", icon: Sparkles },
    master: { label: "Master", rgb: "168 85 247", icon: Crown },
  };
  const meta = tierMeta[r.recommendedTier];
  const Icon = meta.icon;

  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-1">
        <Calculator size={14} className="text-brand-primary" />
        <p className="text-sm font-semibold text-text-primary">Calculadora de valor</p>
      </div>
      <p className="text-xs text-text-muted mb-5">
        Quantos pacientes você atende? A gente recomenda o plano ideal e mostra quanto economiza.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-4">
          <RangeField label="Pacientes ativos" value={patients} min={1} max={100} step={1} valueLabel={`${patients}${patients === 100 ? "+" : ""}`} onChange={setPatients} />
          <RangeField label="Preço médio da consulta" value={avgPrice} min={80} max={400} step={10} valueLabel={`R$ ${avgPrice}`} onChange={setAvgPrice} />
          <RangeField label="Consultas por paciente/mês" value={consultsPerPatient} min={0.5} max={4} step={0.5} valueLabel={consultsPerPatient.toString().replace(".", ",")} onChange={setConsultsPerPatient} />
        </div>

        <div
          className="rounded-card p-5"
          style={{
            background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.08), transparent 60%)`,
            border: `1px solid rgb(${meta.rgb} / 0.3)`,
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                background: `rgb(${meta.rgb} / 0.18)`,
                border: `1px solid rgb(${meta.rgb} / 0.4)`,
                color: `rgb(${meta.rgb})`,
              }}
            >
              <Icon size={13} strokeWidth={2} />
            </span>
            <span className="text-[10px] uppercase tracking-widest text-text-muted">Recomendado</span>
            <span className="text-sm font-semibold" style={{ color: `rgb(${meta.rgb})` }}>
              {meta.label}
            </span>
          </div>

          <p className="text-xs text-text-muted leading-relaxed mb-4">{r.reason}</p>

          <div className="space-y-2.5">
            <ROIRow label="Receita estimada" value={`R$ ${fmtBRL(r.revenue)}/mês`} />
            <ROIRow label="Custo do plano" value={r.planCost === 0 ? "Grátis" : `R$ ${r.planCost}/mês`} hint={r.costPctOfRevenue > 0 ? `${r.costPctOfRevenue.toFixed(1)}% da receita` : undefined} />
            <ROIRow label="Tempo economizado" value={`~${r.hoursSavedPerMonth.toFixed(1)}h/mês`} hint="com Apex automatizando follow-up, planos e cobrança" />
            <ROIRow label="Apex Rewards/mês" value={`~${fmtBRL(r.estimatedPointsPerMonth)} pts`} hint={`acumule pra trofies: 6k = badge, 10k = mês grátis, 15k = Master 30d`} />
            {r.monthlyManualCost > 0 && (
              <ROIRow label="Custo equivalente manual" value={`R$ ${fmtBRL(r.monthlyManualCost)}/mês`} hint="secretária part-time + planilhas" />
            )}
            {r.monthlySavings > 0 && (
              <div className="mt-3 pt-3 border-t border-[var(--color-hairline)] flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted">Você economiza</span>
                <span className="text-base font-bold" style={{ color: `rgb(${meta.rgb})` }}>
                  R$ {fmtBRL(r.monthlySavings)}/mês
                </span>
              </div>
            )}
            {r.payoffConsults > 0 && (
              <p className="text-[11px] text-text-muted/80">
                Plano se paga em <span style={{ color: `rgb(${meta.rgb})` }}>{r.payoffConsults} {r.payoffConsults === 1 ? "consulta" : "consultas"}</span> a mais por mês.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeField({
  label, value, min, max, step, valueLabel, onChange,
}: {
  label: string; value: number; min: number; max: number; step: number; valueLabel: string; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs text-text-muted">{label}</label>
        <span className="text-sm font-semibold text-text-primary tabular-nums">{valueLabel}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-brand-primary cursor-pointer" />
    </div>
  );
}

function ROIRow({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-text-muted">{label}</span>
        <span className="text-sm font-medium text-text-primary tabular-nums">{value}</span>
      </div>
      {hint && <p className="text-[10px] text-text-muted/70 mt-0.5">{hint}</p>}
    </div>
  );
}

// ============================================================================
// ComparisonTable, CompetitorComparison, ROIBlock, RoadmapPerTier, Coupon, FAQ, TrustSignals, MobileSticky
// ============================================================================

const COMPARISON_FILTERS: { key: ComparisonCategory; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "ai", label: "Recursos de IA" },
  { key: "crm", label: "Gestão & CRM" },
  { key: "automation", label: "Automações" },
];

function ComparisonTable({ currentTier }: { currentTier: Tier }) {
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState<ComparisonCategory>("all");
  const filtered =
    category === "all"
      ? COMPARISON_ROWS
      : COMPARISON_ROWS.filter((row) => row.category === category);
  const visible = expanded ? filtered : filtered.slice(0, 6);
  const cellRender = (v: string | boolean) => {
    if (v === true) return <Check size={13} className="text-brand-primary mx-auto" />;
    if (v === false) return <Minus size={13} className="text-text-muted/40 mx-auto" />;
    return <span className="text-xs text-text-muted">{v}</span>;
  };
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-semibold text-text-primary">Compare todos os recursos</p>
            <p className="text-xs text-text-muted mt-0.5">Filtre pelo que mais trava sua decisão: IA, gestão ou automação.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMPARISON_FILTERS.map((filter) => {
              const active = category === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => {
                    setCategory(filter.key);
                    setExpanded(false);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                    active
                      ? "border-brand-primary/50 bg-brand-primary-soft-10 text-brand-primary"
                      : "border-[var(--color-border)] text-text-muted hover:text-text-primary"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-widest text-text-muted border-b border-[var(--color-border)]">
              <th className="text-left px-5 py-3 font-medium">Recurso</th>
              <th className={`px-3 py-3 font-medium ${currentTier === "free" ? "text-text-primary" : ""}`}>Free</th>
              <th className={`px-3 py-3 font-medium ${currentTier === "pro" ? "text-text-primary" : ""}`}>Pro</th>
              <th className={`px-3 py-3 font-medium ${currentTier === "master" ? "text-text-primary" : ""}`}>Master</th>
              <th className="px-3 py-3 font-medium">Sob medida</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr key={row.label} className={`text-sm ${i % 2 === 0 ? "bg-[var(--material-card)]/30" : ""}`}>
                <td className="px-5 py-2.5 text-text-primary">{row.label}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(row.free)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(row.pro)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(row.master)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(row.enterprise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 6 && (
        <button onClick={() => setExpanded((v) => !v)} className="w-full px-5 py-3 text-xs font-medium text-text-muted hover:text-text-primary border-t border-[var(--color-border)] inline-flex items-center justify-center gap-1.5 transition-colors">
          {expanded ? "Ver menos" : `Ver todos os ${filtered.length} recursos`}
          <ChevronDown size={12} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}

const COMPETITORS = [
  { name: "Apex Pro", price: "R$ 79/mês", ai: "Apex Clínico (50 msg/dia)", marketplace: "Incluído", whatsapp: "Integrado", csv: true as const, rewards: "1.5×", highlight: true },
  { name: "iClinic Pro", price: "R$ 159/mês", ai: false as const, marketplace: false as const, whatsapp: false as const, csv: true as const, rewards: false as const },
  { name: "Doctoralia", price: "R$ 199/mês*", ai: false as const, marketplace: "Pago à parte", whatsapp: false as const, csv: false as const, rewards: false as const },
  { name: "Memed", price: "Grátis", ai: false as const, marketplace: false as const, whatsapp: false as const, csv: false as const, rewards: false as const },
];

function CompetitorComparison() {
  const cellRender = (v: boolean | string) => {
    if (v === true) return <Check size={13} className="text-brand-primary mx-auto" />;
    if (v === false) return <Minus size={13} className="text-text-muted/40 mx-auto" />;
    return <span className="text-[11px] text-text-muted">{v}</span>;
  };
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <p className="text-sm font-semibold text-text-primary">Como nos comparamos</p>
        <p className="text-xs text-text-muted mt-0.5">Snapshot honesto vs principais alternativas no Brasil.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-widest text-text-muted border-b border-[var(--color-border)]">
              <th className="text-left px-5 py-3 font-medium">Plataforma</th>
              <th className="px-3 py-3 font-medium text-center">Preço</th>
              <th className="px-3 py-3 font-medium text-center">IA clínica</th>
              <th className="px-3 py-3 font-medium text-center">Marketplace</th>
              <th className="px-3 py-3 font-medium text-center">WhatsApp</th>
              <th className="px-3 py-3 font-medium text-center">CSV</th>
              <th className="px-3 py-3 font-medium text-center">Programa de fidelidade</th>
            </tr>
          </thead>
          <tbody>
            {COMPETITORS.map((c) => (
              <tr key={c.name} className={`text-sm ${c.highlight ? "bg-brand-primary-soft-10" : ""}`}>
                <td className={`px-5 py-2.5 ${c.highlight ? "text-text-primary font-semibold" : "text-text-primary"}`}>{c.name}</td>
                <td className="px-3 py-2.5 text-center text-xs text-text-muted">{c.price}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(c.ai)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(c.marketplace)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(c.whatsapp)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(c.csv)}</td>
                <td className="px-3 py-2.5 text-center">{cellRender(c.rewards)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="px-5 py-3 text-[10px] text-text-muted/70 border-t border-[var(--color-border)]">
        * Comparativo baseado em planos públicos em maio/2026. Apex é a única plataforma BR com programa de fidelidade integrado.
      </p>
    </div>
  );
}

function ROIBlock() {
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={14} className="text-brand-primary" />
        <p className="text-[10px] uppercase tracking-widest text-text-muted">Por que vale a pena</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ROICard icon={Wallet} title="ROI imediato" description="Master a R$ 199/mês substitui secretária + planilhas + WhatsApp pessoal (R$ 3-5k/mês). Pro paga em 1-2 atendimentos extras." />
        <ROICard icon={Sparkles} title="IA que trabalha por você" description="Apex Clínico responde paciente, rascunha planos, qualifica leads e gera cobrança. O que tomava 2h/dia agora toma 15min." />
        <ROICard icon={Coins} title="Apex Rewards" description="Cada ação na plataforma vira pontos. Troca por créditos, descontos, boost no marketplace ou meses grátis." />
      </div>
    </div>
  );
}

function ROICard({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-1.5">
        <Icon size={12} className="text-brand-primary" />
        <p className="text-sm font-medium text-text-primary">{title}</p>
      </div>
      <p className="text-xs text-text-muted leading-relaxed">{description}</p>
    </div>
  );
}

const ROADMAP: { tier: Tier | "enterprise"; title: string; rgb: string; icon: LucideIcon; features: string[] }[] = [
  {
    tier: "pro", title: "Pro", rgb: "var(--color-primary-rgb)", icon: Sparkles,
    features: ["Integração Zapier (planos → CRM externo)", "Apex via voz no app paciente", "Templates compartilhados pela comunidade"],
  },
  {
    tier: "master", title: "Master", rgb: "168 85 247", icon: Crown,
    features: ["App mobile branded (logo da clínica na splash)", "Dashboard executivo (LTV, churn, ocupação por profissional)", "Integração wearables (Apple Health, Oura, Garmin via Apexy Connect)", "Apex em modo concierge (agente proativo no WhatsApp)"],
  },
  {
    tier: "enterprise", title: "Sob medida", rgb: "212 175 95", icon: Crown,
    features: ["Integrações com prontuário eletrônico (HL7/FHIR)", "BI customizado (Metabase/PowerBI)", "Compliance customizada (CFM, ANVISA)", "Modelo de IA fine-tuned no protocolo clínico"],
  },
];

function RoadmapPerTier() {
  const [openTier, setOpenTier] = useState<string | null>("pro");
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <Rocket size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Próximas evoluções por plano</p>
        </div>
        <p className="text-xs text-text-muted mt-0.5">Backlog público de melhorias priorizadas para quem já está em cada plano.</p>
      </div>
      <div className="divide-y divide-[var(--color-hairline)]">
        {ROADMAP.map((item) => {
          const isOpen = openTier === item.tier;
          const Icon = item.icon;
          return (
            <div key={item.tier}>
              <button onClick={() => setOpenTier(isOpen ? null : item.tier)} className="w-full px-5 py-3.5 text-left flex items-center gap-3 hover:bg-[var(--material-card)] transition-colors">
                <ApexyIconBadge
                  icon={Icon}
                  rgb={item.rgb}
                  tone={apexyIconToneFromRgb(item.rgb)}
                  size="sm"
                  active={isOpen}
                />
                <span className="flex-1 text-sm text-text-primary font-medium">{item.title}</span>
                <span className="text-[10px] uppercase tracking-wider text-text-muted">
                  {item.features.length} {item.features.length === 1 ? "novidade" : "novidades"}
                </span>
                <ChevronDown size={14} className={`text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 pl-[60px]">
                  <ul className="space-y-1.5">
                    {item.features.map((f) => (
                      <li key={f} className="text-xs text-text-muted flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full mt-1.5 flex-shrink-0" style={{ background: `rgb(${item.rgb})` }} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CouponInput() {
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("cupom") ?? params.get("coupon");
    if (!value) return;
    const normalized = value.trim().toUpperCase().slice(0, 32);
    if (!normalized) return;
    setCode(normalized);
  }, []);

  function apply() {
    const t = code.trim().toUpperCase();
    if (!t) return;
    setApplied(t);
  }
  return (
    <div
      id="coupon-section"
      className="scroll-mt-24 rounded-card border border-brand-primary/30 bg-[radial-gradient(circle_at_10%_0%,rgb(var(--color-primary-rgb)_/_0.16),transparent_36%),var(--color-surface)] p-5 shadow-[0_0_32px_-22px_rgb(var(--color-primary-rgb))]"
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Tag size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Tem cupom de desconto?</p>
        </div>
        <span className="rounded-full border border-brand-primary/25 bg-brand-primary-soft-10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-brand-primary">
          Campanhas e indicações
        </span>
      </div>
      <p className="text-xs text-text-muted mb-3">Aplique o código aqui. Links de campanha podem preencher esse campo automaticamente.</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input value={code} onChange={(e) => { setCode(e.target.value); setApplied(null); }} placeholder="ex: PRIMEIRA10" className="flex-1 bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)] uppercase placeholder:normal-case placeholder:text-text-muted/60" maxLength={32} />
        <button onClick={apply} disabled={!code.trim()} className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-brand-primary text-on-primary rounded-input px-4 py-2 disabled:opacity-50 active:scale-[0.98] transition-transform">Aplicar</button>
      </div>
      {applied && (
        <p className="mt-2 text-xs text-brand-primary inline-flex items-center gap-1">
          <Check size={11} />
          Código <span className="font-semibold">{applied}</span> registrado — será validado no checkout.
        </p>
      )}
    </div>
  );
}

function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <p className="text-sm font-semibold text-text-primary">Perguntas frequentes</p>
        <p className="text-xs text-text-muted mt-0.5">Se ficou alguma duvida - <a href="mailto:sales@example.com" className="text-brand-primary hover:underline">sales@example.com</a></p>
      </div>
      <div className="divide-y divide-[var(--color-hairline)]">
        {FAQ.map((item, i) => {
          const isOpen = openIdx === i;
          return (
            <div key={item.q}>
              <button onClick={() => setOpenIdx(isOpen ? null : i)} className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[var(--material-card)] transition-colors">
                <span className="text-sm text-text-primary font-medium">{item.q}</span>
                <ChevronDown size={14} className={`text-text-muted flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="px-5 pb-4">
                  <p className="text-sm text-text-muted leading-relaxed">{item.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrustSignals() {
  const items = [
    { icon: ShieldCheck, label: "LGPD compliance" },
    { icon: Lock, label: "Dados criptografados" },
    { icon: Wallet, label: "PIX + AbacatePay (PCI-DSS)" },
    { icon: Star, label: "7 dias garantia" },
  ];
  return (
    <div className="bg-surface/50 border border-[var(--color-border)] rounded-card p-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-2">
            <it.icon size={14} className="text-text-muted flex-shrink-0" />
            <span className="text-[11px] text-text-muted">{it.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MobileStickyCTA({
  currentTier,
  period,
  country,
  locale,
}: {
  currentTier: Tier;
  period: BillingPeriod;
  country: string | null;
  locale: string;
}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    function onScroll() { setShow(window.scrollY > 400); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  if (currentTier === "master") return null;
  const nextTier: Tier = currentTier === "free" ? "pro" : "master";
  const nextLabel = nextTier === "pro" ? "Pro" : "Master";
  const nextPrice = resolveSubscriptionPrice({
    audience: "doctor",
    tier: nextTier,
    period: "monthly",
    country,
  });
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-[var(--color-border)] bg-surface/95 backdrop-blur-md shadow-[0_-8px_32px_-8px_rgba(0,0,0,0.4)]">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-text-muted">Upgrade pra</p>
          <p className="text-sm font-semibold text-text-primary">
            {nextLabel} · <span className="text-text-muted font-normal">{formatSubscriptionPrice(nextPrice, locale)}/mês</span>
          </p>
        </div>
        <Link href={`/preferencias/plano/upgrade?tier=${nextTier}&period=${period}`} className="inline-flex items-center gap-1.5 text-xs font-semibold bg-brand-primary text-on-primary rounded-input px-4 py-2.5 active:scale-[0.98] transition-transform whitespace-nowrap">
          Fazer upgrade <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
}
