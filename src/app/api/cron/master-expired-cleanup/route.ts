/**
 * Cron diário (01:00 UTC ≈ 22:00 ART): processa pacientes Master cuja
 * subscription_expires_at venceu sem renovação.
 *
 * Política: 3 dias de grace period (cliente pode atrasar um pouquinho).
 * Após isso:
 *  - End specialist_assignments ativo (ended_at=NOW, end_reason='expired_unpaid')
 *  - Downgrade pra Free (subscription_tier='free', zera pending_*)
 *  - Insert subscription_event (master→free, reason='expired')
 *  - Insert admin_alert pra acompanhamento manual (cobrança, retenção)
 *
 * Renovações pagas são tratadas pelo webhook AbacatePay — esse cron só
 * limpa quem NÃO renovou.
 */
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

const GRACE_DAYS = 3;

export async function GET(req: NextRequest) {
  // Vercel Cron envia o header Authorization com o CRON_SECRET
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - GRACE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Pacientes Master com expires_at < (NOW - 3d), excluindo já processados (tier mudou)
  const { data: expired, error: fetchErr } = await admin
    .from('patients')
    .select('id, assigned_doctor_id, subscription_expires_at')
    .eq('subscription_tier', 'master')
    .not('subscription_expires_at', 'is', null)
    .lt('subscription_expires_at', cutoff);

  if (fetchErr) {
    console.error('[master-expired-cleanup] fetch error', fetchErr);
    return NextResponse.json({ error: 'fetch_failed' }, { status: 500 });
  }

  const results: Array<{ patient_id: string; ok: boolean; error?: string }> = [];

  for (const p of expired ?? []) {
    try {
      // 1. End assignment Master ativo
      if (p.assigned_doctor_id) {
        await admin
          .from('specialist_assignments')
          .update({
            ended_at: new Date().toISOString(),
            end_reason: 'tier_downgrade',
          })
          .eq('patient_id', p.id)
          .eq('doctor_id', p.assigned_doctor_id)
          .eq('tier', 'master')
          .is('ended_at', null);
      }

      // 2. Downgrade pra Free + zera pending_*
      await admin
        .from('patients')
        .update({
          subscription_tier: 'free',
          assigned_doctor_id: null,
          needs_master_selection: false,
          pending_change_doctor_id: null,
          pending_change_requested_at: null,
          pending_change_fee_payment_id: null,
        })
        .eq('id', p.id);

      // 3. Subscription event
      await admin.from('subscription_events').insert({
        patient_id: p.id,
        from_tier: 'master',
        to_tier: 'free',
        reason: 'expired',
        notes: `Master expirou em ${p.subscription_expires_at} sem renovação (grace ${GRACE_DAYS}d).`,
      });

      // 4. Admin alert (pra reativação manual / cobrança)
      await admin.from('admin_alerts').insert({
        kind: 'master_expired_no_renewal',
        severity: 'info',
        message: `Paciente ${p.id} expirou sem renovar Master. Doctor ${p.assigned_doctor_id ?? '—'}.`,
        payload: {
          patient_id: p.id,
          expired_at: p.subscription_expires_at,
          ex_doctor_id: p.assigned_doctor_id,
        },
      });

      results.push({ patient_id: p.id, ok: true });
    } catch (err) {
      console.error('[master-expired-cleanup] failed for patient', p.id, err);
      results.push({
        patient_id: p.id,
        ok: false,
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  console.log(`[master-expired-cleanup] processed=${results.length} ok=${results.filter((r) => r.ok).length}`);

  return NextResponse.json({
    ok: true,
    processed: results.length,
    succeeded: results.filter((r) => r.ok).length,
    grace_days: GRACE_DAYS,
    cutoff,
  });
}
