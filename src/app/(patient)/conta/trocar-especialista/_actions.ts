'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { createPixCharge } from '@/lib/abacatepay/client';
import { CHANGE_FEE_CENTS, decideChange } from '@/lib/specialist/change-rules';

export type ChangeResult =
  | { ok: true; kind: 'pending_renewal'; daysUntilRenewal: number }
  | { ok: true; kind: 'fee_pix_created'; paymentLink: string; brCode: string; brCodeBase64: string; appointmentId: string }
  | { ok: false; error: string };

/**
 * Solicita troca de especialista pro Master patient.
 * - >= 7d pra renovacao: marca pending, cron processa na renovacao (gratis)
 * - <  7d (ou troca antecipada): cria PIX da taxa, webhook abacatepay processa
 *   o change quando payment for paid.
 */
export async function requestSpecialistChange(newDoctorId: string): Promise<ChangeResult> {
  if (!newDoctorId) return { ok: false, error: 'Especialista inválido' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Não autenticado' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, phone, cpf')
    .eq('user_id', user.id)
    .single();
  if (!profile) return { ok: false, error: 'Perfil não encontrado' };

  const admin = createAdminClient();
  const { data: patient } = await admin
    .from('patients')
    .select('id, subscription_tier, assigned_doctor_id, subscription_expires_at, pending_change_doctor_id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) return { ok: false, error: 'Paciente não encontrado' };
  if (patient.subscription_tier !== 'master') {
    return { ok: false, error: 'Troca de especialista é apenas pro plano Master' };
  }
  if (patient.assigned_doctor_id === newDoctorId) {
    return { ok: false, error: 'Esse já é o seu especialista atual' };
  }
  if (patient.pending_change_doctor_id) {
    return { ok: false, error: 'Você já tem uma troca pendente. Aguarde a renovação ou cancele a anterior.' };
  }

  // Valida que doctor alvo aceita Master + tem vaga
  const { data: targetDoctor } = await admin
    .from('doctors')
    .select('id, accepting_master_patients, max_master_patients')
    .eq('id', newDoctorId)
    .maybeSingle();
  if (!targetDoctor) return { ok: false, error: 'Especialista não encontrado' };
  if (!targetDoctor.accepting_master_patients) {
    return { ok: false, error: 'Esse especialista não está aceitando novos pacientes' };
  }
  const { count: targetActiveCount } = await admin
    .from('specialist_assignments')
    .select('*', { count: 'exact', head: true })
    .eq('doctor_id', newDoctorId)
    .eq('tier', 'master')
    .is('ended_at', null);
  if ((targetActiveCount ?? 0) >= (targetDoctor.max_master_patients ?? 10)) {
    return { ok: false, error: 'Especialista sem vaga no momento' };
  }

  const decision = decideChange({ subscriptionExpiresAt: patient.subscription_expires_at });
  if (decision.kind === 'blocked') {
    return { ok: false, error: 'Assinatura inativa' };
  }

  // Caminho 1: troca gratis, dentro da janela de renovacao
  if (decision.kind === 'free') {
    const { error } = await admin
      .from('patients')
      .update({
        pending_change_doctor_id: newDoctorId,
        pending_change_requested_at: new Date().toISOString(),
        pending_change_fee_payment_id: null,
      })
      .eq('id', patient.id);
    if (error) return { ok: false, error: error.message };

    revalidatePath('/conta');
    revalidatePath('/hoje');
    return { ok: true, kind: 'pending_renewal', daysUntilRenewal: decision.daysUntilRenewal };
  }

  // Caminho 2: taxa antecipada via PIX
  if (!profile.cpf) {
    return { ok: false, error: 'Cadastre seu CPF antes (Perfil > CPF). Necessário pra emitir cobrança.' };
  }

  const externalId = `change_fee_${patient.id}_${Date.now()}`;
  let charge: Awaited<ReturnType<typeof createPixCharge>>;
  try {
    charge = await createPixCharge({
      amount: CHANGE_FEE_CENTS / 100,
      description: 'Apexy — Troca antecipada de especialista (Master)',
      customer: {
        name: profile.name ?? 'Cliente Apexy',
        taxId: profile.cpf,
        email: user.email ?? '',
        cellphone: (profile.phone ?? '').replace(/\D/g, ''),
      },
      externalId,
    });
  } catch (err) {
    console.error('[requestChange] PIX charge error', err);
    return { ok: false, error: 'Falha ao gerar cobrança. Tente novamente.' };
  }

  // Insere payment + marca pending change
  const { data: paymentRow, error: payErr } = await admin
    .from('payments')
    .insert({
      abacatepay_id: charge.id,
      abacatepay_link: charge.url ?? null,
      amount: CHANGE_FEE_CENTS / 100,
      status: 'pending',
      external_id: externalId,
      pix_brcode: charge.brCode ?? null,
      pix_brcode_base64: charge.brCodeBase64 ?? null,
    })
    .select('id')
    .single();
  if (payErr || !paymentRow) {
    console.error('[requestChange] payment insert error', payErr);
    return { ok: false, error: 'Falha ao registrar cobrança.' };
  }

  const { error: upErr } = await admin
    .from('patients')
    .update({
      pending_change_doctor_id: newDoctorId,
      pending_change_requested_at: new Date().toISOString(),
      pending_change_fee_payment_id: paymentRow.id,
    })
    .eq('id', patient.id);
  if (upErr) {
    console.error('[requestChange] patient update error', upErr);
    return { ok: false, error: upErr.message };
  }

  return {
    ok: true,
    kind: 'fee_pix_created',
    paymentLink: charge.url ?? '',
    brCode: charge.brCode ?? '',
    brCodeBase64: charge.brCodeBase64 ?? '',
    appointmentId: paymentRow.id,
  };
}

/** Cancela troca pendente — só se ainda nao paga (free) ou cobrança ainda pending. */
export async function cancelPendingChange(): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Não autenticado' };

  const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single();
  if (!profile) return { ok: false, error: 'Perfil não encontrado' };

  const admin = createAdminClient();
  const { data: patient } = await admin
    .from('patients')
    .select('id, pending_change_fee_payment_id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) return { ok: false, error: 'Paciente não encontrado' };

  // Se ja' tem payment paid, nao deixa cancelar (refund e' manual via admin).
  if (patient.pending_change_fee_payment_id) {
    const { data: pay } = await admin
      .from('payments')
      .select('status')
      .eq('id', patient.pending_change_fee_payment_id)
      .maybeSingle();
    if (pay?.status === 'paid') {
      return { ok: false, error: 'Cobrança já paga. Contate suporte pra reembolso.' };
    }
  }

  await admin
    .from('patients')
    .update({
      pending_change_doctor_id: null,
      pending_change_requested_at: null,
      pending_change_fee_payment_id: null,
    })
    .eq('id', patient.id);

  revalidatePath('/conta');
  revalidatePath('/hoje');
  return { ok: true };
}
