/**
 * Apex Rewards — Programa de indicação (Sprint 4).
 *
 * Spec: docs/superpowers/specs/2026-05-08-apex-rewards-doctor-program-design.md
 *
 * Fluxo:
 *   1. Visitante chega em /qualquer-página?ref=APEX-CODE → middleware seta cookie
 *      `apx_ref` (90 dias)
 *   2. Quando esse visitante completa signup como doctor → endpoint /api/register
 *      lê cookie via `captureReferralOnSignup()`, valida (anti-fraude),
 *      cria row em doctor_referrals com status='registered'
 *   3. Quando esse novo doctor PAGA primeira mensalidade → webhook AbacatePay
 *      marca row como status='converted' e chama awardPointsSafe(referrer, 'referral_converted')
 *      (já implementado em Sprint 2)
 */
import 'server-only';
import { createHash } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/server';
import { REFERRAL_CONFIG } from './config';

export const REF_COOKIE = 'apx_ref';
/** 90 dias — janela ampla pra fechar conversão. */
export const REF_COOKIE_MAX_AGE = 90 * 24 * 60 * 60;

/**
 * Hasheia IP + user-agent pra anti-fraude. Não armazena IP raw (LGPD-friendly).
 * Versão simples — sem salt secreto, mas combinada com tabela isolada.
 */
