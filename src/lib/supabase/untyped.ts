import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Escape hatch para tabelas/colunas que ainda não estão na regen
 * dos tipos em `@/types/database`. Retorna o cliente Supabase com
 * `from()` digitado como `any` — o caller faz cast do resultado pra
 * shape esperada (geralmente com `as { ... } | null`).
 *
 * Use quando:
 * - Migration acabou de adicionar tabelas/colunas e a regen do
 *   `database.ts` ainda não rodou
 * - Quer evitar `as any` espalhado pelo código pra satisfazer lint
 *
 * Esse arquivo concentra o ÚNICO `eslint-disable` aceito pra esse
 * pattern. Não duplicar o cast em outros lugares.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type UntypedSupabase = { from: (table: string) => any };

export function untyped(sb: SupabaseClient): UntypedSupabase {
  return sb as unknown as UntypedSupabase;
}
