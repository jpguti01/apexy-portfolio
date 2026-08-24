export const DEFAULT_PAYOUT_AUTO_ENABLED = true;
export const DEFAULT_PAYOUT_MINIMUM_CENTS = 1000;
export const MAX_PAYOUT_MINIMUM_CENTS = 500_000;

export type RawPayoutSettings = {
  payout_auto_enabled?: boolean | null;
  payout_minimum_cents?: number | null;
};

export type NormalizedPayoutSettings = {
  autoEnabled: boolean;
  minimumCents: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizePayoutMinimumCents(value: number | null | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_PAYOUT_MINIMUM_CENTS;
  const rounded = Math.round(value);
  return Math.min(MAX_PAYOUT_MINIMUM_CENTS, Math.max(0, rounded));
}

export function normalizePayoutSettings(input: RawPayoutSettings | null | undefined): NormalizedPayoutSettings {
  return {
    autoEnabled: input?.payout_auto_enabled ?? DEFAULT_PAYOUT_AUTO_ENABLED,
    minimumCents: normalizePayoutMinimumCents(input?.payout_minimum_cents),
  };
}

export function validatePayoutMinimumCents(cents: number): { ok: true; value: number } | { ok: false; error: string } {
  if (!Number.isFinite(cents)) return { ok: false, error: "Valor minimo invalido." };
  const rounded = Math.round(cents);
  if (rounded < 0) return { ok: false, error: "Valor minimo nao pode ser negativo." };
  if (rounded > MAX_PAYOUT_MINIMUM_CENTS) return { ok: false, error: "Valor minimo deve ficar ate R$ 5.000." };
  return { ok: true, value: rounded };
}

export function payoutSettingsFromAuditToolInput(toolInput: unknown): RawPayoutSettings | null {
  if (!isRecord(toolInput) || !isRecord(toolInput.after)) return null;

  const autoEnabled = typeof toolInput.after.auto_enabled === "boolean" ? toolInput.after.auto_enabled : null;
  const minimumCents =
    typeof toolInput.after.minimum_cents === "number" && Number.isFinite(toolInput.after.minimum_cents)
      ? toolInput.after.minimum_cents
      : null;

  if (autoEnabled === null && minimumCents === null) return null;

  return {
    payout_auto_enabled: autoEnabled,
    payout_minimum_cents: minimumCents,
  };
}
