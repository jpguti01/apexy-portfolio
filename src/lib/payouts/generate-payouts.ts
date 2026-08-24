import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { DEFAULT_PAYOUT_AUTO_ENABLED, normalizePayoutMinimumCents } from "@/lib/payouts/settings";
import { getLatestAuditedPayoutSettings } from "@/lib/payouts/settings-query";

type AdminClient = SupabaseClient<Database>;

export interface GeneratePayoutsArgs {
  /** Inclusivo. Format ISO date (YYYY-MM-DD) */
  periodStart: string;
  /** Inclusivo. Format ISO date (YYYY-MM-DD) */
  periodEnd: string;
  /** Quando o repasse deve ser pago (default: 5o dia do mes seguinte ao periodEnd) */
  scheduledFor?: string;
}

export interface GeneratePayoutsResult {
  ok: boolean;
  payoutsCreated: number;
  doctorsProcessed: number;
  totalCents: number;
  skipped: { doctorId: string; reason: string }[];
  error?: string;
}

export type PayoutEligibilityReason =
  | "missing_payout_profile"
  | "missing_pix_key"
  | "automatic_payout_disabled"
  | "below_minimum";

export interface PayoutEligibilityInput {
  payoutPixKey: string | null | undefined;
  payoutAutoEnabled: boolean | null | undefined;
  payoutMinimumCents: number | null | undefined;
  totalSpecialistCents: number;
}

export type PayoutEligibilityResult =
  | { eligible: true; minimumCents: number }
  | { eligible: false; minimumCents: number; reason: PayoutEligibilityReason };

/**
 * Modelo hibrido:
 * - earnings sem payout_id formam o saldo interno da Apexy;
 * - o repasse e automatico, por PIX, no ciclo programado;
 * - sem PIX, automatico pausado ou saldo abaixo do minimo, o saldo segue acumulando.
 */
export function resolvePayoutEligibility(input: PayoutEligibilityInput): PayoutEligibilityResult {
  const minimumCents = normalizePayoutMinimumCents(input.payoutMinimumCents);

  if ((input.payoutAutoEnabled ?? DEFAULT_PAYOUT_AUTO_ENABLED) === false) {
    return { eligible: false, minimumCents, reason: "automatic_payout_disabled" };
  }

  if (!input.payoutPixKey?.trim()) {
    return { eligible: false, minimumCents, reason: "missing_pix_key" };
  }

  if (input.totalSpecialistCents < minimumCents) {
    return { eligible: false, minimumCents, reason: "below_minimum" };
  }

  return { eligible: true, minimumCents };
}

/**
 * Agrega earnings unpaid (payout_id IS NULL) no periodo por doctor.
 * Cria 1 row em specialist_payouts por doctor elegivel e linka earnings.
 * Idempotente via UNIQUE(doctor_id, period_start, period_end).
 *
 * Quem chama: admin via UI (D.5 endpoint) ou cron (D.6).
 */
