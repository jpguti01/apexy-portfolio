import Anthropic from "@anthropic-ai/sdk";
import { sendText } from "@/lib/whatsapp/evolution";
import type { ApexTool } from "./types";

const anthropicForDraft = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function normalizePhoneBR(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) return digits;
  return null;
}

const listarLeads: ApexTool = {
  meta: {
    scope: "crm",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Listar leads",
  },
  definition: {
    name: "listar_leads",
    description: "Lista leads no pipeline (raw + pre_reservado + aguardando_pagamento). Doctor vê só os seus; admin vê todos.",
    input_schema: {
      type: "object" as const,
      properties: {
        stage: {
          type: "string",
          enum: ["raw", "pre_reservado", "aguardando_pagamento", "all"],
          description: "Filtra por stage. Default 'all'.",
        },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const stage = (input as { stage?: string }).stage ?? "all";
    const isDoctor = user.role === "doctor";
    const doctorFilter = isDoctor && user.doctorId ? user.doctorId : null;

    let pipelineQuery = supabase.from("appointments")
      .select(`id, status, type, created_at, patient_id,
               patients!appointments_patient_id_fkey (
                 id, goal, profiles!patients_profile_id_fkey (name, phone)
               )`)
      .in("status", ["pre_reservado", "aguardando_pagamento"]);
    if (stage === "pre_reservado") pipelineQuery = pipelineQuery.eq("status", "pre_reservado");
    if (stage === "aguardando_pagamento") pipelineQuery = pipelineQuery.eq("status", "aguardando_pagamento");
    if (doctorFilter) pipelineQuery = pipelineQuery.eq("doctor_id", doctorFilter);
    const { data: pipelineData } = await pipelineQuery.limit(50);

    let rawData: Array<{ id: string; goal: string | null; profiles: unknown }> = [];
    if (stage === "raw" || stage === "all") {
      const { data: allPatients } = await (doctorFilter
        ? supabase.from("patients")
            .select(`id, goal, profiles!patients_profile_id_fkey (name, phone)`)
            .eq("assigned_doctor_id", doctorFilter)
            .limit(100)
        : supabase.from("patients")
            .select(`id, goal, profiles!patients_profile_id_fkey (name, phone)`)
            .limit(100));
      const patientIdsWithAppts = new Set((pipelineData ?? []).map((a) => a.patient_id));
      rawData = (allPatients ?? []).filter((p) => !patientIdsWithAppts.has(p.id)).slice(0, 50);
    }

    const result: Array<Record<string, unknown>> = [];

    for (const r of rawData) {
      const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      result.push({
        patient_id: r.id,
        name: (prof as { name?: string } | null)?.name ?? "Sem nome",
        phone: (prof as { phone?: string } | null)?.phone ?? null,
        goal: r.goal,
        stage: "raw",
      });
    }

    for (const a of pipelineData ?? []) {
      const p = Array.isArray(a.patients) ? a.patients[0] : a.patients;
      const prof = p ? (Array.isArray(p.profiles) ? p.profiles[0] : p.profiles) : null;
      result.push({
        patient_id: a.patient_id,
        name: (prof as { name?: string } | null)?.name ?? "Sem nome",
        phone: (prof as { phone?: string } | null)?.phone ?? null,
        goal: (p as { goal?: string } | null)?.goal ?? null,
        stage: a.status,
      });
    }

    const patientIds = result.map((r) => r.patient_id as string);
    if (patientIds.length > 0) {
      const { data: notesData } = await supabase.from("lead_notes")
        .select("patient_id, note, created_at")
        .in("patient_id", patientIds)
        .order("created_at", { ascending: false });
      const { data: followupsData } = await supabase.from("lead_followups")
        .select("patient_id")
        .in("patient_id", patientIds)
        .eq("status", "pending");

      const notesByPatient = new Map<string, { count: number; last_excerpt: string | null }>();
      for (const n of notesData ?? []) {
        const existing = notesByPatient.get(n.patient_id);
        if (existing) existing.count++;
        else notesByPatient.set(n.patient_id, { count: 1, last_excerpt: n.note.slice(0, 100) });
      }
      const followupsCountByPatient = new Map<string, number>();
      for (const f of followupsData ?? []) {
        followupsCountByPatient.set(f.patient_id, (followupsCountByPatient.get(f.patient_id) ?? 0) + 1);
      }

      for (const r of result) {
        const pid = r.patient_id as string;
        const notes = notesByPatient.get(pid);
        r.notes_count = notes?.count ?? 0;
        r.last_note_excerpt = notes?.last_excerpt ?? null;
        r.followups_pending_count = followupsCountByPatient.get(pid) ?? 0;
      }
    }

    return { result: JSON.stringify(result.slice(0, 50)) };
  },
};

const qualificarLead: ApexTool = {
  meta: {
    scope: "crm",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Qualificar lead",
  },
  definition: {
    name: "qualificar_lead",
    description: "Adiciona uma nota textual ao lead (append-only history). Use pra registrar contexto útil pra futuro contato. Mínimo 10 caracteres na nota.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string", description: "ID do paciente/lead." },
        note: { type: "string", description: "Nota a registrar. Mínimo 10 caracteres." },
      },
      required: ["patient_id", "note"],
    },
  },
  summarize(input) {
    const note = (input as { note?: string }).note ?? "";
    return `Qualificar lead — '${note.slice(0, 60)}${note.length > 60 ? "..." : ""}'`;
  },
  async execute(input, user, supabase) {
    const typed = input as { patient_id: string; note: string };
    if (!typed.note || typed.note.trim().length < 10) {
      return { result: "Erro: nota muito curta (mínimo 10 caracteres). Adicione contexto útil pro futuro contato." };
    }
    if (!user.doctorId && user.role === "doctor") {
      return { result: "Erro: doctor_id não disponível pro usuário atual" };
    }
    const { error } = await supabase.from("lead_notes").insert({
      patient_id: typed.patient_id,
      doctor_id: user.doctorId,
      note: typed.note,
      source: "apex",
    });
    if (error) return { result: `Erro: ${error.message}` };

    const { count } = await supabase.from("lead_notes")
      .select("*", { count: "exact", head: true })
      .eq("patient_id", typed.patient_id);

    return { result: `Nota registrada — ${count ?? "?"} notas totais para este lead.`, action: "Lead qualificado" };
  },
};

