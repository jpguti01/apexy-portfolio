import { isValidCpf, unmaskCpf } from "@/lib/cpf";
import { checkCpfConflict } from "@/lib/patient-drafts/conflict";
import { checkDraftQuota } from "@/lib/patient-drafts/quota";
import { generateInviteToken } from "@/lib/invitations/token";
import { computeInvitationExpiry } from "@/lib/invitations/lifecycle";
import { bookAppointmentForDoctor } from "@/lib/appointments/book";
import { createAdminClient } from "@/lib/supabase/server";
import type { ApexTool } from "./types";

const criarPacienteViaIntake: ApexTool = {
  meta: {
    scope: "autofill",
    allowedRoles: ["doctor"],
    ownership: "own",
    gate: "approval",
    label: "Criar paciente via intake",
  },
  definition: {
    name: "criar_paciente_via_intake",
    description: "Cria paciente novo (shadow) extraindo dados de texto bruto. CPF é OBRIGATÓRIO. Pelo menos um canal de convite (phone OR email). Retorna invite_link pra doctor enviar.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient: {
          type: "object",
          properties: {
            name: { type: "string", description: "Nome completo (mín 2 chars)." },
            cpf: { type: "string", description: "CPF (com ou sem máscara)." },
            phone: { type: "string", description: "Telefone BR. Pelo menos um de phone OU email." },
            email: { type: "string", description: "Email. Pelo menos um de phone OU email." },
            birth_date: { type: "string", description: "Data nascimento YYYY-MM-DD." },
            sex: { type: "string", enum: ["M", "F", "other"] },
            goal: { type: "string", description: "Objetivo (máx 200 chars)." },
            height_cm: { type: "number" },
            current_weight_kg: { type: "number" },
            activity_level: { type: "string", enum: ["sedentary", "light", "moderate", "intense", "athlete"] },
            observations: { type: "string", description: "Observações livres (máx 2000 chars)." },
          },
          required: ["name", "cpf"],
        },
        initial_anamnese: {
          type: "object",
          properties: {
            chief_complaint: { type: "string" },
            medications: { type: "string" },
            allergies: { type: "string" },
            food_aversions: { type: "string" },
            habits_sleep: { type: "string" },
          },
        },
      },
      required: ["patient"],
    },
  },
  summarize(input) {
    const i = input as { patient?: { name?: string; cpf?: string; goal?: string; phone?: string }; initial_anamnese?: Record<string, unknown> };
    const p = i.patient ?? {};
    const cpfMask = p.cpf ? `CPF *${p.cpf.replace(/\D/g, "").slice(-3)}` : "(sem CPF)";
    const goal = p.goal ?? "não informado";
    const phone = p.phone ?? "(sem)";
    const anamneseFields = i.initial_anamnese
      ? Object.values(i.initial_anamnese).filter(Boolean).length
      : 0;
    const anamnesePart = anamneseFields > 0 ? ` + anamnese inicial (${anamneseFields} campos)` : "";
    return `Criar paciente: ${p.name ?? "(sem nome)"} (${cpfMask}) · objetivo "${goal}" · phone ${phone}${anamnesePart}`;
  },
  async execute(input, user, supabase) {
    type PatientInput = {
      name: string;
      cpf: string;
      phone?: string;
      email?: string;
      birth_date?: string;
      sex?: 'M' | 'F' | 'other';
      goal?: string;
      height_cm?: number;
      current_weight_kg?: number;
      activity_level?: 'sedentary' | 'light' | 'moderate' | 'intense' | 'athlete';
      observations?: string;
    };
    type AnamneseInput = {
      chief_complaint?: string;
      medications?: string;
      allergies?: string;
      food_aversions?: string;
      habits_sleep?: string;
    };
    const typed = input as { patient: PatientInput; initial_anamnese?: AnamneseInput };
    const p = typed.patient;
    const a = typed.initial_anamnese;

    // 1. Validar CPF
    const cpfDigits = unmaskCpf(p.cpf ?? "");
    if (!isValidCpf(cpfDigits)) {
      return { result: "Erro: CPF inválido. Verifique o número e me passe novamente." };
    }

    // 2. Pelo menos phone OU email
    if (!p.phone && !p.email) {
      return { result: "Erro: precisa de phone OU email pra gerar convite." };
    }

    // 3. Resolver doctor.id
    if (!user.doctorId) {
      return { result: "Erro: doctor não encontrado pro usuário atual." };
    }
    const doctorId = user.doctorId;

    // 4. Quota check
    const quota = await checkDraftQuota(supabase, doctorId);
    if (!quota.allowed) {
      return { result: `Erro: cota diária excedida (${quota.used}/${quota.limit} pacientes criados hoje).` };
    }

    // 5. Conflict CPF
    const conflict = await checkCpfConflict(supabase, cpfDigits, doctorId);
    if (conflict.kind === "already_active") {
      return { result: "Erro: CPF já tem paciente ativo no sistema. Não pode criar duplicata." };
    }
    if (conflict.kind === "drafted_by_other") {
      return { result: "Erro: CPF já está em rascunho de outro doctor. Pode reutilizar via fluxo separado." };
    }
    if (conflict.kind === "already_yours") {
      const { data: existing } = await supabase.from("patients").select("id").eq("profile_id", conflict.profileId).single();
      return {
        result: JSON.stringify({
          status: "already_yours",
          patient_id: existing?.id ?? null,
          message: "Esse CPF já é seu paciente. Reutilize a ficha existente.",
        }),
        action: "Paciente já existente reutilizado",
      };
    }

    // 6. INSERT profiles
    const { data: profile, error: profileErr } = await supabase.from("profiles").insert({
      role: "patient",
      name: p.name,
      phone: p.phone ?? null,
      cpf: cpfDigits,
      claim_status: "unclaimed",
      user_id: null,
      created_by_doctor_id: doctorId,
    }).select("id").single();
    if (profileErr || !profile) {
      return { result: `Erro ao criar profile: ${profileErr?.message ?? "desconhecido"}` };
    }

    // 7. INSERT patients
    const { data: patient, error: patientErr } = await supabase.from("patients").insert({
      profile_id: profile.id,
      birth_date: p.birth_date ?? null,
      sex: p.sex ?? null,
      goal: p.goal ?? null,
      height_cm: p.height_cm ?? null,
      current_weight_kg: p.current_weight_kg ?? null,
      activity_level: p.activity_level ?? null,
      observations: p.observations ?? null,
      assigned_doctor_id: doctorId,
    }).select("id").single();
    if (patientErr || !patient) {
      // Rollback profile
      await supabase.from("profiles").delete().eq("id", profile.id);
      return { result: `Erro ao criar patient: ${patientErr?.message ?? "desconhecido"}` };
    }

    // 8. INSERT anamneses (se houver dados)
    if (a && (a.chief_complaint || a.medications || a.allergies || a.food_aversions || a.habits_sleep)) {
      const { error: anaErr } = await supabase.from("anamneses").insert({
        patient_id: patient.id,
        chief_complaint: a.chief_complaint ?? null,
        medications: a.medications ?? null,
        allergies: a.allergies ?? null,
        food_aversions: a.food_aversions ?? null,
        habits_sleep: a.habits_sleep ?? null,
      });
      if (anaErr) {
        // Anamnese é opcional — log warning mas não rollback patient
        console.warn("[criar_paciente_via_intake] anamnese insert failed:", anaErr.message);
      }
    }

    // 9. Gerar convite
    const { raw, hash } = generateInviteToken();
    const expiresAt = computeInvitationExpiry();

    const { error: invErr } = await supabase.from("patient_invitations").insert({
      patient_id: patient.id,
      doctor_id: doctorId,
      token_hash: hash,
      expires_at: expiresAt.toISOString(),
    });
    if (invErr) {
      // Rollback patient + profile (cascade)
      await supabase.from("profiles").delete().eq("id", profile.id);
      return { result: `Erro ao criar convite: ${invErr.message}` };
    }

    // 10. Format resposta
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
    const inviteLink = `${appUrl}/i/${raw}`;

    return {
      result: JSON.stringify({
        status: "ok",
        patient_id: patient.id,
        profile_id: profile.id,
        invite_link: inviteLink,
        expires_at: expiresAt.toISOString(),
        phone: p.phone ?? null,
        message: `Paciente "${p.name}" criado. Convite expira em ${expiresAt.toISOString()}.`,
      }),
      action: "Paciente criado via intake",
    };
  },
};