export async function generatePayoutsForPeriod(
  supabase: AdminClient,
  args: GeneratePayoutsArgs,
): Promise<GeneratePayoutsResult> {
  const { periodStart, periodEnd } = args;

  const { data: earnings, error: fetchErr } = await supabase
    .from("specialist_earnings")
    .select("id, doctor_id, gross_amount_cents, apex_amount_cents, specialist_amount_cents")
    .is("payout_id", null)
    .gte("earned_at", `${periodStart}T00:00:00Z`)
    .lte("earned_at", `${periodEnd}T23:59:59Z`);

  if (fetchErr) {
    return { ok: false, payoutsCreated: 0, doctorsProcessed: 0, totalCents: 0, skipped: [], error: fetchErr.message };
  }

  if (!earnings || earnings.length === 0) {
    return { ok: true, payoutsCreated: 0, doctorsProcessed: 0, totalCents: 0, skipped: [] };
  }

  type Bucket = {
    earnings_ids: string[];
    total_gross: number;
    total_apex: number;
    total_specialist: number;
  };
  const byDoctor = new Map<string, Bucket>();
  for (const e of earnings) {
    const b = byDoctor.get(e.doctor_id) ?? {
      earnings_ids: [],
      total_gross: 0,
      total_apex: 0,
      total_specialist: 0,
    };
    b.earnings_ids.push(e.id);
    b.total_gross += e.gross_amount_cents ?? 0;
    b.total_apex += e.apex_amount_cents ?? 0;
    b.total_specialist += e.specialist_amount_cents ?? 0;
    byDoctor.set(e.doctor_id, b);
  }

  const scheduledFor = args.scheduledFor ?? defaultScheduledFor(periodEnd);
  const skipped: { doctorId: string; reason: string }[] = [];
  let payoutsCreated = 0;
  let totalCents = 0;

  for (const [doctorId, bucket] of byDoctor) {
    const { data: doctorData, error: doctorErr } = await supabase
      .from("doctors")
      .select("profile_id, payout_pix_key, payout_pix_key_type, payout_auto_enabled, payout_minimum_cents")
      .eq("id", doctorId)
      .maybeSingle();

    let doctorRow:
      | {
          profile_id: string;
          payout_pix_key: string | null;
          payout_pix_key_type: string | null;
          payout_auto_enabled: boolean | null;
          payout_minimum_cents: number | null;
        }
      | null = doctorData;

    if (doctorErr) {
      const fallback = await supabase
        .from("doctors")
        .select("profile_id, payout_pix_key, payout_pix_key_type")
        .eq("id", doctorId)
        .maybeSingle();
      const auditedSettings = fallback.data?.profile_id
        ? await getLatestAuditedPayoutSettings(supabase, fallback.data.profile_id)
        : null;
      doctorRow = fallback.data
        ? {
            ...fallback.data,
            payout_auto_enabled: auditedSettings?.payout_auto_enabled ?? null,
            payout_minimum_cents: auditedSettings?.payout_minimum_cents ?? null,
          }
        : null;
      if (fallback.error || !doctorRow) {
        skipped.push({ doctorId, reason: fallback.error?.message ?? "missing_payout_profile" });
        continue;
      }
    }

    if (!doctorRow) {
      skipped.push({ doctorId, reason: "missing_payout_profile" });
      continue;
    }

    const eligibility = resolvePayoutEligibility({
      payoutPixKey: doctorRow.payout_pix_key,
      payoutAutoEnabled: doctorRow.payout_auto_enabled,
      payoutMinimumCents: doctorRow.payout_minimum_cents,
      totalSpecialistCents: bucket.total_specialist,
    });

    if (!eligibility.eligible) {
      skipped.push({ doctorId, reason: eligibility.reason });
      continue;
    }

    const { data: payoutRow, error: payoutErr } = await supabase
      .from("specialist_payouts")
      .insert({
        doctor_id: doctorId,
        period_start: periodStart,
        period_end: periodEnd,
        total_gross_cents: bucket.total_gross,
        total_apex_cents: bucket.total_apex,
        total_specialist_cents: bucket.total_specialist,
        earnings_count: bucket.earnings_ids.length,
        status: "pending",
        scheduled_for: scheduledFor,
        pix_key: doctorRow.payout_pix_key,
        pix_key_type: (doctorRow.payout_pix_key_type as never) ?? null,
      })
      .select("id")
      .single();

    if (payoutErr) {
      if (payoutErr.code === "23505") {
        skipped.push({ doctorId, reason: "already_generated_for_period" });
        continue;
      }
      skipped.push({ doctorId, reason: payoutErr.message });
      continue;
    }

    if (!payoutRow) {
      skipped.push({ doctorId, reason: "insert_no_id" });
      continue;
    }

    const { error: linkErr } = await supabase
      .from("specialist_earnings")
      .update({ payout_id: payoutRow.id })
      .in("id", bucket.earnings_ids);

    if (linkErr) {
      skipped.push({ doctorId, reason: `link_failed:${linkErr.message}` });
      continue;
    }

    payoutsCreated++;
    totalCents += bucket.total_specialist;
  }

  return {
    ok: true,
    payoutsCreated,
    doctorsProcessed: byDoctor.size,
    totalCents,
    skipped,
  };
}

/**
 * Default scheduled_for: dia 5 do mes seguinte ao periodEnd.
 * ex: periodEnd=2026-04-30 -> scheduledFor=2026-05-05T12:00:00Z
 */
function defaultScheduledFor(periodEnd: string): string {
  const d = new Date(periodEnd + "T00:00:00Z");
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 5, 12, 0, 0));
  return next.toISOString();
}
