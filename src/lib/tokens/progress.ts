// src/lib/tokens/progress.ts
//
// Helper que produz o snapshot de progresso dos 4 milestones para um patient.
// Usado por:
//   - /conquistas/marcos (página inteira de marcos)
//   - MilestoneNudgeCard em /hoje (decide se há um milestone "perto" de fechar)
//
// Cada entry traz contadores (current/target/pct) e — quando o milestone
// já foi conquistado — sobrepõe `unlocked_at`, `expires_at` e `used_at`
// vindos de `milestone_claims`.
//
// Decisões de modelagem:
//
//   * pub_100_saves é "per_publication" — uma publicação pode ter 100 saves
//     enquanto outra tem 12. Aqui exibimos `current = max(saves limpos)` por
//     publicação do criador, comparado contra `target = 100`. Quando há um
//     claim, ele é exibido como unlocked (independente de ter sido em outra
//     publicação além da com mais saves).
//
//   * one_pro_referral é "per_referral" — claims múltiplos são possíveis. Aqui
//     mostramos o claim mais recente; o contador agregado segue mostrando
//     `current = pro_count, target = 1` ou indica claim quando já claimed.
//
//   * `pct` sempre clamped em [0, 100]. Mostrar 120% num milestone "tem 100"
//     polui a UI; para a leitura humana, "atingido" é binário.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { MILESTONES } from './catalog';
import {
  evaluatePublishingStreakWithClient,
  evaluateActiveReferralsWithClient,
} from './milestones';
import { getCleanSaveCount } from './anti-fraud';
import type { MilestoneCode, RewardKind } from './types';

export interface MilestoneProgress {
  code: MilestoneCode;
  description: string;
  reward_kind: RewardKind;
  reward_value: number;
  current: number;
  target: number;
  pct: number; // 0-100
  unlocked: boolean;
  unlocked_at?: string;
  expires_at?: string;
  used_at?: string;
}

function clampPct(current: number, target: number): number {
  if (target <= 0) return 0;
  const raw = (current / target) * 100;
  if (raw < 0) return 0;
  if (raw > 100) return 100;
  return raw;
}

export async function getMilestoneProgressForPatient(
  sb: SupabaseClient<Database>,
  patientId: string
): Promise<MilestoneProgress[]> {
  // 1. Resolve profile_id do patient (necessário para evaluators que olham
  //    creator_id em content_items).
  const { data: patientRow } = await sb
    .from('patients')
    .select('profile_id')
    .eq('id', patientId)
    .maybeSingle();
  const profileId = patientRow?.profile_id ?? '';

  // 2. four_weeks_publishing
  const fourWeeks = profileId
    ? await evaluatePublishingStreakWithClient(sb, profileId)
    : { qualifies: false, weeks_count: 0 };

  // 3. three_active_referrals + one_pro_referral
  const refs = await evaluateActiveReferralsWithClient(sb, patientId);

  // 4. pub_100_saves → maior contagem limpa em qualquer publicação publicada
  //    deste criador. Loop é O(n_publications) com 1 query agregada por pub —
  //    aceitável para criadores com até dezenas de publicações; caso vire
  //    gargalo, dá pra cachear no patient row ou expor via view.
  let maxSavesOnAnyPublication = 0;
  if (profileId) {
    const { data: pubs } = await sb
      .from('content_items')
      .select('id')
      .eq('creator_id', profileId)
      .eq('status', 'published')
      .in('kind', ['recipe', 'workout']);
    for (const pub of pubs ?? []) {
      const count = await getCleanSaveCount(sb, pub.id);
      if (count > maxSavesOnAnyPublication) maxSavesOnAnyPublication = count;
    }
  }

  // 5. Monta entries com counters (sem overlay de claim ainda)
  const entries: MilestoneProgress[] = [
    {
      code: 'four_weeks_publishing',
      description: MILESTONES.four_weeks_publishing.description,
      reward_kind: MILESTONES.four_weeks_publishing.reward_kind,
      reward_value: MILESTONES.four_weeks_publishing.reward_value,
      current: fourWeeks.weeks_count,
      target: 4,
      pct: clampPct(fourWeeks.weeks_count, 4),
      unlocked: false,
    },
    {
      code: 'pub_100_saves',
      description: MILESTONES.pub_100_saves.description,
      reward_kind: MILESTONES.pub_100_saves.reward_kind,
      reward_value: MILESTONES.pub_100_saves.reward_value,
      current: maxSavesOnAnyPublication,
      target: 100,
      pct: clampPct(maxSavesOnAnyPublication, 100),
      unlocked: false,
    },
    {
      code: 'three_active_referrals',
      description: MILESTONES.three_active_referrals.description,
      reward_kind: MILESTONES.three_active_referrals.reward_kind,
      reward_value: MILESTONES.three_active_referrals.reward_value,
      current: refs.active_count,
      target: 3,
      pct: clampPct(refs.active_count, 3),
      unlocked: false,
    },
    {
      code: 'one_pro_referral',
      description: MILESTONES.one_pro_referral.description,
      reward_kind: MILESTONES.one_pro_referral.reward_kind,
      reward_value: MILESTONES.one_pro_referral.reward_value,
      current: refs.pro_count,
      target: 1,
      pct: clampPct(refs.pro_count, 1),
      unlocked: false,
    },
  ];

  // 6. Overlay de claims existentes
  const { data: claims } = await sb
    .from('milestone_claims')
    .select('milestone_code, claimed_at, expires_at, used_at')
    .eq('patient_id', patientId)
    .order('claimed_at', { ascending: false });

  if (claims?.length) {
    for (const entry of entries) {
      // Pega o claim mais recente para esse milestone_code (queremos o
      // expires_at mais novo + used_at mais recente).
      const claim = claims.find((c) => c.milestone_code === entry.code);
      if (claim) {
        entry.unlocked = true;
        entry.pct = 100;
        entry.unlocked_at = claim.claimed_at;
        if (claim.expires_at) entry.expires_at = claim.expires_at;
        if (claim.used_at) entry.used_at = claim.used_at;
      }
    }
  }

  return entries;
}
