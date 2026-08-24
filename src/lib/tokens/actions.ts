'use server';

// Server actions thin-layer para hooks de earn chamados a partir de
// client components (ex.: <CheckinForm /> que faz upsert direto no Supabase
// browser-side e precisa creditar tokens via auth de servidor).
//
// Mantemos só endpoints best-effort aqui: nenhum caller deve depender do
// retorno para considerar a operação principal bem-sucedida.

import { createClient } from '@/lib/supabase/server';
import { earnTokensWithClient } from './earn';
import { REASON_LABELS } from './labels';

export interface AwardCheckinTokenInput {
  patientId: string;
  /** ISO YYYY-MM-DD do check-in. Usado para localizar a linha e usar o id como source_id. */
  date: string;
  /** Só credita se houver peso registrado, conforme spec. */
  hasWeight: boolean;
}

/** Resultado padronizado dos thin-wrappers de earn. */
export interface AwardTokenResult {
  ok: boolean;
  reason?: string;
  /** Quando ok=true, payload pra alimentar o `notifyToken` no client. */
  tokenEarn?: { delta: number; reason_label: string };
}

/**
 * Credita o token de checkin quando a regra de elegibilidade passa
 * (peso registrado + caps em earnTokens). Idempotente via daily_cap=1.
 *
 * É deliberadamente verbosa em retornos para manter a API estável, mas
 * o caller pode ignorar — falhas são reportadas via console.warn e
 * o resultado nunca é throw.
 */
export async function awardCheckinTokenIfEligible(
  input: AwardCheckinTokenInput
): Promise<AwardTokenResult> {
  if (!input.hasWeight) return { ok: false, reason: 'no_weight' };
  try {
    const sb = await createClient();
    // Confirma que o caller é dono do patient via auth — RLS já protege
    // mas double-checking aqui evita qualquer surface de uso indevido.
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return { ok: false, reason: 'unauthorized' };

    const { data: profile } = await sb
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!profile) return { ok: false, reason: 'no_profile' };

    const { data: patient } = await sb
      .from('patients')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (!patient || patient.id !== input.patientId) {
      return { ok: false, reason: 'forbidden' };
    }

    const { data: row } = await sb
      .from('daily_checkins')
      .select('id')
      .eq('patient_id', patient.id)
      .eq('date', input.date)
      .maybeSingle();

    const r = await earnTokensWithClient(sb, patient.id, 'checkin', {
      sourceKind: 'achievement',
      sourceId: row?.id ?? undefined,
    });
    if (r.ok) {
      return {
        ok: true,
        tokenEarn: { delta: r.delta, reason_label: REASON_LABELS.checkin },
      };
    }
    return { ok: false, reason: r.reason };
  } catch (err) {
    console.warn('[tokens/awardCheckinTokenIfEligible] failed', err);
    return { ok: false, reason: 'unknown' };
  }
}

