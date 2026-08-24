import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/**
 * Garante uma linha em `email_preferences` pro user_id e retorna o estado.
 * Pra usar antes de envios de marketing — pula se `marketingOptedIn=false`,
 * passa `unsubscribeToken` pro template senão.
 *
 * Retorna `null` em erro de DB (caller decide se pula ou envia sem token).
 */
export async function ensureEmailPreferences(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<{ marketingOptedIn: boolean; unsubscribeToken: string } | null> {
  const { data: existing } = await supabase
    .from('email_preferences')
    .select('user_id, marketing_opted_in, unsubscribe_token')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    return {
      marketingOptedIn: existing.marketing_opted_in,
      unsubscribeToken: existing.unsubscribe_token,
    };
  }

  const { data: created, error } = await supabase
    .from('email_preferences')
    .insert({ user_id: userId })
    .select('user_id, marketing_opted_in, unsubscribe_token')
    .maybeSingle();

  if (error || !created) return null;

  return {
    marketingOptedIn: created.marketing_opted_in,
    unsubscribeToken: created.unsubscribe_token,
  };
}
