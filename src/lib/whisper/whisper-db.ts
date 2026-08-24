// Apex Whisper v1 — helper de DB tipado pra cobrir gap em src/types/database.ts.
//
// CONTEXTO: `src/types/database.ts` é gerado via supabase MCP. A migration
// 20260529_001_apex_whisper_v1.sql adicionou (a) colunas
// `whisper_enabled` + `whisper_persona_slug` em `profiles` e (b) tabela
// `whisper_utterances_log`. Enquanto database.ts não for regenerado,
// este arquivo fornece a tipagem necessária.
//
// QUANDO REGENERAR: depois que `supabase gen types typescript` ou MCP
// `generate_typescript_types` for rodado e database.ts atualizado, este
// arquivo pode ser deletado e os imports apontados pra Database direto.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/server";
import type { PersonaSlug, WhisperContextType } from "./types";

/** Shape da row em whisper_utterances_log (mirror da migration). */
export interface WhisperUtteranceRow {
  id: string;
  patient_id: string;
  workout_completion_id: string | null;
  context_type: WhisperContextType;
  persona_slug: string;
  text: string;
  voice_id: string;
  generated_ms: number | null;
  played_at: string | null;
  skipped: boolean;
  error_message: string | null;
  cache_hit: boolean;
  created_at: string;
}

export interface WhisperUtteranceInsert {
  patient_id: string;
  workout_completion_id?: string | null;
  context_type: WhisperContextType;
  persona_slug: string;
  text: string;
  voice_id: string;
  generated_ms?: number | null;
  cache_hit?: boolean;
  error_message?: string | null;
}

export interface WhisperUtteranceUpdate {
  played_at?: string;
  skipped?: boolean;
  error_message?: string;
}

/** Profile com colunas Whisper. */
export interface WhisperProfileRow {
  id: string;
  name: string | null;
  whisper_enabled: boolean;
  whisper_persona_slug: PersonaSlug | string;
}

/**
 * Carrega o profile com colunas Whisper a partir do auth user.id.
 * Usa client server (RLS — profile só do próprio usuário).
 */
export async function loadWhisperProfile(
  sb: SupabaseClient,
  userId: string,
): Promise<WhisperProfileRow | null> {
  const { data } = await sb
    .from("profiles")
    .select("id, name, whisper_enabled, whisper_persona_slug")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as WhisperProfileRow | null) ?? null;
}

/**
 * Count de utterances do paciente nas últimas 24h. Usado pra rate limit.
 * Usa service_role (admin) — RLS scopa por patient_id de qualquer forma.
 */
export async function countUtterancesLast24h(
  patientId: string,
): Promise<number> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("whisper_utterances_log" as never)
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patientId)
    .gte("created_at", since);
  return count ?? 0;
}

/**
 * Insere utterance no log. Retorna o ID ou null se falhou (não derruba caller).
 */
export async function insertUtteranceLog(
  row: WhisperUtteranceInsert,
): Promise<{ id: string | null; error: string | null }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("whisper_utterances_log" as never)
    .insert(row as never)
    .select("id")
    .single();
  return {
    id: (data as { id: string } | null)?.id ?? null,
    error: error?.message ?? null,
  };
}

/**
 * Atualiza utterance existente (played/skipped/error). Defesa adicional:
 * filtra por patient_id pra evitar enumeration attack mesmo com service_role.
 */
export async function updateUtteranceLog(
  log_id: string,
  patient_id: string,
  patch: WhisperUtteranceUpdate,
): Promise<{ error: string | null }> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("whisper_utterances_log" as never)
    .update(patch as never)
    .eq("id", log_id)
    .eq("patient_id", patient_id);
  return { error: error?.message ?? null };
}
