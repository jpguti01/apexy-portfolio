/**
 * Tipos e helpers do schema acrescentado pela migração `20260426_003_junction_integration.sql`:
 *   - tabela `webhook_events` (nova)
 *   - coluna `patients.junction_user_id` (nova)
 *
 * Como o `Database` autogerado em `src/types/database.ts` ainda não inclui
 * essas estruturas, o módulo Junction usa um `SupabaseClient` sem genérico
 * (untyped), e a tipagem de payloads é fornecida pelos contratos `WebhookEvent*`
 * abaixo.
 *
 * Apos `supabase gen types typescript --project-id <project-ref> > src/types/database.ts`
 * regenerar o schema, `JunctionSupabaseClient` pode virar `SupabaseClient<Database>`
 * com tipagem completa (sem perda de funcionalidade).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type WebhookEventStatus = "received" | "processed" | "skipped" | "error";
export type WebhookProvider = "junction" | "abacatepay" | "whatsapp";

export interface WebhookEventRow {
  id: string;
  provider: string;
  event_id: string;
  event_type: string;
  user_id: string | null;
  patient_id: string | null;
  payload: unknown;
  status: WebhookEventStatus;
  error: string | null;
  received_at: string;
  processed_at: string | null;
}

export interface WebhookEventInsert {
  id?: string;
  provider: WebhookProvider;
  event_id: string;
  event_type: string;
  user_id?: string | null;
  patient_id?: string | null;
  payload: unknown;
  status: WebhookEventStatus;
  error?: string | null;
  received_at?: string;
  processed_at?: string | null;
}

export interface WebhookEventUpdate {
  patient_id?: string | null;
  status?: WebhookEventStatus;
  error?: string | null;
  processed_at?: string | null;
}

/**
 * Cliente Supabase usado pelo módulo Junction.
 *
 * Desparametrizado de propósito: o `Database` gerado ainda não conhece
 * `webhook_events` nem `patients.junction_user_id`. Quando os tipos forem
 * regenerados, basta trocar pra `SupabaseClient<Database>`.
 */
export type JunctionSupabaseClient = SupabaseClient;

/**
 * Cast pontual e isolado. Uma única chamada `as` em todo o módulo.
 */
export function asJunctionClient(client: SupabaseClient): JunctionSupabaseClient {
  return client;
}
