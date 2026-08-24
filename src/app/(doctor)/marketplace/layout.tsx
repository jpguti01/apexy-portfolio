import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { PageHeader } from "@/components/doctor/page-header";
import { getMarketplaceDashboardStats } from "@/lib/doctor/dashboard-stats";
import type { CompletenessInput } from "@/lib/rewards/completion-criteria";
import { MarketplaceKpiBar } from "./_components/kpi-bar";
import { MarketplaceTabs } from "./_components/marketplace-tabs";
import { ToggleListingClient } from "./_components/toggle-listing-client";

export const dynamic = "force-dynamic";

export default async function MarketplaceLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("doctor.marketplace.layout");
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  let stats: Awaited<ReturnType<typeof getMarketplaceDashboardStats>> | null = null;
  let publicSlug: string | null = null;
  let isListed = false;

  if (doctor) {
    const admin = createAdminClient();
    const [
      { data: settings },
      { data: doctorMkt },
      { count: tagCount },
      { count: reviewCount },
      { count: publicBookings },
    ] = await Promise.all([
      admin.from("doctor_settings").select("*").eq("doctor_id", doctor.id).maybeSingle(),
      admin
        .from("doctors")
        .select("public_slug, is_listed_in_marketplace, payout_pix_key")
        .eq("id", doctor.id)
        .maybeSingle(),
      admin
        .from("doctor_tags")
        .select("tag_id", { count: "exact", head: true })
        .eq("doctor_id", doctor.id),
      admin
        .from("doctor_reviews")
        .select("id", { count: "exact", head: true })
        .eq("doctor_id", doctor.id),
      admin
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("doctor_id", doctor.id)
        .eq("status", "confirmed")
        .or("attributed_content_kind.not.is.null,acquisition_source.eq.marketplace"),
    ]);

    publicSlug = doctorMkt?.public_slug ?? null;
    isListed = doctorMkt?.is_listed_in_marketplace ?? false;

    const completenessInput: CompletenessInput = {
      photo_url: settings?.photo_url ?? null,
      cover_image_url: settings?.cover_image_url ?? null,
      bio: settings?.bio ?? null,
      formation: settings?.formation ?? null,
      tagline: settings?.tagline ?? null,
      years_experience: settings?.years_experience ?? null,
      tag_count: tagCount ?? 0,
      public_slug: publicSlug,
      is_listed_in_marketplace: isListed,
      price_primeira_consulta: settings?.price_primeira_consulta ?? null,
      payout_pix_key: doctorMkt?.payout_pix_key ?? null,
      instagram_handle: settings?.instagram_handle ?? null,
      review_count: reviewCount ?? 0,
      public_bookings: publicBookings ?? 0,
    };

    stats = await getMarketplaceDashboardStats(admin, doctor.id, completenessInput);
  }

  return (
    <div data-design="2.0" className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <PageHeader title={t("title")} subtitle={t("subtitle")} />
        <ToggleListingClient publicSlug={publicSlug} initialListed={isListed} />
      </div>

      <div className="sticky top-14 z-20 bg-app-bg/80 backdrop-blur-md py-2">
        <MarketplaceKpiBar stats={stats} />
      </div>

      <MarketplaceTabs />

      <main>{children}</main>
    </div>
  );
}