const agendarFollowup: ApexTool = {
  meta: {
    scope: "crm",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Agendar follow-up",
  },
  definition: {
    name: "agendar_followup",
    description: "Agenda um lembrete de follow-up futuro pro lead. due_at deve ser uma data futura em formato ISO 8601 (ex: 2026-05-15T14:00:00Z).",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string", description: "ID do paciente/lead." },
        due_at: { type: "string", description: "Data futura ISO 8601 (com timezone UTC ou offset)." },
        note: { type: "string", description: "Nota opcional sobre o motivo do follow-up." },
      },
      required: ["patient_id", "due_at"],
    },
  },
  summarize(input) {
    const due = (input as { due_at?: string }).due_at ?? "";
    return `Agendar follow-up — ${due}`;
  },
  async execute(input, user, supabase) {
    const typed = input as { patient_id: string; due_at: string; note?: string };
    const due = new Date(typed.due_at);
    if (isNaN(due.getTime())) {
      return { result: `Erro: due_at "${typed.due_at}" não é uma data válida ISO 8601.` };
    }
    if (due.getTime() <= Date.now()) {
      return { result: "Erro: due_at precisa ser uma data futura." };
    }
    if (!user.doctorId && user.role === "doctor") {
      return { result: "Erro: doctor_id não disponível pro usuário atual" };
    }
    const { error } = await supabase.from("lead_followups").insert({
      patient_id: typed.patient_id,
      doctor_id: user.doctorId,
      due_at: due.toISOString(),
      note: typed.note ?? null,
      status: "pending",
    });
    if (error) return { result: `Erro: ${error.message}` };
    return {
      result: `Follow-up agendado pra ${due.toISOString()}.`,
      action: "Follow-up agendado",
    };
  },
};

const draftOutreachWhatsapp: ApexTool = {
  meta: {
    scope: "crm",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Draft de mensagem WhatsApp",
  },
  definition: {
    name: "draft_outreach_whatsapp",
    description: "Gera uma mensagem WhatsApp curta (≤200 caracteres) pro lead. Não envia — só retorna o texto. O especialista deve revisar antes de mandar via enviar_outreach_whatsapp.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string", description: "ID do lead." },
        intent: {
          type: "string",
          description: "Intenção curta da mensagem. Ex: 'primeira_abordagem', 'follow_up_dieta', 'agendar_consulta', 'reativar_lead'.",
        },
      },
      required: ["patient_id", "intent"],
    },
  },
  async execute(input, user, supabase) {
    const typed = input as { patient_id: string; intent: string };

    const { data: patient } = await supabase.from("patients")
      .select(`id, goal, assigned_doctor_id, profiles!patients_profile_id_fkey (name, phone)`)
      .eq("id", typed.patient_id).single();

    if (!patient) return { result: "Erro: lead não encontrado." };
    if (user.role === "doctor" && user.doctorId && patient.assigned_doctor_id !== user.doctorId) {
      return { result: "Erro: lead não pertence ao doctor atual." };
    }

    const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
    const leadName = (prof as { name?: string } | null)?.name ?? "Lead";
    const leadPhone = (prof as { phone?: string } | null)?.phone ?? null;
    const leadGoal = patient.goal ?? "(sem objetivo registrado)";

    const { data: doctorRow } = user.doctorId
      ? await supabase.from("doctors")
          .select("profiles!doctors_profile_id_fkey (name)")
          .eq("id", user.doctorId).single()
      : { data: null };
    const docProf = doctorRow?.profiles
      ? (Array.isArray(doctorRow.profiles) ? doctorRow.profiles[0] : doctorRow.profiles)
      : null;
    const doctorName = (docProf as { name?: string } | null)?.name ?? "Especialista";

    const { data: notes } = await supabase.from("lead_notes")
      .select("note, created_at")
      .eq("patient_id", typed.patient_id)
      .order("created_at", { ascending: false }).limit(3);
    const notesFormatted = (notes ?? []).length > 0
      ? (notes ?? []).map((n) => `- ${n.note.slice(0, 200)}`).join("\n")
      : "(sem notas anteriores)";

    const prompt = `Gere uma mensagem WhatsApp curta (máximo 200 caracteres) pra: ${typed.intent}
Lead: ${leadName}
Objetivo do lead: ${leadGoal}
Notas recentes:
${notesFormatted}

Tom: profissional, acolhedor, sem pressionar. PT-BR.
Inclua sua identificação como "${doctorName}" no fim.
NÃO inclua emojis em excesso (máximo 1).
NÃO inclua aspas externas. Retorne APENAS o texto da mensagem.`;

    let draft = "";
    try {
      const response = await anthropicForDraft.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 300,
        temperature: 0.5,
        messages: [{ role: "user", content: prompt }],
      });
      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      draft = textBlock?.text?.trim() ?? "";
    } catch (err) {
      return { result: `Erro ao gerar draft: ${String(err)}` };
    }

    if (!draft) return { result: "Erro: LLM retornou texto vazio. Tente outra intent." };

    return {
      result: JSON.stringify({
        draft,
        phone: leadPhone,
        lead_name: leadName,
      }),
    };
  },
};

