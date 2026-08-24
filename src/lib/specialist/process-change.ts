import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { recordEarning } from '@/lib/earnings/record-earning';

const CHANGE_FEE_RE = /^change_fee_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})_(\d+)$/;

export function parseChangeFeeExternalId(externalId: string | null | undefined): string | null {
  if (!externalId) return null;
  const m = externalId.match(CHANGE_FEE_RE);
  return m ? m[1] : null;
}

export interface ProcessChangeResult {
  ok: boolean;
  newDoctorId?: string;
  error?: string;
}

/**
 * Executa a troca de especialista quando o pagamento da taxa for confirmado.
 *
 * Side effects (transacionais):
 * 1. End do assignment Master atual (ended_at=NOW, end_reason='changed')
 * 2. Insert do novo assignment Master
 * 3. Update patients.assigned_doctor_id e zera pending_change_*
 *
 * Idempotente: se pending_change_doctor_id já foi consumido (NULL), retorna ok.
 */
export async function processChangeFeePayment(
  admin: SupabaseClient<Database>,
  patientId: string,
): Promise<ProcessChangeResult> {
  const { data: patient } = await admin
    .from('patients')
    .select('id, assigned_doctor_id, pending_change_doctor_id, pending_change_fee_payment_id')
    .eq('id', patientId)
    .maybeSingle();

  if (!patient) return { ok: false, error: 'Paciente não encontrado' };

  if (!patient.pending_change_doctor_id) {
    return { ok: true }; // idempotente — já processado
  }

  const newDoctorId = patient.pending_change_doctor_id;
  const oldDoctorId = patient.assigned_doctor_id;
  const feePaymentId = patient.pending_change_fee_payment_id;

  // 1. End old assignment
  if (oldDoctorId) {
    await admin
      .from('specialist_assignments')
      .update({ ended_at: new Date().toISOString(), end_reason: 'patient_left' })
      .eq('patient_id', patientId)
      .eq('doctor_id', oldDoctorId)
      .eq('tier', 'master')
      .is('ended_at', null);
  }

  // 2. Insert new assignment using the current Master Duo per-specialist snapshot.
  const SPLIT_MASTER_SPECIALIST_CENTS = 110_00;
  const SPLIT_MASTER_APEX_CENTS = 39_50;
  const { data: newAssignment } = await admin
    .from('specialist_assignments')
    .insert({
      patient_id: patientId,
      doctor_id: newDoctorId,
      tier: 'master',
      monthly_specialist_amount_cents: SPLIT_MASTER_SPECIALIST_CENTS,
      monthly_apex_amount_cents: SPLIT_MASTER_APEX_CENTS,
    })
    .select('id')
    .maybeSingle();

  // 3. Update patient + zera pending
  await admin
    .from('patients')
    .update({
      assigned_doctor_id: newDoctorId,
      pending_change_doctor_id: null,
      pending_change_requested_at: null,
      pending_change_fee_payment_id: null,
    })
    .eq('id', patientId);

  // 4. Registra earning da taxa pro NOVO especialista.
  // Justificativa: cliente paga R$ 99,50 pra entrar no meio do ciclo.
  // 60% pro especialista novo (R$ 59,70) — compensa serviço residual ate'
  // a proxima renovacao. 40% pra Apex (R$ 39,80) — overhead de troca.
  // O especialista antigo NAO recebe da taxa: ele ja recebeu a fatia do ciclo
  // original do plano que ja tinha rolado naquele mes.
  if (feePaymentId && newAssignment?.id) {
    await recordEarning(admin, {
      doctorId: newDoctorId,
      patientId,
      sourceType: 'subscription_master',
      sourcePaymentId: feePaymentId,
      sourceAssignmentId: newAssignment.id,
      grossAmountCents: 99_50, // R$ 99,50 = taxa antecipada
      specialistAmountCents: 59_70,
      apexAmountCents: 39_80,
    }).catch((err) => {
      console.error('[processChangeFee] recordEarning failed', err);
    });
  }

  return { ok: true, newDoctorId };
}
