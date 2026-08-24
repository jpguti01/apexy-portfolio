import type { SupabaseClient } from '@supabase/supabase-js';
import type { BillingPeriod, PaidTier, PricingAudience } from '@/lib/pricing/catalog';
import type { Database } from '@/types/database';
import type { Tier } from '@/lib/tiers';
import { runProMatching } from '@/lib/matching/run-pro-matching';
import { awardPointsSafe } from '@/lib/rewards';

type AdminSupabase = SupabaseClient<Database>;

export async function provisionPaidSubscription(args: {
  supabase: AdminSupabase;
  audience: PricingAudience;
  ownerId: string;
  tier: PaidTier;
  billingPeriod: BillingPeriod;
  provider: string;
  providerPaymentId: string;
  paymentRowId: string;
  currentPeriodEnd?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  return args.audience === 'doctor'
    ? provisionDoctorSubscription(args)
    : provisionPatientSubscription(args);
}

function computePeriodEnd(args: {
  existingExpiresAt?: string | null;
  billingPeriod: BillingPeriod;
  providerPeriodEnd?: string | null;
}): string {
  if (args.providerPeriodEnd) return args.providerPeriodEnd;

  const now = new Date();
  const baseDate = args.existingExpiresAt && new Date(args.existingExpiresAt) > now
    ? new Date(args.existingExpiresAt)
    : now;
  const next = new Date(baseDate.getTime());
  next.setDate(next.getDate() + (args.billingPeriod === 'yearly' ? 365 : 30));
  return next.toISOString();
}

async function provisionDoctorSubscription(args: {
  supabase: AdminSupabase;
  ownerId: string;
  tier: PaidTier;
  billingPeriod: BillingPeriod;
  provider: string;
  providerPaymentId: string;
  currentPeriodEnd?: string | null;
}) {
  const { data: currentDoctor } = await args.supabase
    .from('doctors')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', args.ownerId)
    .maybeSingle();

  const fromTier = (currentDoctor?.subscription_tier as Tier | null) ?? null;
  const newExpiresAt = computePeriodEnd({
    existingExpiresAt: currentDoctor?.subscription_expires_at ?? null,
    billingPeriod: args.billingPeriod,
    providerPeriodEnd: args.currentPeriodEnd,
  });

  const { error: tierError } = await args.supabase
    .from('doctors')
    .update({
      subscription_tier: args.tier,
      ...(currentDoctor?.subscription_tier === args.tier ? {} : { subscription_started_at: new Date().toISOString() }),
      subscription_expires_at: newExpiresAt,
    })
    .eq('id', args.ownerId);

  if (tierError) return { ok: false as const, error: 'doctor_tier_update_failed' };

  const reason: 'signup' | 'upgrade' = !fromTier || fromTier === 'free' ? 'signup' : 'upgrade';
  await args.supabase
    .from('doctor_subscription_events')
    .insert({
      doctor_id: args.ownerId,
      from_tier: fromTier,
      to_tier: args.tier,
      reason,
      notes: `paid via ${args.provider} (${args.providerPaymentId})`,
    })
    .then(({ error }) => {
      if (error) console.error('[billing/provision] doctor event insert failed', error);
    });

  if (reason === 'signup') {
    const { data: doctorWithProfile } = await args.supabase
      .from('doctors')
      .select('profile_id')
      .eq('id', args.ownerId)
      .maybeSingle();

    if (doctorWithProfile?.profile_id) {
      const { data: refRow } = await args.supabase
        .from('doctor_referrals')
        .select('id, referrer_doctor_id, reward_paid')
        .eq('referred_profile_id', doctorWithProfile.profile_id)
        .in('status', ['pending', 'registered'])
        .maybeSingle();

      if (refRow && !refRow.reward_paid) {
        await args.supabase
          .from('doctor_referrals')
          .update({
            status: 'converted',
            converted_at: new Date().toISOString(),
            reward_paid: true,
          })
          .eq('id', refRow.id);
        await awardPointsSafe({
          doctorId: refRow.referrer_doctor_id,
          action: 'referral_converted',
          referenceId: refRow.id,
          metadata: { referred_doctor_id: args.ownerId },
        });
      }
    }
  }

  return { ok: true as const };
}
async function provisionPatientSubscription(args: {
  supabase: AdminSupabase;
  ownerId: string;
  tier: PaidTier;
  billingPeriod: BillingPeriod;
  provider: string;
  providerPaymentId: string;
  paymentRowId: string;
  currentPeriodEnd?: string | null;
}) {
  const { data: currentPatient } = await args.supabase
    .from('patients')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', args.ownerId)
    .maybeSingle();

  const fromTier = (currentPatient?.subscription_tier as Tier | null) ?? null;
  const newExpiresAt = computePeriodEnd({
    existingExpiresAt: currentPatient?.subscription_expires_at ?? null,
    billingPeriod: args.billingPeriod,
    providerPeriodEnd: args.currentPeriodEnd,
  });

  const { error: tierError } = await args.supabase
    .from('patients')
    .update({
      subscription_tier: args.tier,
      ...(currentPatient?.subscription_tier === args.tier ? {} : { subscription_started_at: new Date().toISOString() }),
      subscription_expires_at: newExpiresAt,
    })
    .eq('id', args.ownerId);

  if (tierError) return { ok: false as const, error: 'patient_tier_update_failed' };

  const reason: 'signup' | 'upgrade' = !fromTier || fromTier === 'free' ? 'signup' : 'upgrade';
  await args.supabase
    .from('subscription_events')
    .insert({
      patient_id: args.ownerId,
      from_tier: fromTier,
      to_tier: args.tier,
      reason,
      notes: `paid via ${args.provider} (${args.providerPaymentId})`,
    } as never)
    .then(({ error }) => {
      if (error) console.error('[billing/provision] patient event insert failed', error);
    });

  if (args.tier === 'pro') {
    const result = await runProMatching(args.supabase, args.ownerId, args.paymentRowId);
    console.log('[billing/provision] pro auto-match', { patient: args.ownerId, result });
  }

  if (args.tier === 'master') {
    const { data: patientNow } = await args.supabase
      .from('patients')
      .select('pending_change_doctor_id')
      .eq('id', args.ownerId)
      .maybeSingle();

    const { count: activeMasterCount } = await args.supabase
      .from('specialist_assignments')
      .select('id', { count: 'exact', head: true })
      .eq('patient_id', args.ownerId)
      .eq('tier', 'master')
      .is('ended_at', null);

    const hasCompleteMasterDuo = (activeMasterCount ?? 0) >= 2;

    if (hasCompleteMasterDuo && patientNow?.pending_change_doctor_id) {
      const { processChangeFeePayment } = await import('@/lib/specialist/process-change');
      const result = await processChangeFeePayment(args.supabase, args.ownerId);
      console.log('[billing/provision] master renewal change applied', {
        patient: args.ownerId,
        result,
      });
    } else if (!hasCompleteMasterDuo) {
      await args.supabase
        .from('patients')
        .update({ needs_master_selection: true })
        .eq('id', args.ownerId)
        .then(({ error }) => {
          if (error) console.error('[billing/provision] master selection flag failed', error);
        });
    } else {
      await args.supabase
        .from('patients')
        .update({ needs_master_selection: false })
        .eq('id', args.ownerId)
        .then(({ error }) => {
          if (error) console.error('[billing/provision] master selection flag cleanup failed', error);
        });
    }
  }

  return { ok: true as const };
}
