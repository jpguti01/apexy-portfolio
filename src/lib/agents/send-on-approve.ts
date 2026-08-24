// Send-on-approve — orquestra o envio real de uma approval aprovada.
// - whatsapp_message: dispara via Evolution API sendText
// - cobranca: gera PIX charge AbacatePay primeiro, anexa link no texto
// - plan_draft: renderiza PDF via @react-pdf/renderer, upload Storage,
//   envia via Evolution sendMedia com caption "Seu plano alimentar"
// - report: hoje só marca como sent
//
// Atualiza agent_approvals.status pra 'sent' ou 'failed' + sent_at/send_error.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { sendText, sendMedia } from '@/lib/whatsapp/evolution';
import { createPixCharge } from '@/lib/abacatepay/client';
import { renderPlanPdf, type PlanJson } from './plan-pdf';

const PLAN_PDF_BUCKET = 'agent-plan-drafts';
const PLAN_PDF_SIGNED_URL_TTL_SEC = 60 * 60 * 24 * 7; // 7d match com approval expiry

type ApprovalRow = {
  id: string;
  doctor_id: string;
  patient_id: string | null;
  template_kind: string;
  kind: 'whatsapp_message' | 'plan_draft' | 'report';
  draft_text: string | null;
  edited_text: string | null;
  draft_json: PlanJson | null;
  status: string;
};

type PatientPhoneRow = {
  id: string;
  profile_id: string;
};

type ProfileRow = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  cpf: string | null;
};

export type SendResult =
  | { ok: true; sentMessageId?: string; chargeId?: string }
  | { ok: false; error: string };

/**
 * Envia (ou marca como sent) uma approval aprovada. Idempotente — não envia
 * de novo se já tiver status='sent'.
 */
export async function sendApproval(
  sb: SupabaseClient<Database>,
  approvalId: string,
): Promise<SendResult> {
  const sbAny = sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          maybeSingle: () => Promise<{ data: unknown }>;
        };
      };
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };

  const { data: approvalData } = await sbAny
    .from('agent_approvals')
    .select('id, doctor_id, patient_id, template_kind, kind, draft_text, edited_text, draft_json, status')
    .eq('id', approvalId)
    .maybeSingle();

  const approval = approvalData as ApprovalRow | null;
  if (!approval) return { ok: false, error: 'approval_not_found' };
  if (approval.status === 'sent') return { ok: true };
  if (approval.status !== 'approved' && approval.status !== 'edited') {
    return { ok: false, error: `cannot send from status: ${approval.status}` };
  }

  const text = (approval.edited_text ?? approval.draft_text ?? '').trim();
  if (!text && approval.kind === 'whatsapp_message') {
    return await markFailed(sb, approvalId, 'empty_text');
  }

  // plan_draft: renderiza PDF + upload Storage + envia via Evolution sendMedia
  if (approval.kind === 'plan_draft') {
    return await sendPlanDraftPdf(sb, approval);
  }

  // report: hoje só marca sent (sub-features futuras)
  if (approval.kind === 'report') {
    await sbAny.from('agent_approvals').update({
      status: 'sent',
      sent_at: new Date().toISOString(),
    }).eq('id', approvalId);
    return { ok: true };
  }

  if (!approval.patient_id) {
    return await markFailed(sb, approvalId, 'no_patient_id');
  }

  // Busca phone do paciente
  const { data: patientData } = await sbAny
    .from('patients')
    .select('id, profile_id')
    .eq('id', approval.patient_id)
    .maybeSingle();
  const patient = patientData as PatientPhoneRow | null;
  if (!patient) return await markFailed(sb, approvalId, 'patient_not_found');

  const { data: profileData } = await sbAny
    .from('profiles')
    .select('id, name, phone, email, cpf')
    .eq('id', patient.profile_id)
    .maybeSingle();
  const profile = profileData as ProfileRow | null;
  if (!profile?.phone) return await markFailed(sb, approvalId, 'patient_no_phone');

  let finalText = text;
  let chargeId: string | undefined;

  // Pra cobranca_educada, gera AbacatePay PIX charge e anexa link
  if (approval.template_kind === 'cobranca_educada') {
    if (!profile.cpf) {
      return await markFailed(sb, approvalId, 'patient_no_cpf_for_charge');
    }
    try {
      // Busca payment overdue mais recente do paciente pra valor real
      const sbAnyPay = sb as unknown as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (col: string, val: unknown) => {
              eq: (col: string, val: unknown) => {
                order: (c: string, o: { ascending: boolean }) => {
                  limit: (n: number) => Promise<{ data: { id: string; amount: number; appointment_id: string }[] | null }>;
                };
              };
            };
          };
        };
      };
      const { data: paymentRows } = await sbAnyPay
        .from('payments')
        .select('id, amount, appointment_id, appointments!inner(patient_id)')
        .eq('status', 'overdue')
        .eq('appointments.patient_id', approval.patient_id)
        .order('created_at', { ascending: false })
        .limit(1);
      const payment = paymentRows?.[0];

      if (payment) {
        const charge = await createPixCharge({
          amount: payment.amount / 100, // cents → reais
          description: 'Cobrança Apex — pagamento pendente',
          customer: {
            name: profile.name ?? 'Paciente',
            taxId: profile.cpf,
            email: profile.email ?? 'no-email@apex.local',
            cellphone: profile.phone,
          },
          externalId: `cobranca_${payment.id}_${Date.now()}`,
        });
        chargeId = charge.id;
        finalText = `${text}\n\nLink de pagamento PIX (3 dias):\n${charge.url}`;
      }
    } catch (err) {
      // Charge falhou — manda texto sem link (graceful degrade)
      console.warn('[send-on-approve] AbacatePay charge failed', err);
    }
  }

  // Envia via Evolution
  try {
    const evolutionRes = await sendText({
      phone: profile.phone,
      message: finalText,
    });
    await sbAny.from('agent_approvals').update({
      status: 'sent',
      sent_at: new Date().toISOString(),
    }).eq('id', approvalId);
    return { ok: true, sentMessageId: evolutionRes.key?.id, chargeId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return await markFailed(sb, approvalId, `evolution_failed: ${msg.slice(0, 200)}`);
  }
}

