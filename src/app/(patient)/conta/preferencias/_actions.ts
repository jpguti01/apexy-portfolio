"use server";

// Apex Whisper v1 — server actions pra toggle + persona picker.
//
// Salvas em profiles.whisper_enabled + profiles.whisper_persona_slug.
// Validação: persona_slug deve ser um dos 5 válidos (CHECK constraint
// da migration cobre, mas validamos cedo pra UX melhor).

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PERSONA_SLUGS, type PersonaSlug } from "@/lib/whisper/types";

export type WhisperPrefResult =
  | { ok: true }
  | { ok: false; error: string };

export async function toggleWhisperEnabled(
  enabled: boolean,
): Promise<WhisperPrefResult> {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, error: "Não autenticado" };

  // Use type assertion porque database.ts ainda não conhece whisper_enabled.
  // Quando regenerar database.ts, remover o cast.
  const { error } = await sb
    .from("profiles")
    .update({ whisper_enabled: enabled } as never)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/conta/preferencias");
  revalidatePath("/treino", "layout");
  return { ok: true };
}

export async function setWhisperPersona(
  slug: string,
): Promise<WhisperPrefResult> {
  if (!PERSONA_SLUGS.includes(slug as PersonaSlug)) {
    return { ok: false, error: "Persona inválida" };
  }

  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, error: "Não autenticado" };

  const { error } = await sb
    .from("profiles")
    .update({ whisper_persona_slug: slug } as never)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/conta/preferencias");
  return { ok: true };
}