export function hashIpUa(ip: string | null, userAgent: string | null): string {
  const raw = `${ip ?? 'unknown'}::${userAgent ?? 'unknown'}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export interface CaptureReferralInput {
  /** profile_id do doctor recém-criado. */
  newDoctorProfileId: string;
  /** Código vindo do cookie (ex: "APEX-MARINA1234"). */
  referralCode: string;
  /** Pra anti-fraude. */
  ipHash?: string;
  userAgent?: string;
}

export interface CaptureReferralResult {
  ok: boolean;
  reason?: 'not_found' | 'self_referral' | 'reciprocal' | 'duplicate' | 'fraud_ip_match';
  referralId?: string;
}

/**
 * Captura referral no signup. Chamado por /api/register quando criar um doctor.
 * Best-effort: se falhar por qualquer razão, signup continua. Anti-fraude:
 *   - Self-referral: rejeita se referrer == novo doctor
 *   - Reciprocal: rejeita se já existe referral A→B na direção contrária
 *   - Duplicate: rejeita se já existe row pro mesmo profile
 *   - IP match: rejeita se últimos 5 referrals do mesmo referrer têm mesmo ipHash
 */
export async function captureReferralOnSignup(input: CaptureReferralInput): Promise<CaptureReferralResult> {
  const code = input.referralCode.trim().toUpperCase();
  if (!code) return { ok: false, reason: 'not_found' };

  const admin = createAdminClient();

  // 1. Lookup referrer pelo código
  const { data: referrerRewards } = await admin
    .from('doctor_rewards')
    .select('doctor_id')
    .eq('referral_code', code)
    .maybeSingle();
  if (!referrerRewards) return { ok: false, reason: 'not_found' };

  // 2. Resolver doctor_id do novo doctor (referred)
  const { data: newDoctor } = await admin
    .from('doctors')
    .select('id, profile_id')
    .eq('profile_id', input.newDoctorProfileId)
    .maybeSingle();

  // Self-referral check (caso o referrer crie nova conta com mesmo profile —
  // edge case, mas vale checar)
  if (newDoctor?.id === referrerRewards.doctor_id) {
    return { ok: false, reason: 'self_referral' };
  }

  // 3. Duplicate check — alguém já tentou referenciar esse profile?
  const { data: existingDup } = await admin
    .from('doctor_referrals')
    .select('id')
    .eq('referred_profile_id', input.newDoctorProfileId)
    .maybeSingle();
  if (existingDup) return { ok: false, reason: 'duplicate' };

  // 4. Reciprocal check — o novo doctor já indicou o referrer antes?
  if (newDoctor?.id) {
    const { data: reverseRef } = await admin
      .from('doctor_referrals')
      .select('id')
      .eq('referrer_doctor_id', newDoctor.id)
      .maybeSingle();
    if (reverseRef) {
      // Existe referral reverso — flag como suspeita.
      // Não bloqueia o registro mas marca como expired pra não pagar reward.
      const { data: insertedFlag } = await admin
        .from('doctor_referrals')
        .insert({
          referrer_doctor_id: referrerRewards.doctor_id,
          referred_profile_id: input.newDoctorProfileId,
          referral_code: code,
          status: 'expired',
          ip_hash: input.ipHash ?? null,
          user_agent: input.userAgent ?? null,
        })
        .select('id')
        .single();
      return { ok: false, reason: 'reciprocal', referralId: insertedFlag?.id };
    }
  }

  // 5. IP fraud check — últimos 5 referrals desse referrer com mesmo ipHash
  if (input.ipHash) {
    const { data: sameIp } = await admin
      .from('doctor_referrals')
      .select('id')
      .eq('referrer_doctor_id', referrerRewards.doctor_id)
      .eq('ip_hash', input.ipHash)
      .order('created_at', { ascending: false })
      .limit(5);
    if (sameIp && sameIp.length >= 2) {
      // 2+ rows com mesmo IP do mesmo referrer → fraud flag
      const { data: insertedFlag } = await admin
        .from('doctor_referrals')
        .insert({
          referrer_doctor_id: referrerRewards.doctor_id,
          referred_profile_id: input.newDoctorProfileId,
          referral_code: code,
          status: 'expired',
          ip_hash: input.ipHash,
          user_agent: input.userAgent ?? null,
        })
        .select('id')
        .single();
      return { ok: false, reason: 'fraud_ip_match', referralId: insertedFlag?.id };
    }
  }

  // 6. Inserir referral válido (status='registered')
  const { data: inserted, error } = await admin
    .from('doctor_referrals')
    .insert({
      referrer_doctor_id: referrerRewards.doctor_id,
      referred_profile_id: input.newDoctorProfileId,
      referral_code: code,
      status: 'registered',
      registered_at: new Date().toISOString(),
      reward_credit_brl: REFERRAL_CONFIG.referrerCreditBRL,
      reward_points: REFERRAL_CONFIG.referrerPoints,
      ip_hash: input.ipHash ?? null,
      user_agent: input.userAgent ?? null,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    console.error('[rewards/referral] insert failed', { error, code });
    return { ok: false, reason: 'not_found' };
  }

  return { ok: true, referralId: inserted.id };
}

// ============================================================================
// Stats query — pro endpoint /api/rewards/referral
// ============================================================================

export interface ReferralStats {
  referralCode: string | null;
  invited: number;
  registered: number;
  converted: number;
  expired: number;
  totalCreditBRL: number;
  totalPointsEarned: number;
  /** A partir desse N de conversões, doctor ganha mês grátis bônus. */
  bonusFreeMonthThreshold: number;
  bonusFreeMonthEligible: boolean;
}

export async function getReferralStats(doctorId: string): Promise<ReferralStats> {
  const admin = createAdminClient();

  const [rewardsRes, referralsRes] = await Promise.all([
    admin
      .from('doctor_rewards')
      .select('referral_code')
      .eq('doctor_id', doctorId)
      .maybeSingle(),
    admin
      .from('doctor_referrals')
      .select('status, reward_credit_brl, reward_points, reward_paid')
      .eq('referrer_doctor_id', doctorId),
  ]);

  const referrals = referralsRes.data ?? [];
  const counts = {
    invited: referrals.length,
    registered: 0,
    converted: 0,
    expired: 0,
  };
  let totalCreditBRL = 0;
  let totalPointsEarned = 0;

  for (const r of referrals) {
    const status = r.status as string;
    if (status === 'registered') counts.registered++;
    else if (status === 'converted') counts.converted++;
    else if (status === 'expired') counts.expired++;
    if (r.reward_paid) {
      totalCreditBRL += Number(r.reward_credit_brl ?? 0);
      totalPointsEarned += Number(r.reward_points ?? 0);
    }
  }

  return {
    referralCode: rewardsRes.data?.referral_code ?? null,
    invited: counts.invited,
    registered: counts.registered,
    converted: counts.converted,
    expired: counts.expired,
    totalCreditBRL,
    totalPointsEarned,
    bonusFreeMonthThreshold: REFERRAL_CONFIG.bonusFreeMonthThreshold,
    bonusFreeMonthEligible: counts.converted >= REFERRAL_CONFIG.bonusFreeMonthThreshold,
  };
}
