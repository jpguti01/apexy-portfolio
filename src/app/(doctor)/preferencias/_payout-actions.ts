"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_PAYOUT_AUTO_ENABLED,
  normalizePayoutMinimumCents,
  validatePayoutMinimumCents,
} from "@/lib/payouts/settings";

export type PixKeyType = "cpf" | "cnpj" | "email" | "phone" | "random";

export interface PayoutPixResult {
  ok: boolean;
  error?: string;
  settings?: {
    pixKey: string | null;
    pixKeyType: PixKeyType | null;
    autoEnabled: boolean;
    minimumCents: number;
  };
}

export interface PayoutAutomationSettings {
  autoEnabled?: boolean;
  minimumCents?: number;
}

/**
 * Atualiza PIX e preferencia de repasse automatico do especialista.
 * O saldo fica na Apexy ate o ciclo automatico elegivel; nao ha pedido manual.
 */
export async function savePayoutPixKey(
  pixKey: string | null,
  pixKeyType: PixKeyType | null,
  settings: PayoutAutomationSettings = {},
): Promise<PayoutPixResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!profile) return { ok: false, error: "no_profile" };

  const normalizedPixKey = pixKey?.trim() || null;
  const normalizedPixType = normalizedPixKey ? pixKeyType : null;
  const requestedAutoEnabled = settings.autoEnabled ?? false;

  if (normalizedPixKey && !normalizedPixType) {
    return { ok: false, error: "Selecione o tipo da chave PIX." };
  }

  if (!normalizedPixKey && requestedAutoEnabled) {
    return { ok: false, error: "Cadastre uma chave PIX para ativar repasse automatico." };
  }

  const minimumValidation =
    settings.minimumCents !== undefined ? validatePayoutMinimumCents(settings.minimumCents) : null;
  if (minimumValidation && !minimumValidation.ok) return { ok: false, error: minimumValidation.error };

  if (normalizedPixKey && normalizedPixType) {
    const validation = validatePixKey(normalizedPixKey, normalizedPixType);
    if (!validation.ok) return { ok: false, error: validation.error };
  }

  const { data: existing, error: existingErr } = await supabase
    .from("doctors")
    .select("payout_pix_key_type, payout_auto_enabled, payout_minimum_cents")
    .eq("profile_id", profile.id)
    .single();
  const fallbackExisting = existingErr
    ? await supabase
        .from("doctors")
        .select("payout_pix_key_type")
        .eq("profile_id", profile.id)
        .single()
    : { data: null };
  const existingSnapshot = existing ?? (fallbackExisting.data
    ? {
        ...fallbackExisting.data,
        payout_auto_enabled: null,
        payout_minimum_cents: null,
      }
    : null);

  const updatePayload: {
    payout_pix_key: string | null;
    payout_pix_key_type: PixKeyType | null;
    payout_auto_enabled?: boolean;
    payout_minimum_cents?: number;
    payout_terms_accepted_at?: string;
  } = {
    payout_pix_key: normalizedPixKey,
    payout_pix_key_type: normalizedPixType,
  };

  if (!normalizedPixKey) {
    updatePayload.payout_auto_enabled = false;
  } else if (settings.autoEnabled !== undefined) {
    updatePayload.payout_auto_enabled = settings.autoEnabled;
  }

  if (minimumValidation?.ok) {
    updatePayload.payout_minimum_cents = minimumValidation.value;
  }

  if (settings.autoEnabled !== undefined || settings.minimumCents !== undefined) {
    updatePayload.payout_terms_accepted_at = new Date().toISOString();
  }

  let usedAuditedSettingsFallback = false;

  const { error } = await supabase
    .from("doctors")
    .update(updatePayload)
    .eq("profile_id", profile.id);

  if (error) {
    if (!isMissingAutoPayoutColumn(error)) return { ok: false, error: error.message };
    usedAuditedSettingsFallback = settings.autoEnabled !== undefined || settings.minimumCents !== undefined;

    const { error: fallbackError } = await supabase
      .from("doctors")
      .update({
        payout_pix_key: normalizedPixKey,
        payout_pix_key_type: normalizedPixType,
      })
      .eq("profile_id", profile.id);

    if (fallbackError) return { ok: false, error: fallbackError.message };
  }

  const { error: auditError } = await supabase.from("apex_audit").insert({
    profile_id: profile.id,
    scope: "financial",
    tool_name: "pix_key_changed",
    tool_input: {
      before: {
        pix_key_type: existingSnapshot?.payout_pix_key_type ?? null,
        auto_enabled: existingSnapshot?.payout_auto_enabled ?? null,
        minimum_cents: existingSnapshot?.payout_minimum_cents ?? null,
      },
      after: {
        pix_key_type: normalizedPixType,
        auto_enabled: updatePayload.payout_auto_enabled ?? existingSnapshot?.payout_auto_enabled ?? null,
        minimum_cents: updatePayload.payout_minimum_cents ?? existingSnapshot?.payout_minimum_cents ?? null,
      },
    },
    success: true,
  });
  if (auditError && usedAuditedSettingsFallback) {
    return {
      ok: false,
      error: "PIX salvo, mas a regra de repasse nao foi registrada no fallback de compatibilidade.",
    };
  }

  revalidatePath("/preferencias");
  revalidatePath("/preferencias", "layout");
  revalidatePath("/preferencias/negocio/recebimentos", "page");
  revalidatePath("/ganhos", "page");
  return {
    ok: true,
    settings: {
      pixKey: normalizedPixKey,
      pixKeyType: normalizedPixType,
      autoEnabled: updatePayload.payout_auto_enabled ?? existingSnapshot?.payout_auto_enabled ?? DEFAULT_PAYOUT_AUTO_ENABLED,
      minimumCents: updatePayload.payout_minimum_cents ?? normalizePayoutMinimumCents(existingSnapshot?.payout_minimum_cents),
    },
  };
}

function isMissingAutoPayoutColumn(error: { code?: string; message?: string }) {
  if (error.code === "42703") return true;
  return /payout_auto_enabled|payout_minimum_cents|payout_terms_accepted_at/i.test(error.message ?? "");
}

function validatePixKey(key: string, type: PixKeyType): { ok: true } | { ok: false; error: string } {
  if (!key) return { ok: false, error: "Chave vazia." };

  switch (type) {
    case "cpf": {
      const digits = key.replace(/\D/g, "");
      if (digits.length !== 11) return { ok: false, error: "CPF deve ter 11 digitos." };
      return { ok: true };
    }
    case "cnpj": {
      const digits = key.replace(/\D/g, "");
      if (digits.length !== 14) return { ok: false, error: "CNPJ deve ter 14 digitos." };
      return { ok: true };
    }
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return { ok: false, error: "Email invalido." };
      return { ok: true };
    case "phone": {
      const digits = key.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13) return { ok: false, error: "Telefone deve ter 10-13 digitos." };
      return { ok: true };
    }
    case "random":
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) {
        return { ok: false, error: "Chave aleatoria deve ser UUID (8-4-4-4-12)." };
      }
      return { ok: true };
    default:
      return { ok: false, error: "Tipo invalido." };
  }
}