const enviarOutreachWhatsapp: ApexTool = {
  meta: {
    scope: "crm",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Enviar WhatsApp",
  },
  definition: {
    name: "enviar_outreach_whatsapp",
    description: "Envia mensagem WhatsApp pro lead via Evolution API. HIGH-STAKES: requer aprovação explícita do especialista. Use após draft_outreach_whatsapp pra ter o texto pronto.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string", description: "ID do lead." },
        message: { type: "string", description: "Texto da mensagem (1 a 1000 caracteres)." },
      },
      required: ["patient_id", "message"],
    },
  },
  summarize(input) {
    const msg = (input as { message?: string }).message ?? "";
    return `Enviar WhatsApp: '${msg.slice(0, 80)}${msg.length > 80 ? "..." : ""}'`;
  },
  async execute(input, user, supabase) {
    const typed = input as { patient_id: string; message: string };

    if (!typed.message || typed.message.trim().length < 1) {
      return { result: "Erro: mensagem vazia." };
    }
    if (typed.message.length > 1000) {
      return { result: "Erro: mensagem muito longa (máximo 1000 caracteres)." };
    }
    if (!user.doctorId && user.role === "doctor") {
      return { result: "Erro: doctor_id não disponível pro usuário atual" };
    }

    const { data: patient } = await supabase.from("patients")
      .select(`id, assigned_doctor_id, profiles!patients_profile_id_fkey (name, phone)`)
      .eq("id", typed.patient_id).single();

    if (!patient) return { result: "Erro: lead não encontrado." };
    if (user.role === "doctor" && user.doctorId && patient.assigned_doctor_id !== user.doctorId) {
      return { result: "Erro: lead não pertence ao doctor atual." };
    }

    const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
    const rawPhone = (prof as { phone?: string } | null)?.phone;
    const leadName = (prof as { name?: string } | null)?.name ?? "Lead";

    if (!rawPhone) {
      return { result: `Erro: telefone do lead "${leadName}" está vazio. Atualize o cadastro antes de enviar.` };
    }
    const normalizedPhone = normalizePhoneBR(rawPhone);
    if (!normalizedPhone) {
      return { result: `Erro: telefone "${rawPhone}" do lead "${leadName}" não tem formato BR válido.` };
    }

    try {
      await sendText({ phone: normalizedPhone, message: typed.message });
    } catch (err) {
      return { result: `Erro ao enviar via Evolution: ${String(err)}` };
    }

    const { error: noteErr } = await supabase.from("lead_notes").insert({
      patient_id: typed.patient_id,
      doctor_id: user.doctorId,
      note: `[WhatsApp enviado] ${typed.message.slice(0, 1500)}`,
      source: "apex",
    });
    if (noteErr) {
      return {
        result: `Mensagem enviada para ${leadName} (${normalizedPhone}), mas registro em lead_notes falhou: ${noteErr.message}`,
        action: "WhatsApp enviado",
      };
    }

    return {
      result: `Mensagem enviada para ${leadName} (${normalizedPhone}). Registro salvo em lead_notes.`,
      action: "WhatsApp enviado",
    };
  },
};

export const CRM_TOOLS: ApexTool[] = [
  listarLeads,
  qualificarLead,
  agendarFollowup,
  draftOutreachWhatsapp,
  enviarOutreachWhatsapp,
];