const criarAppointmentViaIntake: ApexTool = {
  meta: {
    scope: "autofill",
    allowedRoles: ["doctor"],
    ownership: "own",
    gate: "approval",
    label: "Criar appointment via intake",
  },
  definition: {
    name: "criar_appointment_intake",
    description: "Cria appointment novo + cobrança PIX + envio WhatsApp do link. Doctor precisa ter price_<type> em doctor_settings ou passar amount explícito. Paciente precisa ter CPF e email cadastrados. Slot precisa existir e estar disponível.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: {
          type: "string",
          description: "UUID do paciente. Resolva via listar_pacientes ANTES se o doctor não selecionou paciente no menu.",
        },
        date: {
          type: "string",
          description: "Data no formato YYYY-MM-DD. Normalize datas relativas usando data atual como referência.",
        },
        time: {
          type: "string",
          description: "Hora no formato HH:MM (24h).",
        },
        type: {
          type: "string",
          enum: ["primeira_consulta", "retorno", "reagendamento"],
          description: "Tipo. OPCIONAL — se omitido, tool detecta (paciente com confirmed prévio = retorno; senão primeira_consulta).",
        },
        amount: {
          type: "number",
          description: "Valor em reais. OPCIONAL — default vem de doctor_settings.price_<type>.",
        },
        notes: {
          type: "string",
          description: "Observações livres (máx 500 chars). Útil pra registrar contexto da consulta.",
        },
        patient_name_hint: {
          type: "string",
          description: "Nome do paciente APENAS pra exibir no card de aprovação. Tool ignora no execute (resolve nome real via patient_id). Sempre passe quando souber.",
        },
      },
      required: ["patient_id", "date", "time"],
    },
  },
  summarize(input) {
    const i = input as {
      patient_id: string;
      date: string;
      time: string;
      type?: string;
      amount?: number;
      notes?: string;
      patient_name_hint?: string;
    };
    const who = i.patient_name_hint ?? `paciente ${i.patient_id.slice(-5)}`;
    const tipo = i.type ?? "auto";
    const valor = typeof i.amount === "number" ? `R$${i.amount.toFixed(2)}` : "auto";
    const notesPart = i.notes ? ` · "${i.notes.slice(0, 40)}${i.notes.length > 40 ? "…" : ""}"` : "";
    return `Criar appointment: ${who} em ${i.date} às ${i.time} · ${tipo} · ${valor}${notesPart}`;
  },
  async execute(input, user, supabase) {
    type Input = {
      patient_id: string;
      date: string;
      time: string;
      type?: 'primeira_consulta' | 'retorno' | 'reagendamento';
      amount?: number;
      notes?: string;
    };
    const i = input as Input;

    // 1. Validar doctor
    if (!user.doctorId) {
      return { result: "Erro: doctor não encontrado pro usuário atual." };
    }
    const doctorId = user.doctorId;

    // 2. Validar paciente + ownership
    const { data: patient } = await supabase
      .from("patients")
      .select("id, assigned_doctor_id")
      .eq("id", i.patient_id)
      .maybeSingle();
    if (!patient) {
      return { result: "Erro: paciente não encontrado." };
    }
    if (patient.assigned_doctor_id !== doctorId) {
      return { result: "Erro: paciente não está atribuído a você." };
    }

    // 3. Validar formatos
    if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) {
      return { result: "Erro: formato de data inválido. Use YYYY-MM-DD." };
    }
    if (!/^\d{2}:\d{2}$/.test(i.time)) {
      return { result: "Erro: formato de hora inválido. Use HH:MM." };
    }
    const timeForSql = `${i.time}:00`;

    // 4. Resolver type
    let type: 'primeira_consulta' | 'retorno' | 'reagendamento';
    if (i.type) {
      type = i.type;
    } else {
      const { data: prevConfirmed } = await supabase
        .from("appointments")
        .select("id")
        .eq("patient_id", i.patient_id)
        .eq("doctor_id", doctorId)
        .eq("status", "confirmed")
        .limit(1);
      type = (prevConfirmed && prevConfirmed.length > 0) ? "retorno" : "primeira_consulta";
    }

    // 5. Resolver amount
    let amount: number;
    if (typeof i.amount === "number") {
      amount = i.amount;
    } else {
      const { data: settings } = await supabase
        .from("doctor_settings")
        .select("price_primeira_consulta, price_retorno, price_reagendamento")
        .eq("doctor_id", doctorId)
        .maybeSingle();
      const priceField =
        type === "primeira_consulta" ? settings?.price_primeira_consulta :
        type === "retorno" ? settings?.price_retorno :
        settings?.price_reagendamento;
      if (priceField == null) {
        return { result: `Erro: cadastre o preço de ${type.replace("_", " ")} em /preferencias antes de agendar.` };
      }
      amount = priceField;
    }

    // 6. Resolver slot_id
    const { data: slot } = await supabase
      .from("available_slots")
      .select("id")
      .eq("doctor_id", doctorId)
      .eq("date", i.date)
      .eq("time", timeForSql)
      .eq("is_available", true)
      .limit(1)
      .maybeSingle();
    if (!slot) {
      return { result: `Erro: não tenho horário disponível em ${i.date} às ${i.time}. Confira a /agenda.` };
    }

    // 7. Chamar helper
    const admin = createAdminClient();
    const result = await bookAppointmentForDoctor(
      {
        patient_id: i.patient_id,
        doctor_id: doctorId,
        slot_id: slot.id,
        type,
        amount,
        notes: i.notes,
      },
      supabase,
      admin,
    );

    if (!result.ok) {
      return { result: `Erro: ${result.error}` };
    }

    // 8. Buscar nome real pro reply
    const { data: profile } = await supabase
      .from("patients")
      .select("profiles!patients_profile_id_fkey (name)")
      .eq("id", i.patient_id)
      .single();
    const profRow = profile?.profiles ? (Array.isArray(profile.profiles) ? profile.profiles[0] : profile.profiles) : null;
    const realName = (profRow as { name?: string } | null)?.name ?? "Paciente";

    const linkPart = result.whatsapp_sent
      ? "Link PIX enviado por WhatsApp."
      : `Link PIX em ${result.payment_link} (WhatsApp não enviado).`;

    return {
      result: JSON.stringify({
        status: "ok",
        appointment_id: result.appointment_id,
        payment_link: result.payment_link,
        whatsapp_sent: result.whatsapp_sent,
        message: `Consulta de ${realName} agendada pra ${i.date} às ${i.time}. ${linkPart}`,
      }),
      action: "Appointment criado via intake",
    };
  },
};

