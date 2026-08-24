import Anthropic from "@anthropic-ai/sdk";
import { sendText } from "@/lib/whatsapp/evolution";
import type { ApexTool } from "./types";

const anthropicForFinancial = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function normalizePhoneBR(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) return digits;
  return null;
}

function centsToBRL(cents: number): string {
  return (cents / 100).toFixed(2);
}

const listarPagamentos: ApexTool = {
  meta: {
    scope: "financial",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Listar pagamentos",
  },
  definition: {
    name: "listar_pagamentos",
    description: "Lista pagamentos com filtros. Doctor vê só dos seus pacientes; admin vê todos.",
    input_schema: {
      type: "object" as const,
      properties: {
        status: { type: "string", enum: ["pending", "paid", "overdue", "cancelled", "all"], description: "Filtra por status. Default 'all'." },
        period_days: { type: "number", description: "Janela em dias (default 60, max 365)." },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const typed = input as { status?: string; period_days?: number };
    const status = typed.status ?? "all";
    const periodDays = Math.min(typed.period_days ?? 60, 365);
    const cutoff = new Date(Date.now() - periodDays * 86_400_000).toISOString();
    const isDoctor = user.role === "doctor";
    const doctorFilter = isDoctor && user.doctorId ? user.doctorId : null;

    let q = supabase.from("payments")
      .select(`id, amount, status, paid_at, created_at, abacatepay_link, billing_period,
               appointments!payments_appointment_id_fkey (
                 doctor_id, type,
                 patients!appointments_patient_id_fkey (
                   profiles!patients_profile_id_fkey (name)
                 )
               )`)
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(50);
    if (status !== "all") q = q.eq("status", status);
    const { data } = await q;

    const result = (data ?? [])
      .filter((p) => {
        if (!doctorFilter) return true;
        const a = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
        return a?.doctor_id === doctorFilter;
      })
      .map((p) => {
        const a = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
        const patient = a ? (Array.isArray(a.patients) ? a.patients[0] : a.patients) : null;
        const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
        const ageDays = Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86_400_000);
        return {
          id: p.id,
          amount_brl: centsToBRL(p.amount),
          status: p.status,
          paid_at: p.paid_at,
          created_at: p.created_at,
          age_days: ageDays,
          patient_name: (prof as { name?: string } | null)?.name ?? "Paciente",
          appointment_type: a?.type ?? null,
          abacatepay_link: p.abacatepay_link,
          billing_period: p.billing_period,
        };
      });

    return { result: JSON.stringify(result) };
  },
};

const resumoReceita: ApexTool = {
  meta: {
    scope: "financial",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Resumo de receita",
  },
  definition: {
    name: "resumo_receita",
    description: "Sumariza receita do período. Inclui breakdown por status e comparação com período anterior.",
    input_schema: {
      type: "object" as const,
      properties: {
        period_days: { type: "number", description: "Janela em dias (default 30)." },
        comparison: { type: "boolean", description: "Incluir período anterior pra growth %. Default true." },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const typed = input as { period_days?: number; comparison?: boolean };
    const periodDays = Math.min(typed.period_days ?? 30, 365);
    const comparison = typed.comparison ?? true;
    const isDoctor = user.role === "doctor";
    const doctorFilter = isDoctor && user.doctorId ? user.doctorId : null;

    const now = Date.now();
    const currentStart = new Date(now - periodDays * 86_400_000).toISOString();
    const previousStart = new Date(now - 2 * periodDays * 86_400_000).toISOString();
    const previousEnd = currentStart;

    async function fetchAggregate(startISO: string, endISO?: string) {
      let q = supabase.from("payments")
        .select(`amount, status,
                 appointments!payments_appointment_id_fkey (doctor_id)`)
        .gte("created_at", startISO);
      if (endISO) q = q.lt("created_at", endISO);
      const { data } = await q;
      const filtered = (data ?? []).filter((p) => {
        if (!doctorFilter) return true;
        const a = Array.isArray(p.appointments) ? p.appointments[0] : p.appointments;
        return a?.doctor_id === doctorFilter;
      });
      const agg = { paid_brl: 0, pending_brl: 0, overdue_brl: 0, total_count: filtered.length };
      for (const p of filtered) {
        const brl = p.amount / 100;
        if (p.status === "paid") agg.paid_brl += brl;
        else if (p.status === "pending") agg.pending_brl += brl;
        else if (p.status === "overdue") agg.overdue_brl += brl;
      }
      return agg;
    }

    const current = await fetchAggregate(currentStart);
    const previous = comparison ? await fetchAggregate(previousStart, previousEnd) : null;
    const growthPct = previous && previous.paid_brl > 0
      ? ((current.paid_brl - previous.paid_brl) / previous.paid_brl) * 100
      : null;

    return {
      result: JSON.stringify({
        period_days: periodDays,
        current,
        previous,
        growth_pct: growthPct !== null ? growthPct.toFixed(1) : null,
      }),
    };
  },
};

const draftCobranca: ApexTool = {
  meta: {
    scope: "financial",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Draft de cobrança",
  },
  definition: {
    name: "draft_cobranca",
    description: "Gera mensagem de cobrança baseada num payment_id. Não envia — só retorna texto. Usar enviar_cobranca_whatsapp depois pra mandar.",
    input_schema: {
      type: "object" as const,
      properties: {
        payment_id: { type: "string" },
        intent: { type: "string", enum: ["cobrar_novo", "lembrete_vencimento", "sugerir_parcelamento", "pos_atraso"], description: "Intenção da cobrança." },
      },
      required: ["payment_id", "intent"],
    },
  },
  async execute(input, user, supabase) {
    const typed = input as { payment_id: string; intent: string };

    const { data: payment } = await supabase.from("payments")
      .select(`amount, status, created_at, abacatepay_link,
               appointments!payments_appointment_id_fkey (
                 doctor_id, type,
                 patients!appointments_patient_id_fkey (
                   profiles!patients_profile_id_fkey (name, phone)
                 )
               )`)
      .eq("id", typed.payment_id).single();

    if (!payment) return { result: "Erro: payment não encontrado." };
    const appt = Array.isArray(payment.appointments) ? payment.appointments[0] : payment.appointments;
    if (user.role === "doctor" && user.doctorId && appt?.doctor_id !== user.doctorId) {
      return { result: "Erro: payment não pertence ao doctor atual." };
    }

    const patient = appt ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
    const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const patientName = (prof as { name?: string } | null)?.name ?? "Paciente";
    const phone = (prof as { phone?: string } | null)?.phone ?? null;
    const valor = centsToBRL(payment.amount);
    const ageDays = Math.floor((Date.now() - new Date(payment.created_at).getTime()) / 86_400_000);

    const { count: cobrancasEnviadas } = await supabase
      .from("apex_audit")
      .select("*", { count: "exact", head: true })
      .eq("entity_type", "payment")
      .eq("entity_id", typed.payment_id)
      .eq("tool_name", "enviar_cobranca_whatsapp");

    const intentTone: Record<string, string> = {
      cobrar_novo: "Tom firme mas educado, sem ameaça. Comunica urgência sem agressividade.",
      lembrete_vencimento: "Tom amigável e antecipatório. Cliente ainda não atrasou.",
      sugerir_parcelamento: "Tom de oferta. Propor parcelamento como alternativa.",
      pos_atraso: "Tom direto, expectativa de resolução. Cliente já foi cobrado antes.",
    };

    const prompt = `Gere uma mensagem WhatsApp de cobrança (máximo 300 caracteres) com intenção: ${typed.intent}.

Contexto:
- Paciente: ${patientName}
- Valor: R$ ${valor}
- Status: ${payment.status}
- Dias desde criação: ${ageDays}
- Cobranças já enviadas: ${cobrancasEnviadas ?? 0}
- Link AbacatePay: ${payment.abacatepay_link ?? "(sem link)"}

Tom: ${intentTone[typed.intent] ?? "Profissional, sem soar agressivo"}.
PT-BR. Inclua o link de pagamento se houver.
NÃO use aspas externas. Retorne APENAS o texto da mensagem.`;

    let draft = "";
    try {
      const response = await anthropicForFinancial.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 400,
        temperature: 0.5,
        messages: [{ role: "user", content: prompt }],
      });
      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      draft = textBlock?.text?.trim() ?? "";
    } catch (err) {
      return { result: `Erro ao gerar draft: ${String(err)}` };
    }

    if (!draft) return { result: "Erro: LLM retornou texto vazio." };

    return {
      result: JSON.stringify({
        draft,
        phone,
        patient_name: patientName,
        amount_brl: valor,
      }),
    };
  },
};

const enviarCobrancaWhatsapp: ApexTool = {
  meta: {
    scope: "financial",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Enviar cobrança WhatsApp",
  },
  definition: {
    name: "enviar_cobranca_whatsapp",
    description: "Envia mensagem de cobrança WhatsApp via Evolution API. HIGH-STAKES: requer aprovação do especialista.",
    input_schema: {
      type: "object" as const,
      properties: {
        payment_id: { type: "string" },
        message: { type: "string", description: "Texto da mensagem (1-1500 caracteres)." },
      },
      required: ["payment_id", "message"],
    },
  },
  summarize(input) {
    const msg = (input as { message?: string }).message ?? "";
    return `Enviar cobrança: '${msg.slice(0, 80)}${msg.length > 80 ? "..." : ""}'`;
  },
  async execute(input, user, supabase) {
    const typed = input as { payment_id: string; message: string };

    if (!typed.message || typed.message.trim().length < 1) {
      return { result: "Erro: mensagem vazia." };
    }
    if (typed.message.length > 1500) {
      return { result: "Erro: mensagem muito longa (máximo 1500 caracteres)." };
    }

    const { data: payment } = await supabase.from("payments")
      .select(`amount,
               appointments!payments_appointment_id_fkey (
                 doctor_id,
                 patients!appointments_patient_id_fkey (
                   profiles!patients_profile_id_fkey (name, phone)
                 )
               )`)
      .eq("id", typed.payment_id).single();

    if (!payment) return { result: "Erro: payment não encontrado." };
    const appt = Array.isArray(payment.appointments) ? payment.appointments[0] : payment.appointments;
    if (user.role === "doctor" && user.doctorId && appt?.doctor_id !== user.doctorId) {
      return { result: "Erro: payment não pertence ao doctor atual." };
    }

    const patient = appt ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
    const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const patientName = (prof as { name?: string } | null)?.name ?? "Paciente";
    const rawPhone = (prof as { phone?: string } | null)?.phone;

    if (!rawPhone) {
      return { result: `Erro: telefone do paciente "${patientName}" está vazio. Atualize o cadastro.` };
    }
    const normalizedPhone = normalizePhoneBR(rawPhone);
    if (!normalizedPhone) {
      return { result: `Erro: telefone "${rawPhone}" não tem formato BR válido.` };
    }

    try {
      await sendText({ phone: normalizedPhone, message: typed.message });
    } catch (err) {
      return { result: `Erro ao enviar via Evolution: ${String(err)}` };
    }

    return {
      result: `Cobrança enviada para ${patientName} (${normalizedPhone}). Valor: R$ ${centsToBRL(payment.amount)}.`,
      action: "Cobrança WhatsApp enviada",
    };
  },
};

const sugerirAcaoRefund: ApexTool = {
  meta: {
    scope: "financial",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Sugerir ação refund",
  },
  definition: {
    name: "sugerir_acao_refund",
    description: "Analisa um payment e sugere ação (refund full, parcial, manter, escalar). NÃO executa — apenas recomenda. Usuário decide e age externamente.",
    input_schema: {
      type: "object" as const,
      properties: {
        payment_id: { type: "string" },
        motivo: { type: "string", description: "Motivo da análise (ex: 'cliente reclamou', 'cancelou plano', 'errou tipo de cobrança')." },
      },
      required: ["payment_id", "motivo"],
    },
  },
  async execute(input, user, supabase) {
    const typed = input as { payment_id: string; motivo: string };

    const { data: payment } = await supabase.from("payments")
      .select(`amount, status, paid_at, created_at,
               appointments!payments_appointment_id_fkey (
                 doctor_id, type,
                 patients!appointments_patient_id_fkey (
                   id,
                   subscription_tier,
                   profiles!patients_profile_id_fkey (name)
                 )
               )`)
      .eq("id", typed.payment_id).single();

    if (!payment) return { result: "Erro: payment não encontrado." };
    const appt = Array.isArray(payment.appointments) ? payment.appointments[0] : payment.appointments;
    if (user.role === "doctor" && user.doctorId && appt?.doctor_id !== user.doctorId) {
      return { result: "Erro: payment não pertence ao doctor atual." };
    }

    const patient = appt ? (Array.isArray(appt.patients) ? appt.patients[0] : appt.patients) : null;
    const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const patientName = (prof as { name?: string } | null)?.name ?? "Paciente";
    const tier = (patient as { subscription_tier?: string } | null)?.subscription_tier ?? "free";
    const valor = centsToBRL(payment.amount);
    const ageDays = Math.floor((Date.now() - new Date(payment.created_at).getTime()) / 86_400_000);

    const { count: paymentsAnteriores } = patient
      ? await supabase.from("payments")
          .select(`id, appointments!inner!payments_appointment_id_fkey(patient_id)`, { count: "exact", head: true })
          .eq("appointments.patient_id", (patient as { id?: string }).id ?? "")
          .eq("status", "paid")
      : { count: 0 };

    const prompt = `Analise este pagamento e sugira a melhor ação. Você APENAS sugere — nunca afirma que vai executar refund.

Contexto:
- Paciente: ${patientName}
- Tier: ${tier}
- Pagamentos pagos anteriormente pelo paciente: ${paymentsAnteriores ?? 0}
- Valor do pagamento atual: R$ ${valor}
- Status: ${payment.status}
- Pago em: ${payment.paid_at ?? "não pago"}
- Idade: ${ageDays} dias
- Motivo declarado: ${typed.motivo}

Retorne APENAS um JSON válido com este shape (sem markdown fences, sem comentários):

{
  "sugestao": "refund_full | refund_parcial | manter | contato_humano",
  "justificativa": "Frase explicando por quê (≤200 chars).",
  "valor_sugerido_brl": null OR número (apenas se refund_parcial),
  "riscos": "Riscos da ação proposta (≤200 chars).",
  "next_step": "User precisa executar refund manualmente via dashboard AbacatePay (ou contato direto pelo motivo X)."
}`;

    let analysis = "";
    try {
      const response = await anthropicForFinancial.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 500,
        temperature: 0.3,
        messages: [{ role: "user", content: prompt }],
      });
      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      analysis = textBlock?.text?.trim() ?? "";
    } catch (err) {
      return { result: `Erro ao gerar análise: ${String(err)}` };
    }

    if (!analysis) return { result: "Erro: LLM retornou análise vazia." };

    return { result: analysis };
  },
};

export const FINANCIAL_TOOLS: ApexTool[] = [
  listarPagamentos,
  resumoReceita,
  draftCobranca,
  enviarCobrancaWhatsapp,
  sugerirAcaoRefund,
];
