// src/lib/trust/notify-tier-change.ts
//
// Notifica o doctor quando seu trust tier sobe.
// Decisão de spec: SOMENTE upgrades. Downgrade é silencioso (sem notificação).
//
// Best-effort: erro é logado, NUNCA propagado — cron de recalc não pode
// abortar o lote inteiro porque uma notificação falhou.
//
// Schema real de `notifications`:
//   - recipient_id (UUID, FK profiles, required)
//   - actor_id    (UUID, FK profiles, required) — DIFERENTE de recipient_id
//                  (CHECK constraint notifications_self_check força recipient != actor)
//   - type        (text, CHECK, expandido em 20260507_004 pra incluir 'trust_tier_upgrade')
//   - target_type (text, CHECK, expandido em 20260507_004 pra incluir 'trust_tier')
//   - target_id   (UUID nullable) — armazenamos doctor_id (entidade afetada)
//
// Por que actor_id é necessário diferente:
//   Override admin: actor = admin que aplicou (não pode ser o próprio doctor)
//   Cron: actor = primeiro admin do sistema (lookup 1x; sentinela "system trigger")
//
// INSERT policy adicionada em 20260507_006_notifications_admin_insert_policy.sql.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Tier } from './types';
import { RANK } from './transitions';

let cachedSystemActorId: string | null = null;

async function resolveSystemActor(
  supabase: SupabaseClient,
  excludeProfileId: string,
): Promise<string | null> {
  if (cachedSystemActorId && cachedSystemActorId !== excludeProfileId) {
    return cachedSystemActorId;
  }
  const sbAny = supabase as unknown as {
    from: (t: string) => {
      select: (cols: string) => {
        eq: (col: string, val: string) => {
          neq: (col: string, val: string) => {
            limit: (n: number) => {
              maybeSingle: () => Promise<{ data: { id: string } | null }>;
            };
          };
        };
      };
    };
  };
  const { data } = await sbAny
    .from('profiles')
    .select('id')
    .eq('role', 'admin')
    .neq('id', excludeProfileId)
    .limit(1)
    .maybeSingle();
  if (data?.id) {
    cachedSystemActorId = data.id;
    return data.id;
  }
  return null;
}

export async function notifyTierChange(args: {
  supabase: SupabaseClient;
  doctorId: string;
  doctorProfileId: string;
  fromTier: Tier;
  toTier: Tier;
  /** Profile que triggeerou (admin override). Se omitido, busca primeiro admin do sistema. */
  actorProfileId?: string;
}): Promise<void> {
  const { supabase, doctorId, doctorProfileId, fromTier, toTier, actorProfileId } = args;

  // Apenas upgrades — downgrade silencioso por decisão de spec.
  if (RANK[toTier] <= RANK[fromTier]) return;

  // Resolver actor (deve ser diferente do recipient — CHECK constraint)
  let actor = actorProfileId && actorProfileId !== doctorProfileId
    ? actorProfileId
    : null;
  if (!actor) {
    actor = await resolveSystemActor(supabase, doctorProfileId);
  }
  if (!actor) {
    console.error('[notifyTierChange] no system actor available — skipping notification', {
      doctorId,
      doctorProfileId,
    });
    return;
  }

  const { error } = await supabase.from('notifications').insert({
    recipient_id: doctorProfileId,
    actor_id: actor,
    type: 'trust_tier_upgrade',
    target_type: 'trust_tier',
    target_id: doctorId,
  });

  if (error) {
    console.error('[notifyTierChange] insert failed', {
      doctorId,
      doctorProfileId,
      actor,
      fromTier,
      toTier,
      error,
    });
  }
}