/**
 * Renderiza PDF do plan_draft, faz upload pro bucket agent-plan-drafts,
 * envia via Evolution sendMedia com caption identificando o plano.
 *
 * Doctor name é buscado pra incluir no PDF + na caption. Patient phone
 * + name vêm de patients → profiles.
 */
async function sendPlanDraftPdf(
  sb: SupabaseClient<Database>,
  approval: ApprovalRow,
): Promise<SendResult> {
  const sbAny = sb as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          maybeSingle: () => Promise<{ data: unknown }>;
        };
      };
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
    storage: {
      from: (b: string) => {
        upload: (path: string, body: Uint8Array, opts?: { contentType?: string; upsert?: boolean }) => Promise<{ error: { message: string } | null }>;
        createSignedUrl: (path: string, expiresIn: number) => Promise<{ data: { signedUrl: string } | null; error: { message: string } | null }>;
      };
    };
  };

  if (!approval.patient_id) {
    return await markFailed(sb, approval.id, 'no_patient_id_for_plan');
  }
  if (!approval.draft_json) {
    return await markFailed(sb, approval.id, 'plan_draft_missing_json');
  }

  // Lookups: patient profile + doctor name
  const { data: patientData } = await sbAny
    .from('patients')
    .select('id, profile_id')
    .eq('id', approval.patient_id)
    .maybeSingle();
  const patient = patientData as PatientPhoneRow | null;
  if (!patient) return await markFailed(sb, approval.id, 'patient_not_found');

  const { data: profileData } = await sbAny
    .from('profiles')
    .select('id, name, phone, email, cpf')
    .eq('id', patient.profile_id)
    .maybeSingle();
  const profile = profileData as ProfileRow | null;
  if (!profile?.phone) return await markFailed(sb, approval.id, 'patient_no_phone');

  const { data: doctorRow } = await sbAny
    .from('doctors').select('id, profile_id').eq('id', approval.doctor_id).maybeSingle();
  const doctor = doctorRow as { profile_id: string } | null;
  let doctorName = 'Seu nutricionista';
  if (doctor) {
    const { data: docProfile } = await sbAny
      .from('profiles').select('id, name, phone, email, cpf').eq('id', doctor.profile_id).maybeSingle();
    const dp = docProfile as ProfileRow | null;
    if (dp?.name) doctorName = dp.name;
  }

  // Render PDF
  let pdfBytes: Uint8Array;
  try {
    pdfBytes = await renderPlanPdf({
      patientName: profile.name ?? 'Paciente',
      doctorName,
      generatedAt: new Date().toISOString(),
      plan: approval.draft_json,
      notes: approval.edited_text ?? approval.draft_text ?? undefined,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return await markFailed(sb, approval.id, `pdf_render_failed: ${msg.slice(0, 200)}`);
  }

  // Upload pra Storage
  const pdfPath = `${approval.id}.pdf`;
  const { error: uploadErr } = await sbAny.storage.from(PLAN_PDF_BUCKET).upload(
    pdfPath,
    pdfBytes,
    { contentType: 'application/pdf', upsert: true },
  );
  if (uploadErr) {
    return await markFailed(sb, approval.id, `pdf_upload_failed: ${uploadErr.message.slice(0, 200)}`);
  }

  // Signed URL pra cache + envio
  const { data: signedData } = await sbAny.storage.from(PLAN_PDF_BUCKET).createSignedUrl(
    pdfPath,
    PLAN_PDF_SIGNED_URL_TTL_SEC,
  );

  // Envia via Evolution sendMedia
  const base64 = Buffer.from(pdfBytes).toString('base64');
  const filename = `plano-alimentar-${(profile.name ?? 'paciente').toLowerCase().replace(/\s+/g, '-')}.pdf`;
  try {
    const evolutionRes = await sendMedia({
      phone: profile.phone,
      mediaBase64: base64,
      mimetype: 'application/pdf',
      filename,
      mediatype: 'document',
      caption: `Plano alimentar elaborado por ${doctorName} via Apex. Bom plano!`,
    });
    await sbAny.from('agent_approvals').update({
      status: 'sent',
      sent_at: new Date().toISOString(),
      pdf_path: pdfPath,
    }).eq('id', approval.id);
    return {
      ok: true,
      sentMessageId: evolutionRes.key?.id,
      // Signed URL serve pro doctor abrir no admin (cached)
      chargeId: signedData?.signedUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Não falha o approval — PDF foi gerado, doctor pode reenviar manualmente
    await sbAny.from('agent_approvals').update({
      pdf_path: pdfPath,
    }).eq('id', approval.id);
    return await markFailed(sb, approval.id, `evolution_media_failed: ${msg.slice(0, 200)}`);
  }
}

async function markFailed(
  sb: SupabaseClient<Database>,
  approvalId: string,
  reason: string,
): Promise<SendResult> {
  const sbAny = sb as unknown as {
    from: (t: string) => {
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  await sbAny.from('agent_approvals').update({
    status: 'failed',
    send_error: reason,
    sent_at: new Date().toISOString(),
  }).eq('id', approvalId);
  return { ok: false, error: reason };
}
