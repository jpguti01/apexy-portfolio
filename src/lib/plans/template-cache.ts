import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json } from '@/types/database'

type Kind = 'nutrition' | 'workout'
type Client = SupabaseClient<Database>

export async function countTemplates(supabase: Client, kind: Kind): Promise<number> {
  const { count, error } = await supabase
    .from('plan_templates')
    .select('id', { count: 'exact', head: true })
    .eq('kind', kind)
    .eq('is_blacklisted', false)
  if (error) {
    console.error('[template-cache] count error', error)
    return 0
  }
  return count ?? 0
}

export type LookupResult = {
  id: string
  payload: Json
  usage_count: number
}

export async function lookupTemplate(
  supabase: Client,
  kind: Kind,
  promptVer: string,
  signatureHash: string,
): Promise<LookupResult | null> {
  const { data, error } = await supabase
    .from('plan_templates')
    .select('id, payload, usage_count')
    .eq('kind', kind)
    .eq('ai_prompt_ver', promptVer)
    .eq('signature_hash', signatureHash)
    .eq('is_blacklisted', false)
    .maybeSingle()

  if (error) {
    console.error('[template-cache] lookup error', error)
    return null
  }
  if (!data) return null

  // bumping fire-and-forget
  await supabase
    .from('plan_templates')
    .update({ usage_count: data.usage_count + 1, last_used_at: new Date().toISOString() })
    .eq('id', data.id)

  return data
}

export type UpsertInput = {
  kind: Kind
  signature_hash: string
  signature_data: Json
  payload: Json
  ai_model: string
  ai_prompt_ver: string
}

export async function upsertTemplate(
  supabase: Client,
  input: UpsertInput,
): Promise<{ id: string; payload: Json }> {
  const { data, error } = await supabase
    .from('plan_templates')
    .upsert(
      {
        kind: input.kind,
        signature_hash: input.signature_hash,
        signature_data: input.signature_data,
        payload: input.payload,
        ai_model: input.ai_model,
        ai_prompt_ver: input.ai_prompt_ver,
      },
      { onConflict: 'kind,ai_prompt_ver,signature_hash', ignoreDuplicates: false },
    )
    .select('id, payload')
    .single()

  if (error || !data) {
    throw new Error(`upsertTemplate failed: ${error?.message ?? 'no data'}`)
  }
  return data
}
