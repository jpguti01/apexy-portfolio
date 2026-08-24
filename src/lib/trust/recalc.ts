// src/lib/trust/recalc.ts
//
// Orquestrador do recalc de trust tier.
//
// recalcOneDoctor: combina applyTransition (transitions.ts) + persistência
//   (UPDATE doctors, INSERT history quando tier muda, notify em upgrade).
//   - Sempre atualiza snapshot + calculated_at + fail_streak (mesmo sem mudança)
//   - History só quando transition.changed
//   - Notify só dispara em upgrade (verificação interna na própria função)
//
// recalcAllDoctors: itera todos doctors, lê flag uma vez, tolera erros
//   individuais (continua processando, registra em errors[]).

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { applyTransition, RANK } from './transitions';
import { evaluateTier } from './evaluate-tier';
import { loadDoctorInputs } from './tier-inputs-loader';
import { notifyTierChange } from './notify-tier-change';
import type { Tier, TierSnapshot } from './types';

type CurrentDoctorState = {
  id: string;
  profile_id: string;
  trust_tier: Tier;
  trust_evaluation_fail_streak: number;
};

type RecalcOneArgs = {
  supabase: SupabaseClient;
  currentDoctor: CurrentDoctorState;
  evaluatedTier: Tier;
  snapshot: TierSnapshot;
};

type RecalcOneResult = {
  newTier: Tier;
  changed: boolean;
  newFailStreak: number;
};

export async function recalcOneDoctor(args: RecalcOneArgs): Promise<RecalcOneResult> {
  const { supabase, currentDoctor, evaluatedTier, snapshot } = args;

  const transition = applyTransition({
    currentTier: currentDoctor.trust_tier,
    candidateTier: evaluatedTier,
    currentFailStreak: currentDoctor.trust_evaluation_fail_streak,
  });

  // Sempre atualiza snapshot e calculated_at, mesmo sem mudança
  const updateRes = await supabase
    .from('doctors')
    .update({
      trust_tier: transition.newTier,
      trust_tier_calculated_at: new Date().toISOString(),
      trust_score_snapshot: snapshot,
      trust_evaluation_fail_streak: transition.newFailStreak,
    })
    .eq('id', currentDoctor.id);

  if ((updateRes as { error: { message: string } | null }).error) {
    const err = (updateRes as { error: { message: string } }).error;
    throw new Error(`UPDATE doctors failed for ${currentDoctor.id}: ${err.message}`);
  }

  // Se mudou tier → grava history + notifica (notify só dispara em upgrade)
  if (transition.changed) {
    await supabase.from('doctor_trust_tier_history').insert({
      doctor_id: currentDoctor.id,
      from_tier: currentDoctor.trust_tier,
      to_tier: transition.newTier,
      reason: transition.reason,
      snapshot,
      changed_by_profile_id: null,
    });

    await notifyTierChange({
      supabase,
      doctorId: currentDoctor.id,
      doctorProfileId: currentDoctor.profile_id,
      fromTier: currentDoctor.trust_tier,
      toTier: transition.newTier,
    });
  }

  return {
    newTier: transition.newTier,
    changed: transition.changed,
    newFailStreak: transition.newFailStreak,
  };
}

type RecalcAllStats = {
  processed: number;
  upgraded: number;
  downgraded: number;
  unchanged: number;
  errors: Array<{ doctorId: string; message: string }>;
};

export async function recalcAllDoctors(
  supabase: SupabaseClient<Database>,
): Promise<RecalcAllStats> {
  // Lê flag uma vez
  const { data: flagRow } = await supabase
    .from('feature_flags')
    .select('enabled_globally')
    .eq('key', 'tutorials_required_for_bronze')
    .maybeSingle();
  const tutorialsRequiredForBronze =
    (flagRow as { enabled_globally?: boolean } | null)?.enabled_globally ?? false;

  // Lê todos doctors. Schema real: nenhum filtro de "ativo" — recalc é global.
  const { data: doctors, error: docsErr } = await supabase
    .from('doctors')
    .select('id, profile_id, trust_tier, trust_evaluation_fail_streak');

  if (docsErr || !doctors) {
    throw new Error(`Failed to load doctors: ${docsErr?.message ?? 'no data'}`);
  }

  const stats: RecalcAllStats = {
    processed: 0,
    upgraded: 0,
    downgraded: 0,
    unchanged: 0,
    errors: [],
  };

  // Cast via unknown porque types/database.ts ainda não foi regenerado
  // após a migration 20260507_003_trust_layer_m9.sql (mesma estratégia
  // usada nos demais módulos de trust).
  const doctorsTyped = doctors as unknown as Array<{
    id: string;
    profile_id: string;
    trust_tier: Tier | null;
    trust_evaluation_fail_streak: number | null;
  }>;

  for (const d of doctorsTyped) {
    try {
      const inputs = await loadDoctorInputs(supabase, d.id);
      const evaluated = evaluateTier(inputs, { tutorialsRequiredForBronze });
      const prev: Tier = (d.trust_tier ?? 'unranked') as Tier;
      const result = await recalcOneDoctor({
        supabase,
        currentDoctor: {
          id: d.id,
          profile_id: d.profile_id,
          trust_tier: prev,
          trust_evaluation_fail_streak: d.trust_evaluation_fail_streak ?? 0,
        },
        evaluatedTier: evaluated.tier,
        snapshot: evaluated.snapshot,
      });

      stats.processed++;
      if (result.changed) {
        const upgraded = RANK[result.newTier] > RANK[prev];
        if (upgraded) stats.upgraded++;
        else stats.downgraded++;
      } else {
        stats.unchanged++;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      stats.errors.push({ doctorId: d.id, message });
    }
  }

  return stats;
}
