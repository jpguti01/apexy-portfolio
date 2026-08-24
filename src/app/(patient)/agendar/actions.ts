'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { incrementConsultationQuota } from '@/lib/specialist/consultations';
import { sendText } from '@/lib/whatsapp/evolution';

export type BookMasterResult =
  | { ok: true; appointment_id: string; whatsapp_sent: boolean }
  | { ok: false; error: string };

/**
 * Agenda uma consulta inclusa pro paciente Master.
 *
 * Diferente do fluxo público de `/nutricionistas/{slug}/agendar/{slot_id}`
 * (que cria PIX charge via AbacatePay), aqui:
 * - Não gera cobrança (consulta inclusa na mensalidade Master)
 * - Marca appointment como `confirmed` direto
 * - Incrementa cota mensal do paciente
 * - Notifica via WhatsApp (best-effort)
 *
 * Race condition tratada via UPDATE atomic em available_slots:
 * UPDATE ... WHERE is_available=true retorna 0 rows se outro request
 * já capturou o slot.
 */
export async function bookMasterConsultation(slotId: string): Promise<BookMasterResult> {
  if (!slotId || typeof slotId !== 'string') {
    return { ok: false, error: 'Slot inválido' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Não autenticado' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, phone')
    .eq('user_id', user.id)
    .single();
  if (!profile) return { ok: false, error: 'Perfil não encontrado' };

  const { data: patient } = await supabase
    .from('patients')
    .select(
      'id, subscription_tier, assigned_doctor_id, master_consultations_used_count, master_consultations_quota_month',
    )
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) return { ok: false, error: 'Paciente não encontrado' };
  if (patient.subscription_tier !== 'master') {
    return { ok: false, error: 'Agendamento direto disponível só pro plano Master' };
  }
  if (!patient.assigned_doctor_id) {
    return { ok: false, error: 'Especialista não atribuído' };
  }

  // Cota mensal (lazy-reset)
  const currentMonth = new Date().toISOString().slice(0, 7);
  const used =
    patient.master_consultations_quota_month === currentMonth
      ? patient.master_consultations_used_count ?? 0
      : 0;
  if (used >= 1) {
    return {
      ok: false,
      error: 'Sua cota mensal de consulta inclusa já foi usada. Renova no próximo mês.',
    };
  }

  // RLS de available_slots so permite UPDATE pelo doctor owner ou admin.
  // O paciente Master precisa fazer o claim do slot — usamos admin client
  // pra essa operação especifica (server action ja' validou tier+ownership+cota).
  const admin = createAdminClient();

  // Confirma que o slot pertence ao doctor atribuído
  const { data: slotInfo } = await admin
    .from('available_slots')
    .select('id, doctor_id, date, time, duration_min, is_available')
    .eq('id', slotId)
    .maybeSingle();
  if (!slotInfo) return { ok: false, error: 'Horário não encontrado' };
  if (slotInfo.doctor_id !== patient.assigned_doctor_id) {
    return { ok: false, error: 'Esse horário não é do seu especialista' };
  }
  if (!slotInfo.is_available) {
    return { ok: false, error: 'Esse horário já foi reservado' };
  }

  // Claim atomic via admin (bypassa RLS slots_update)
  const { data: claimed, error: claimErr } = await admin
    .from('available_slots')
    .update({ is_available: false })
    .eq('id', slotId)
    .eq('is_available', true)
    .select('id, date, time')
    .maybeSingle();
  if (claimErr) {
    console.error('[bookMaster] slot claim error', claimErr);
    return { ok: false, error: 'Falha ao reservar o horário' };
  }
  if (!claimed) {
    return { ok: false, error: 'Esse horário acabou de ser reservado por outro paciente' };
  }

  // Insert appointment: status confirmed direto, sem payment row.
  // Tambem via admin pra evitar RLS edge cases (paciente master inserindo
  // appointment vinculado ao seu assigned doctor — autorizado pela logica acima).
  const { data: appointment, error: apptErr } = await admin
    .from('appointments')
    .insert({
      patient_id: patient.id,
      doctor_id: patient.assigned_doctor_id,
      slot_id: claimed.id,
      type: 'retorno',
      status: 'confirmed',
      notes: 'Consulta inclusa Master',
    })
    .select('id')
    .single();
  if (apptErr || !appointment) {
    console.error('[bookMaster] appointment insert failed', apptErr);
    // Liberar o slot pra não deixar travado
    await admin.from('available_slots').update({ is_available: true }).eq('id', slotId);
    return { ok: false, error: 'Falha ao criar a consulta' };
  }

  // Cota (user-context — paciente atualizando seu próprio row)
  await incrementConsultationQuota(supabase, patient.id);

  // WhatsApp best-effort
  let whatsappSent = false;
  if (profile.phone) {
    const slotTime = claimed.time.slice(0, 5);
    const dateFormatted = new Date(`${claimed.date}T12:00:00`).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    });
    const firstName = (profile.name ?? 'Olá').split(' ')[0];
    const message = [
      `Olá, ${firstName}!`,
      '',
      `Sua consulta foi confirmada para *${dateFormatted}* às *${slotTime}*.`,
      '',
      'Consulta inclusa no seu plano Master — sem cobrança adicional.',
      'Te aguardo!',
    ].join('\n');
    try {
      await sendText({ phone: profile.phone, message });
      whatsappSent = true;
    } catch (err) {
      console.warn('[bookMaster] WhatsApp send failed (non-fatal)', err);
    }
  }

  revalidatePath('/agendar');
  revalidatePath('/hoje');
  return { ok: true, appointment_id: appointment.id, whatsapp_sent: whatsappSent };
}