const listarSlotsDisponiveis: ApexTool = {
  meta: {
    scope: "autofill",
    allowedRoles: ["doctor"],
    ownership: "own",
    gate: "auto",
    label: "Listar slots disponíveis",
  },
  definition: {
    name: "listar_slots_disponiveis",
    description: "Lista slots livres na agenda do doctor. Útil quando doctor pergunta 'qual horário tenho aberto?' ou quer marcar appointment mas não sabe a data exata. Retorna agrupado por dia.",
    input_schema: {
      type: "object" as const,
      properties: {
        from_date: {
          type: "string",
          description: "Data inicial YYYY-MM-DD. OPCIONAL — default = hoje.",
        },
        to_date: {
          type: "string",
          description: "Data final YYYY-MM-DD. OPCIONAL — default = from_date + 14 dias.",
        },
        limit: {
          type: "number",
          description: "Máximo de slots retornados. OPCIONAL — default 30, máx 100.",
        },
      },
      required: [],
    },
  },
  summarize(input) {
    const i = input as { from_date?: string; to_date?: string; limit?: number };
    const range = i.from_date && i.to_date ? `${i.from_date} a ${i.to_date}` : i.from_date ? `a partir de ${i.from_date}` : "próximos 14 dias";
    const lim = typeof i.limit === "number" ? ` (máx ${i.limit})` : "";
    return `Listar slots disponíveis · ${range}${lim}`;
  },
  async execute(input, user, supabase) {
    type Input = { from_date?: string; to_date?: string; limit?: number };
    const i = input as Input;

    if (!user.doctorId) {
      return { result: "Erro: doctor não encontrado pro usuário atual." };
    }
    const doctorId = user.doctorId;

    const today = new Date().toISOString().slice(0, 10);
    const fromDate = i.from_date && /^\d{4}-\d{2}-\d{2}$/.test(i.from_date) ? i.from_date : today;
    const fromDateObj = new Date(`${fromDate}T00:00:00`);
    const defaultTo = new Date(fromDateObj.getTime() + 14 * 86_400_000).toISOString().slice(0, 10);
    const toDate = i.to_date && /^\d{4}-\d{2}-\d{2}$/.test(i.to_date) ? i.to_date : defaultTo;

    const limit = Math.min(Math.max(i.limit ?? 30, 1), 100);

    const { data: slots, error } = await supabase
      .from("available_slots")
      .select("id, date, time, duration_min")
      .eq("doctor_id", doctorId)
      .eq("is_available", true)
      .gte("date", fromDate)
      .lte("date", toDate)
      .order("date", { ascending: true })
      .order("time", { ascending: true })
      .limit(limit);

    if (error) {
      console.error("[listar_slots_disponiveis] query error", error);
      return { result: "Erro ao consultar slots." };
    }

    if (!slots || slots.length === 0) {
      return {
        result: JSON.stringify({
          status: "empty",
          from: fromDate,
          to: toDate,
          message: `Nenhum slot disponível entre ${fromDate} e ${toDate}. Crie horários em /agenda primeiro.`,
        }),
      };
    }

    const grouped = new Map<string, { time: string; duration_min: number }[]>();
    for (const s of slots) {
      const arr = grouped.get(s.date) ?? [];
      arr.push({ time: s.time.slice(0, 5), duration_min: s.duration_min });
      grouped.set(s.date, arr);
    }

    const dayLabels: Record<number, string> = {
      0: "Domingo", 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado",
    };

    const days = Array.from(grouped.entries()).map(([date, items]) => {
      const dt = new Date(`${date}T12:00:00`);
      const dayLabel = dayLabels[dt.getDay()] ?? "";
      const ddmm = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const slotsTxt = items.map((it) => `${it.time} (${it.duration_min}min)`).join(", ");
      return `${dayLabel} ${ddmm}: ${slotsTxt}`;
    });

    return {
      result: JSON.stringify({
        status: "ok",
        from: fromDate,
        to: toDate,
        total: slots.length,
        days,
        message: `${slots.length} slot${slots.length > 1 ? "s" : ""} disponível${slots.length > 1 ? "is" : ""} entre ${fromDate} e ${toDate}.`,
      }),
    };
  },
};

export const AUTOFILL_TOOLS: ApexTool[] = [criarPacienteViaIntake, criarAppointmentViaIntake, listarSlotsDisponiveis];
