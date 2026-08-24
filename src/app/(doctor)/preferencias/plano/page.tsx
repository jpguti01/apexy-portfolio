import { Crown, Sparkles, Zap, type LucideIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { TierBadge } from "@/components/tiers/TierBadge";
import { effectiveTier, type Tier } from "@/lib/tiers";
import { PricingSection } from "@/components/doctor/preferencias/plano-pricing-section";
import { getServerCountry } from "@/lib/geo/server";
import { formatStat, getPlatformStats, type PlatformStats } from "@/lib/seo/platform-stats";

const TIER_HEADER_META: Record<Tier, { icon: LucideIcon; rgb: string }> = {
  free: { icon: Zap, rgb: "245 158 11" },
  pro: { icon: Sparkles, rgb: "var(--color-primary-rgb)" },
  master: { icon: Crown, rgb: "168 85 247" },
};

export default async function DoctorPlanoPage() {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();
  const locale = await getLocale();
  const t = await getTranslations("professional.plans");
  const [{ data: profileCountry }, platformStats] = await Promise.all([
    supabase
      .from("profiles")
      .select("country")
      .eq("id", profile.id)
      .maybeSingle(),
    getPlatformStats(),
  ]);
  const country = await getServerCountry(profileCountry?.country ?? null);

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, subscription_tier, subscription_started_at, subscription_expires_at")
    .eq("profile_id", profile.id)
    .maybeSingle();

  // Admin no doctor portal: tratar como master (sem isso veria locks).
  const isAdmin = profile.role === "admin";
  const tier: Tier = isAdmin
    ? "master"
    : effectiveTier(
        (doctor?.subscription_tier as Tier | null) ?? null,
        (doctor as { subscription_expires_at?: string | null } | null)?.subscription_expires_at ?? null,
      );

  const { data: events } = doctor
    ? await supabase
        .from("doctor_subscription_events")
        .select("from_tier, to_tier, reason, created_at")
        .eq("doctor_id", doctor.id)
        .order("created_at", { ascending: false })
        .limit(10)
    : { data: null };

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-1">{t("page_title")}</h1>
        <p className="text-sm text-text-muted">
          {t("page_intro")}
        </p>
        <PlanSocialProof stats={platformStats} locale={locale} />
      </div>

      <CurrentPlanHeader
        tier={tier}
        startedAt={doctor?.subscription_started_at ?? null}
        expiresAt={doctor?.subscription_expires_at ?? null}
        isAdminOverride={isAdmin}
        locale={locale}
        labels={{
          current: t("current_plan"),
          currentAdmin: t("current_plan_admin"),
          tagline: t(`catalog.${tier}.tagline`),
          since: (date) => t("since", { date }),
          validUntil: (date) => t("valid_until", { date }),
        }}
      />

      <PricingSection currentTier={tier} country={country} locale={locale} />

      {events && events.length > 0 && (
        <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
          <p className="text-[10px] uppercase tracking-widest text-text-muted mb-3">{t("history")}</p>
          <div className="space-y-2">
            {events.map((e, i) => (
              <div key={i} className="flex justify-between py-1.5 border-b border-[var(--color-hairline)] last:border-0">
                <span className="text-sm text-text-primary">
                  {e.from_tier ? `${e.from_tier} → ${e.to_tier}` : `→ ${e.to_tier}`}
                </span>
                <span className="text-sm text-text-muted">
                  {new Date(e.created_at ?? "").toLocaleDateString(locale)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PlanSocialProof({ stats, locale }: { stats: PlatformStats; locale: string }) {
  const verified = stats.verifiedDoctorsCount;
  const consultations = stats.consultationsCount;
  const rating = stats.averageRating;
  const reviewCount = stats.reviewCount;

  const main =
    verified > 0
      ? `Mais de ${formatStat(verified, "compact")} profissionais verificados ja usam a Apexy`
      : "Profissionais Apexy usam a plataforma para reter, acompanhar e escalar pacientes";
  const support =
    consultations > 0
      ? `${formatStat(consultations, "compact")} consultas confirmadas`
      : `${formatStat(stats.foodLibraryCount, "compact")} alimentos e ${formatStat(stats.exerciseCount, "compact")} exercicios na base`;
  const ratingText =
    rating && reviewCount > 0
      ? `${rating.toLocaleString(locale, { maximumFractionDigits: 1 })}/5 em ${reviewCount} reviews`
      : "retencao, automacoes e agenda em um so lugar";

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
      <span className="inline-flex items-center rounded-full border border-brand-primary/25 bg-brand-primary-soft-10 px-2.5 py-1 text-brand-primary">
        {main}
      </span>
      <span className="hidden sm:inline text-text-muted/40">|</span>
      <span>{support}</span>
      <span className="hidden sm:inline text-text-muted/40">|</span>
      <span>{ratingText}</span>
    </div>
  );
}

function CurrentPlanHeader({
  tier, startedAt, expiresAt, isAdminOverride, locale, labels,
}: {
  tier: Tier;
  startedAt: string | null;
  expiresAt: string | null;
  isAdminOverride: boolean;
  locale: string;
  labels: {
    current: string;
    currentAdmin: string;
    tagline: string;
    since: (date: string) => string;
    validUntil: (date: string) => string;
  };
}) {
  const meta = TIER_HEADER_META[tier];
  const Icon = meta.icon;
  const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1);

  return (
    <div
      className="bg-surface border rounded-card p-6 flex items-center justify-between gap-4"
      style={{
        borderColor: `rgb(${meta.rgb} / 0.35)`,
        background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.06), transparent 60%)`,
        boxShadow: `0 0 32px -16px rgb(${meta.rgb} / 0.4)`,
      }}
    >
      <div className="flex items-center gap-4">
        <span
          className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.22), rgb(${meta.rgb} / 0.08))`,
            border: `1px solid rgb(${meta.rgb} / 0.4)`,
            color: `rgb(${meta.rgb})`,
          }}
        >
          <Icon size={20} strokeWidth={1.85} />
        </span>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-text-muted mb-0.5">
            {isAdminOverride ? labels.currentAdmin : labels.current}
          </p>
          <p className="text-base font-semibold text-text-primary">
            {tierLabel} · {labels.tagline}
          </p>
          {startedAt && (
            <p className="text-xs text-text-muted mt-1">
              {labels.since(new Date(startedAt).toLocaleDateString(locale))}
            </p>
          )}
          {expiresAt && (
            <p className="text-xs text-text-muted mt-0.5">
              {labels.validUntil(new Date(expiresAt).toLocaleDateString(locale))}
            </p>
          )}
        </div>
      </div>
      <TierBadge tier={tier} size="md" />
    </div>
  );
}
