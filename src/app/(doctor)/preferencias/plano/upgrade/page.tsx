import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ArrowLeft, Sparkles, Crown } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { effectiveTier, type Tier } from "@/lib/tiers";
import { UpgradeCheckoutInline } from "@/components/billing/upgrade-checkout-inline";
import { getServerCountry } from "@/lib/geo/server";
import {
  formatCheckoutPrice,
  formatSubscriptionPrice,
  resolveSubscriptionPrice,
} from "@/lib/pricing/catalog";

export default async function DoctorPlanUpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ tier?: string; period?: string; coupon?: string; cupom?: string }>;
}) {
  const { profile } = await requirePortal("doctor");
  const sp = await searchParams;
  const targetTier = sp.tier === "pro" || sp.tier === "master" ? sp.tier : null;
  const billingPeriod: "monthly" | "yearly" = sp.period === "yearly" ? "yearly" : "monthly";
  const couponCode = (sp.coupon ?? sp.cupom ?? "").trim();
  const couponQuery = couponCode ? `&coupon=${encodeURIComponent(couponCode)}` : "";
  if (!targetTier) redirect("/preferencias/plano");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: fullProfile } = await supabase
    .from("profiles")
    .select("name, cpf, phone, country")
    .eq("id", profile.id)
    .single();
  const locale = await getLocale();
  const t = await getTranslations("professional.plans");
  const common = await getTranslations("common.actions");
  const country = await getServerCountry(fullProfile?.country ?? null);

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, subscription_tier, subscription_expires_at")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (!doctor) redirect("/preferencias/plano");

  const currentTier = effectiveTier(
    (doctor.subscription_tier as Tier | null) ?? null,
    (doctor as { subscription_expires_at?: string | null }).subscription_expires_at ?? null,
  );

  if (currentTier === targetTier || currentTier === "master") {
    redirect("/preferencias/plano");
  }

  const tierLabel = targetTier === "master" ? "Master" : "Pro";
  const Icon = targetTier === "master" ? Crown : Sparkles;
  const checkoutPrice = resolveSubscriptionPrice({
    audience: "doctor",
    tier: targetTier,
    period: billingPeriod,
    country,
  });

  return (
    <div className="max-w-2xl mx-auto px-5 py-8 space-y-6">
      <Link
        href="/preferencias/plano"
        className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={14} /> {common("back")}
      </Link>

      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-[#d4f56a]/15 text-[#d4f56a] flex items-center justify-center">
          <Icon size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{t("upgrade")} {tierLabel}</h1>
          <p className="text-sm text-text-muted">
            {billingPeriod === "yearly" ? `${t("yearly")} - 17% off` : t("payment_note")}
          </p>
        </div>
      </div>

      {/* Toggle Mensal/Anual */}
      <div className="inline-flex items-center gap-1 bg-[var(--material-card)] border border-[var(--color-border)] rounded-input p-1">
        <Link
          href={`/preferencias/plano/upgrade?tier=${targetTier}&period=monthly${couponQuery}`}
          className={`px-4 py-1.5 text-xs font-semibold rounded-input transition-colors ${
            billingPeriod === "monthly"
              ? "bg-[#d4f56a] text-app-bg"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {t("monthly")}
        </Link>
        <Link
          href={`/preferencias/plano/upgrade?tier=${targetTier}&period=yearly${couponQuery}`}
          className={`px-4 py-1.5 text-xs font-semibold rounded-input transition-colors flex items-center gap-1.5 ${
            billingPeriod === "yearly"
              ? "bg-[#d4f56a] text-app-bg"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          {t("yearly")}
          <span className="text-[9px] uppercase tracking-wide bg-[#9cc84a]/15 text-[#9cc84a] rounded-full px-1.5 py-0.5 font-bold">
            -17%
          </span>
        </Link>
      </div>

      <UpgradeCheckoutInline
        endpoint="/api/billing/upgrade-doctor"
        targetTier={targetTier}
        price={checkoutPrice.checkoutAmountCents / 100}
        displayPrice={formatSubscriptionPrice(checkoutPrice, locale)}
        checkoutPriceLabel={formatCheckoutPrice(checkoutPrice, locale)}
        billingCountry={country ?? undefined}
        billingPeriod={billingPeriod}
        customerName={fullProfile?.name ?? ""}
        customerEmail={user.email ?? ""}
        customerCpf={fullProfile?.cpf ?? ""}
        customerPhone={fullProfile?.phone ?? ""}
      />

      <p className="text-xs text-text-muted text-center">
        {t("payment_note")}
      </p>
    </div>
  );
}
