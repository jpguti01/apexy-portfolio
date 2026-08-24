import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { SectionFrame } from "../../_components/section-frame";
import { PayoutPixSection } from "@/components/doctor/payout-pix-section";
import type { PixKeyType } from "../../_payout-actions";
import { normalizePayoutSettings } from "@/lib/payouts/settings";
import { getLatestAuditedPayoutSettings } from "@/lib/payouts/settings-query";

export const dynamic = "force-dynamic";

export default async function Page() {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const doctorQuery = await supabase
    .from("doctors")
    .select("payout_pix_key, payout_pix_key_type, payout_auto_enabled, payout_minimum_cents")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const fallbackDoctorQuery = doctorQuery.error
    ? await supabase
        .from("doctors")
        .select("payout_pix_key, payout_pix_key_type")
        .eq("profile_id", profile.id)
        .maybeSingle()
    : null;
  const doctor = doctorQuery.data ?? (fallbackDoctorQuery?.data
    ? {
        ...fallbackDoctorQuery.data,
        payout_auto_enabled: null,
        payout_minimum_cents: null,
      }
    : null);
  const auditedPayoutSettings = doctorQuery.error ? await getLatestAuditedPayoutSettings(supabase, profile.id) : null;
  const payoutSettings = normalizePayoutSettings(auditedPayoutSettings ?? doctor);

  return (
    <SectionFrame
      title="Recebimentos"
      subtitle="Configure a carteira Apexy e o repasse automatico por PIX"
      actions={
        <Link
          href="/ganhos"
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
        >
          Ver historico -&gt;
        </Link>
      }
    >
      <PayoutPixSection
        initialKey={doctor?.payout_pix_key ?? null}
        initialType={(doctor?.payout_pix_key_type as PixKeyType | null) ?? null}
        initialAutoEnabled={payoutSettings.autoEnabled}
        initialMinimumCents={payoutSettings.minimumCents}
      />

      <p className="text-[11px] text-text-faint">
        Repasses sao processados automaticamente no ciclo da Apexy. Saldos abaixo do minimo continuam
        na carteira para o proximo ciclo. Historico completo em{" "}
        <Link href="/ganhos" className="underline">
          /ganhos
        </Link>
        .
      </p>
    </SectionFrame>
  );
}
