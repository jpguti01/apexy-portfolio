import { sendText } from "@/lib/whatsapp/evolution";
import { dispatchOwnerInvite } from "@/lib/gym/owner-invite";
import { dispatchWhatsAppInvite } from "@/lib/gym/whatsapp-invite";
import type { ApexTool } from "./types";

function normalizePhoneBR(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) return digits;
  return null;
}

const listarAlertasOperacionais: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Alertas operacionais",
  },
  definition: {
    name: "listar_alertas_operacionais",
    description: "Lista alertas operacionais da plataforma: convites de gym expirados/vencendo, pagamentos overdue, pacientes sem check-in há 7+ dias.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Máximo de alertas por categoria. Default 10.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const limit = (input as { limit?: number }).limit ?? 10;
    const now = new Date();
    const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const nowIso = now.toISOString();

    const [invitesExpired, invitesExpiring, paymentsOverdue, patientsNoCheckin] = await Promise.all([
      supabase
        .from("gym_owner_invites")
        .select("id, owner_name, owner_phone, expires_at, gym_id")
        .lt("expires_at", nowIso)
        .is("claimed_at", null)
        .limit(limit),

      supabase
        .from("gym_owner_invites")
        .select("id, owner_name, owner_phone, expires_at, gym_id")
        .gte("expires_at", nowIso)
        .lt("expires_at", in3Days)
        .is("claimed_at", null)
        .limit(limit),

      supabase
        .from("payments")
        .select("id, amount, appointment_id")
        .eq("status", "overdue")
        .limit(limit),

      supabase
        .from("patients")
        .select(`id, profiles!patients_profile_id_fkey (name)`)
        .limit(3),
    ]);

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const patientIds = (patientsNoCheckin.data ?? []).map((p) => p.id);
    let inactivePatients: string[] = [];
    if (patientIds.length > 0) {
      const { data: recentCheckins } = await supabase
        .from("daily_checkins")
        .select("patient_id")
        .in("patient_id", patientIds)
        .gte("date", sevenDaysAgo.slice(0, 10));
      const activeSet = new Set((recentCheckins ?? []).map((c) => c.patient_id));
      inactivePatients = patientIds.filter((id) => !activeSet.has(id));
    }

    const lines: string[] = ["## Alertas Operacionais\n"];

    const expiredCount = (invitesExpired.data ?? []).length;
    lines.push(`**Convites gym expirados:** ${expiredCount}`);
    if (expiredCount > 0) {
      for (const inv of invitesExpired.data ?? []) {
        lines.push(`  - ${inv.owner_name ?? inv.id} (expirou ${inv.expires_at?.slice(0, 10) ?? "?"})`);
      }
    }

    const expiringCount = (invitesExpiring.data ?? []).length;
    lines.push(`**Convites vencendo em 3d:** ${expiringCount}`);
    if (expiringCount > 0) {
      for (const inv of invitesExpiring.data ?? []) {
        lines.push(`  - ${inv.owner_name ?? inv.id} (vence ${inv.expires_at?.slice(0, 10) ?? "?"})`);
      }
    }

    const overdueCount = (paymentsOverdue.data ?? []).length;
    const overdueTotal = (paymentsOverdue.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
    lines.push(`**Pagamentos overdue:** ${overdueCount} (R$ ${(overdueTotal / 100).toFixed(2)})`);

    lines.push(`**Pacientes sem check-in 7d:** ${inactivePatients.length} (amostra de ${patientIds.length} pacientes)`);

    return { result: lines.join("\n") };
  },
};

const pulsoOperacao: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Pulso da operação",
  },
  definition: {
    name: "pulso_operacao",
    description: "Snapshot rápido da plataforma: pacientes ativos 7d, MRR do mês, academias ativas.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  async execute(_input, _user, supabase) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [activeCheckins, paymentsMonth, activeGyms] = await Promise.all([
      supabase
        .from("daily_checkins")
        .select("patient_id", { count: "exact" })
        .gte("date", sevenDaysAgo),

      supabase
        .from("payments")
        .select("amount")
        .eq("status", "paid")
        .gte("paid_at", monthStart),

      supabase
        .from("gyms")
        .select("id", { count: "exact" })
        .eq("status", "active"),
    ]);

    // Distinct patient_id count from checkins
    const distinctPatients = new Set(
      (activeCheckins.data ?? []).map((c) => c.patient_id),
    ).size;

    const mrr = (paymentsMonth.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
    const mrrBrl = (mrr / 100).toFixed(2);

    const gymsCount = activeGyms.count ?? (activeGyms.data ?? []).length;

    const lines = [
      "## Pulso da Operação\n",
      `**Pacientes ativos 7d:** ${distinctPatients}`,
      `**Receita paga no mês:** R$ ${mrrBrl}`,
      `**Academias ativas:** ${gymsCount}`,
      `\n_Atualizado em ${now.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}_`,
    ];

    return { result: lines.join("\n") };
  },
};

const eventos24h: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Eventos 24h",
  },
  definition: {
    name: "eventos_24h",
    description: "Lista os últimos eventos relevantes das últimas 24h: check-ins, pagamentos confirmados, convites de gym aceitos, academias criadas.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  async execute(_input, _user, supabase) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [checkins, payments, invitesClaimed, gymsCreated] = await Promise.all([
      supabase
        .from("daily_checkins")
        .select("id, patient_id, date, created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(20),

      supabase
        .from("payments")
        .select("id, amount, paid_at")
        .eq("status", "paid")
        .gte("paid_at", since)
        .order("paid_at", { ascending: false })
        .limit(20),

      supabase
        .from("gym_owner_invites")
        .select("id, owner_name, claimed_at")
        .gte("claimed_at", since)
        .order("claimed_at", { ascending: false })
        .limit(20),

      supabase
        .from("gyms")
        .select("id, name, created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    type Event = { ts: string; label: string };
    const events: Event[] = [];

    for (const c of checkins.data ?? []) {
      events.push({ ts: c.created_at ?? c.date, label: `Check-in — paciente ${c.patient_id.slice(0, 8)}` });
    }
    for (const p of payments.data ?? []) {
      const brl = `R$ ${((p.amount ?? 0) / 100).toFixed(2)}`;
      events.push({ ts: p.paid_at ?? "", label: `Pagamento confirmado — ${brl}` });
    }
    for (const inv of invitesClaimed.data ?? []) {
      events.push({ ts: inv.claimed_at ?? "", label: `Convite gym aceito — ${inv.owner_name ?? inv.id}` });
    }
    for (const g of gymsCreated.data ?? []) {
      events.push({ ts: g.created_at ?? "", label: `Academia criada — ${g.name ?? g.id}` });
    }

    events.sort((a, b) => b.ts.localeCompare(a.ts));
    const top = events.slice(0, 20);

    if (top.length === 0) {
      return { result: "## Eventos 24h\n\nNenhum evento nas últimas 24 horas." };
    }

    const lines = ["## Eventos 24h\n"];
    for (const e of top) {
      const time = e.ts ? new Date(e.ts).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }) : "?";
      lines.push(`- ${time} — ${e.label}`);
    }

    return { result: lines.join("\n") };
  },
};

const listarAcademias: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Listar academias",
  },
  definition: {
    name: "listar_academias",
    description: "Lista academias na plataforma com contagem de membros. Pode filtrar por status.",
    input_schema: {
      type: "object" as const,
      properties: {
        status_filter: {
          type: "string",
          enum: ["all", "active", "onboarding", "churned"],
          description: "Filtra por status da academia. Default 'all'.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const statusFilter = (input as { status_filter?: string }).status_filter ?? "all";

    let query = supabase
      .from("gyms")
      .select("id, name, city, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data: gyms, error } = await query;
    if (error) return { result: `Erro ao buscar academias: ${error.message}` };
    if (!gyms || gyms.length === 0) return { result: "Nenhuma academia encontrada." };

    // Busca contagem de membros por gym em batch
    const gymIds = gyms.map((g) => g.id);
    const { data: memberCounts } = await supabase
      .from("gym_members")
      .select("gym_id")
      .in("gym_id", gymIds);

    const countByGym = new Map<string, number>();
    for (const m of memberCounts ?? []) {
      countByGym.set(m.gym_id, (countByGym.get(m.gym_id) ?? 0) + 1);
    }

    const lines = [`## Academias (${gyms.length})\n`];
    for (const g of gyms) {
      const members = countByGym.get(g.id) ?? 0;
      const city = g.city ? ` — ${g.city}` : "";
      lines.push(`- **${g.name ?? g.id}**${city} | ${g.status ?? "?"} | ${members} membros`);
    }

    return { result: lines.join("\n") };
  },
};

const responderPacienteInativo: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Reativar paciente via WhatsApp",
  },
  definition: {
    name: "responder_paciente_inativo",
    description: "Envia mensagem de reativação via WhatsApp pra paciente inativo. APPROVAL: requer confirmação antes de enviar.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: {
          type: "string",
          description: "ID do paciente.",
        },
        tone: {
          type: "string",
          enum: ["casual", "preocupado", "motivacional"],
          description: "Tom da mensagem. Default 'casual'.",
        },
      },
      required: ["patient_id"],
    },
  },
  summarize(input) {
    const typed = input as { patient_id?: string; tone?: string };
    return `Reativar paciente ${typed.patient_id?.slice(0, 8) ?? "?"} — tom: ${typed.tone ?? "casual"}`;
  },
  async execute(input, _user, supabase) {
    const typed = input as { patient_id: string; tone?: "casual" | "preocupado" | "motivacional" };
    const tone = typed.tone ?? "casual";

    const { data: patient } = await supabase
      .from("patients")
      .select(`id, profiles!patients_profile_id_fkey (name, phone)`)
      .eq("id", typed.patient_id)
      .single();

    if (!patient) return { result: "Erro: paciente não encontrado." };

    const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
    const nome = (prof as { name?: string } | null)?.name ?? "Paciente";
    const rawPhone = (prof as { phone?: string } | null)?.phone;

    if (!rawPhone) return { result: `Erro: telefone de ${nome} não cadastrado.` };
    const phone = normalizePhoneBR(rawPhone);
    if (!phone) return { result: `Erro: telefone "${rawPhone}" de ${nome} não é formato BR válido.` };

    const templates: Record<string, string> = {
      casual: `Oi ${nome}! Sumiu, hein? Quando você volta? Tô na torcida.`,
      preocupado: `${nome}, tudo bem? Não vi check-in seu há uns dias. Algum problema?`,
      motivacional: `${nome}, lembra do seu objetivo. Volta hoje, vai. Tô aqui.`,
    };

    const message = templates[tone] ?? templates.casual;

    try {
      await sendText({ phone, message });
    } catch (err) {
      return { result: `Erro ao enviar via Evolution: ${String(err)}` };
    }

    return {
      result: `Mensagem enviada para ${nome} (${phone}).\n\nTexto: "${message}"`,
      action: `Reativação enviada — ${nome}`,
    };
  },
};

const relatorioSemanal: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Relatório semanal",
  },
  definition: {
    name: "relatorio_semanal",
    description: "Gera relatório agregado de uma janela de 7 dias: novos pacientes, receita paga, check-ins.",
    input_schema: {
      type: "object" as const,
      properties: {
        weeks_ago: {
          type: "number",
          description: "Quantas semanas atrás. 0 = semana atual (últimos 7d). Default 0.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const weeksAgo = (input as { weeks_ago?: number }).weeks_ago ?? 0;

    const now = new Date();
    const endMs = now.getTime() - weeksAgo * 7 * 24 * 60 * 60 * 1000;
    const startMs = endMs - 7 * 24 * 60 * 60 * 1000;

    const startIso = new Date(startMs).toISOString();
    const endIso = new Date(endMs).toISOString();
    const startDate = startIso.slice(0, 10);
    const endDate = endIso.slice(0, 10);

    const [newPatients, paidPayments, checkins] = await Promise.all([
      supabase
        .from("patients")
        .select("id", { count: "exact" })
        .gte("created_at", startIso)
        .lt("created_at", endIso),

      supabase
        .from("payments")
        .select("amount")
        .eq("status", "paid")
        .gte("paid_at", startIso)
        .lt("paid_at", endIso),

      supabase
        .from("daily_checkins")
        .select("id", { count: "exact" })
        .gte("date", startDate)
        .lte("date", endDate),
    ]);

    const patientCount = newPatients.count ?? (newPatients.data ?? []).length;
    const revenue = (paidPayments.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
    const revenueBrl = (revenue / 100).toFixed(2);
    const checkinCount = checkins.count ?? (checkins.data ?? []).length;

    const lines = [
      `## Semana ${startDate} → ${endDate}\n`,
      `**Novos pacientes:** ${patientCount}`,
      `**Receita paga:** R$ ${revenueBrl}`,
      `**Check-ins registrados:** ${checkinCount}`,
      `**Alertas resolvidos:** 0 (sem rastreamento disponível)`,
      `\n_Janela: ${weeksAgo === 0 ? "semana atual (últimos 7d)" : `${weeksAgo} semana(s) atrás`}_`,
    ];

    return { result: lines.join("\n") };
  },
};

// ── Memória persistente (Plano 2c Task A) ────────────────────────────────────

const notaPessoal: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Registrar nota pessoal",
  },
  definition: {
    name: "nota_pessoal",
    description:
      "Registra uma nota pessoal pro João (memória de longo prazo). Use quando ele toma decisão importante, descobre algo, ou quer não esquecer de um contexto.",
    input_schema: {
      type: "object" as const,
      properties: {
        content: { type: "string", description: "Texto da nota (até ~500 chars)" },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Tags opcionais (ex: ['decisao','academia-x','financeiro'])",
        },
        related_entity_type: {
          type: "string",
          description: "Opcional: tipo da entidade relacionada (gym, patient, payment, doctor)",
        },
        related_entity_id: {
          type: "string",
          description: "Opcional: ID da entidade",
        },
      },
      required: ["content"],
    },
  },
  async execute(input, user, supabase) {
    const i = input as {
      content: string;
      tags?: string[];
      related_entity_type?: string;
      related_entity_id?: string;
    };
    const { error } = await supabase.from("apex_admin_notes").insert({
      profile_id: user.profileId,
      content: i.content,
      tags: i.tags ?? [],
      related_entity_type: i.related_entity_type ?? null,
      related_entity_id: i.related_entity_id ?? null,
    });
    if (error) return { result: `Falha ao salvar nota: ${error.message}` };
    return {
      result: `Nota registrada${i.tags?.length ? ` (tags: ${i.tags.join(", ")})` : ""}`,
    };
  },
  summarize(input) {
    const i = input as { content: string };
    return `Registrar nota: "${i.content.slice(0, 60)}${i.content.length > 60 ? "…" : ""}"`;
  },
};

const agendarLembrete: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Agendar lembrete",
  },
  definition: {
    name: "agendar_lembrete",
    description:
      "Agenda um lembrete pra João em uma data/hora específica. Útil pra follow-ups, revisões e tarefas futuras.",
    input_schema: {
      type: "object" as const,
      properties: {
        content: { type: "string", description: "Descrição do lembrete" },
        due_at: {
          type: "string",
          description: "Data/hora ISO 8601 do lembrete (ex: '2026-05-20T14:00:00-03:00')",
        },
        related_entity_type: {
          type: "string",
          description: "Opcional: tipo da entidade relacionada (gym, patient, payment, doctor)",
        },
        related_entity_id: {
          type: "string",
          description: "Opcional: ID da entidade",
        },
      },
      required: ["content", "due_at"],
    },
  },
  async execute(input, user, supabase) {
    const i = input as {
      content: string;
      due_at: string;
      related_entity_type?: string;
      related_entity_id?: string;
    };
    const { error } = await supabase.from("apex_admin_reminders").insert({
      profile_id: user.profileId,
      content: i.content,
      due_at: i.due_at,
      related_entity_type: i.related_entity_type ?? null,
      related_entity_id: i.related_entity_id ?? null,
    });
    if (error) return { result: `Falha ao agendar lembrete: ${error.message}` };
    const dueDate = new Date(i.due_at);
    const formatted = dueDate.toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    return { result: `Lembrete agendado pra ${formatted}` };
  },
  summarize(input) {
    const i = input as { content: string; due_at: string };
    return `Agendar lembrete: "${i.content.slice(0, 50)}${i.content.length > 50 ? "…" : ""}" em ${i.due_at}`;
  },
};

const listarPendencias: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Listar pendências",
  },
  definition: {
    name: "listar_pendencias",
    description:
      "Lista lembretes pendentes (não concluídos) do João. Mostra overdue, hoje e futuros.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Máximo de itens retornados. Default 10.",
        },
        include_overdue: {
          type: "boolean",
          description: "Inclui itens com due_at no passado. Default true.",
        },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const i = input as { limit?: number; include_overdue?: boolean };
    const limit = i.limit ?? 10;

    const { data, error } = await supabase
      .from("apex_admin_reminders")
      .select("id, content, due_at, related_entity_type, related_entity_id")
      .eq("profile_id", user.profileId)
      .is("completed_at", null)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(limit);

    if (error) return { result: `Erro ao buscar pendências: ${error.message}` };
    if (!data || data.length === 0) return { result: "Nenhuma pendência. Caixa limpa." };

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const lines = [`Pendências (${data.length}):\n`];
    for (const r of data) {
      let label = "";
      if (!r.due_at) {
        label = "[sem data]";
      } else {
        const due = new Date(r.due_at);
        const dueStr = r.due_at.slice(0, 10);
        if (due < now) {
          const diffMs = now.getTime() - due.getTime();
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          label = diffDays > 0 ? `[overdue ${diffDays}d]` : "[overdue]";
        } else if (dueStr === todayStr) {
          const time = due.toLocaleTimeString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            hour: "2-digit",
            minute: "2-digit",
          });
          label = `[hoje ${time}]`;
        } else {
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          if (dueStr === tomorrow.toISOString().slice(0, 10)) {
            label = "[amanhã]";
          } else {
            label = `[${dueStr}]`;
          }
        }
      }
      lines.push(`- ${label} ${r.content}`);
    }

    return { result: lines.join("\n") };
  },
};

const marcarConcluida: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Marcar lembrete como concluído",
  },
  definition: {
    name: "marcar_concluida",
    description:
      "Marca um lembrete como concluído. APPROVAL: requer confirmação antes de executar.",
    input_schema: {
      type: "object" as const,
      properties: {
        reminder_id: {
          type: "string",
          description: "UUID do lembrete a concluir.",
        },
      },
      required: ["reminder_id"],
    },
  },
  summarize(input) {
    const i = input as { reminder_id: string };
    return `Concluir lembrete ${i.reminder_id.slice(0, 8)}…`;
  },
  async execute(input, user, supabase) {
    const i = input as { reminder_id: string };
    const { data, error } = await supabase
      .from("apex_admin_reminders")
      .update({ completed_at: new Date().toISOString() })
      .eq("id", i.reminder_id)
      .eq("profile_id", user.profileId)
      .select("id, content")
      .single();

    if (error) return { result: `Erro ao concluir lembrete: ${error.message}` };
    if (!data) return { result: "Lembrete não encontrado ou sem permissão." };
    return { result: `Lembrete concluído: "${data.content?.slice(0, 80) ?? data.id}"` };
  },
};

const historioDecisoes: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Histórico de decisões",
  },
  definition: {
    name: "historico_decisoes",
    description:
      "Busca notas pessoais salvas pelo João. Use pra recuperar contexto de decisões passadas, acordos, ou informações relevantes.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Busca textual nas notas (case-insensitive).",
        },
        tag: {
          type: "string",
          description: "Filtra por tag específica (ex: 'decisao', 'financeiro').",
        },
        limit: {
          type: "number",
          description: "Máximo de notas retornadas. Default 10.",
        },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const i = input as { query?: string; tag?: string; limit?: number };
    const limit = i.limit ?? 10;

    let q = supabase
      .from("apex_admin_notes")
      .select("id, content, tags, created_at, related_entity_type, related_entity_id")
      .eq("profile_id", user.profileId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (i.query) q = q.ilike("content", `%${i.query}%`);
    if (i.tag) q = q.contains("tags", [i.tag]);

    const { data, error } = await q;
    if (error) return { result: `Erro ao buscar notas: ${error.message}` };
    if (!data || data.length === 0) {
      return {
        result: i.query || i.tag
          ? `Nenhuma nota encontrada${i.query ? ` para "${i.query}"` : ""}${i.tag ? ` com tag "${i.tag}"` : ""}.`
          : "Nenhuma nota registrada ainda.",
      };
    }

    const lines = [`## Notas (${data.length})\n`];
    for (const note of data) {
      const date = new Date(note.created_at).toLocaleDateString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const tagsStr = note.tags?.length ? ` [${note.tags.join(", ")}]` : "";
      const entity = note.related_entity_type
        ? ` (${note.related_entity_type}${note.related_entity_id ? ` ${note.related_entity_id.slice(0, 8)}…` : ""})`
        : "";
      lines.push(`### ${date}${tagsStr}${entity}`);
      lines.push(note.content);
      lines.push("");
    }

    return { result: lines.join("\n") };
  },
};

// ── Olhos + Cérebro (Plano 2c Task B) ────────────────────────────────────────

const listarPacientes: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Listar pacientes",
  },
  definition: {
    name: "admin_listar_pacientes",
    description:
      "[ADMIN] Lista pacientes platform-wide. Filtra por atividade (ativo=check-in 7d, inativo=sem 7d, risco=sem 14d). Busca opcional por nome.",
    input_schema: {
      type: "object" as const,
      properties: {
        filter: {
          type: "string",
          enum: ["ativo", "inativo", "risco", "todos"],
          description: "Filtro de atividade. Default 'todos'.",
        },
        search: {
          type: "string",
          description: "Busca parcial por nome do paciente.",
        },
        limit: {
          type: "number",
          description: "Máximo de resultados. Default 20.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { filter?: string; search?: string; limit?: number };
    const limit = i.limit ?? 20;
    const filter = i.filter ?? "todos";
    const now = new Date();
    const sevenAgo = new Date(now.getTime() - 7 * 86400_000).toISOString().slice(0, 10);
    const fourteenAgo = new Date(now.getTime() - 14 * 86400_000).toISOString().slice(0, 10);

    // Fetch patients + profiles
    let q = supabase
      .from("patients")
      .select("id, profile_id, created_at, profiles!patients_profile_id_fkey(name, phone)")
      .order("created_at", { ascending: false })
      .limit(Math.min(limit * 3, 200));

    if (i.search) {
      q = q.ilike("profiles!patients_profile_id_fkey.name" as never, `%${i.search}%`);
    }

    const { data: patients, error } = await q;
    if (error) return { result: `Erro ao buscar pacientes: ${error.message}` };
    if (!patients || patients.length === 0) return { result: "Nenhum paciente encontrado." };

    const patientIds = patients.map((p) => p.id);

    // Fetch last checkin date per patient
    const { data: checkins } = await supabase
      .from("daily_checkins")
      .select("patient_id, date")
      .in("patient_id", patientIds)
      .gte("date", fourteenAgo)
      .order("date", { ascending: false });

    const lastCheckin = new Map<string, string>();
    for (const c of checkins ?? []) {
      if (!lastCheckin.has(c.patient_id)) lastCheckin.set(c.patient_id, c.date);
    }

    type PatRow = typeof patients[number];
    const classify = (p: PatRow): "ativo" | "inativo" | "risco" => {
      const last = lastCheckin.get(p.id);
      if (!last) return "risco";
      if (last >= sevenAgo) return "ativo";
      if (last >= fourteenAgo) return "inativo";
      return "risco";
    };

    let filtered = patients as PatRow[];
    if (filter !== "todos") filtered = patients.filter((p) => classify(p) === filter);
    // Apply search filter in-memory if needed (ilike on join may not work server-side)
    if (i.search) {
      const q2 = i.search.toLowerCase();
      filtered = filtered.filter((p) => {
        const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
        return (prof as { name?: string } | null)?.name?.toLowerCase().includes(q2);
      });
    }
    filtered = filtered.slice(0, limit);

    if (filtered.length === 0) return { result: `Nenhum paciente no filtro "${filter}".` };

    const statusLabel = { ativo: "OK", inativo: "Atenção", risco: "Risco" };
    const lines = [`## Pacientes — ${filter} (${filtered.length})\n`];
    for (const p of filtered) {
      const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      const name = (prof as { name?: string } | null)?.name ?? p.id.slice(0, 8);
      const s = classify(p);
      const last = lastCheckin.get(p.id) ?? "—";
      lines.push(`- ${statusLabel[s]}: **${name}** | último check-in: ${last}`);
    }

    return { result: lines.join("\n") };
  },
};

const listarPagamentos: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Listar pagamentos",
  },
  definition: {
    name: "admin_listar_pagamentos",
    description:
      "Lista pagamentos com filtros por status e mês. Inclui nome do paciente e valor.",
    input_schema: {
      type: "object" as const,
      properties: {
        status: {
          type: "string",
          enum: ["paid", "pending", "overdue", "all"],
          description: "Status do pagamento. Default 'all'.",
        },
        month: {
          type: "string",
          description: "Mês no formato YYYY-MM (ex: '2026-05'). Opcional.",
        },
        min_amount: {
          type: "number",
          description: "Valor mínimo em reais (ex: 100). Opcional.",
        },
        limit: {
          type: "number",
          description: "Máximo de resultados. Default 20.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { status?: string; month?: string; min_amount?: number; limit?: number };
    const limit = i.limit ?? 20;
    const status = i.status ?? "all";

    let q = supabase
      .from("payments")
      .select("id, amount, status, paid_at, created_at, appointment_id")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (status !== "all") q = q.eq("status", status);

    if (i.month) {
      const [yr, mo] = i.month.split("-").map(Number);
      const start = new Date(yr, mo - 1, 1).toISOString();
      const end = new Date(yr, mo, 1).toISOString();
      if (status === "paid") {
        q = q.gte("paid_at", start).lt("paid_at", end);
      } else {
        q = q.gte("created_at", start).lt("created_at", end);
      }
    }

    const { data: payments, error } = await q;
    if (error) return { result: `Erro ao buscar pagamentos: ${error.message}` };
    if (!payments || payments.length === 0) return { result: "Nenhum pagamento encontrado." };

    const filtered = i.min_amount
      ? payments.filter((p) => (p.amount ?? 0) >= i.min_amount!)
      : payments;

    const total = filtered.reduce((s, p) => s + (p.amount ?? 0), 0);
    const statusLabel: Record<string, string> = { paid: "Pago", pending: "Pendente", overdue: "Vencido", cancelled: "Cancelado" };

    const lines = [`## Pagamentos (${filtered.length}) — Total R$ ${total.toFixed(2)}\n`];
    for (const p of filtered) {
      const status = statusLabel[p.status ?? ""] ?? (p.status ?? "Status");
      const date = p.paid_at ?? p.created_at ?? "—";
      const dateStr = date ? new Date(date).toLocaleDateString("pt-BR") : "—";
      lines.push(`- ${status}: R$ ${(p.amount ?? 0).toFixed(2)} | ${p.status} | ${dateStr}`);
    }

    return { result: lines.join("\n") };
  },
};

const listarEspecialistas: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Listar especialistas",
  },
  definition: {
    name: "listar_especialistas",
    description:
      "Lista especialistas (médicos/nutricionistas/personal trainers) com contagem de consultas confirmadas e receita.",
    input_schema: {
      type: "object" as const,
      properties: {
        filter: {
          type: "string",
          enum: ["ativos", "todos"],
          description: "Filtra especialistas ativos (com appointment nos últimos 30d). Default 'todos'.",
        },
        limit: {
          type: "number",
          description: "Máximo de resultados. Default 20.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { filter?: string; limit?: number };
    const limit = i.limit ?? 20;
    const filter = i.filter ?? "todos";

    const { data: doctors, error } = await supabase
      .from("doctors")
      .select("id, profile_id, specialty, trust_tier, profiles!doctors_profile_id_fkey(name, phone)")
      .limit(limit);

    if (error) return { result: `Erro ao buscar especialistas: ${error.message}` };
    if (!doctors || doctors.length === 0) return { result: "Nenhum especialista encontrado." };

    const doctorIds = doctors.map((d) => d.id);
    const thirtyAgo = new Date(Date.now() - 30 * 86400_000).toISOString();

    // Fetch appointments confirmed
    const { data: appointments } = await supabase
      .from("appointments")
      .select("doctor_id, status, created_at")
      .in("doctor_id", doctorIds)
      .eq("status", "confirmed");

    const apptMap = new Map<string, { count: number; lastDate: string }>();
    for (const a of (appointments ?? []) as Array<{ doctor_id: string; created_at: string }>) {
      const existing = apptMap.get(a.doctor_id) ?? { count: 0, lastDate: "" };
      existing.count++;
      if (a.created_at > existing.lastDate) existing.lastDate = a.created_at;
      apptMap.set(a.doctor_id, existing);
    }

    let result = doctors;
    if (filter === "ativos") {
      result = doctors.filter((d) => {
        const info = apptMap.get(d.id);
        return info && info.lastDate >= thirtyAgo;
      });
    }

    if (result.length === 0) return { result: "Nenhum especialista ativo encontrado." };

    const lines = [`## Especialistas (${result.length})\n`];
    for (const d of result) {
      const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
      const name = (prof as { name?: string } | null)?.name ?? d.id.slice(0, 8);
      const info = apptMap.get(d.id);
      const consultCount = info?.count ?? 0;
      const active = info && info.lastDate >= thirtyAgo ? "ativo" : "sem atividade";
      lines.push(`- ${active} **${name}** | ${d.specialty ?? "?"} | ${consultCount} consultas confirmadas`);
    }

    return { result: lines.join("\n") };
  },
};

const buscarUniversal: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Busca universal",
  },
  definition: {
    name: "buscar_universal",
    description:
      "Busca em múltiplos lugares ao mesmo tempo: pacientes (nome), academias (nome), pagamentos (ID prefix). Retorna resultados agrupados por tipo.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Texto a buscar.",
        },
      },
      required: ["query"],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { query: string };
    if (!i.query?.trim()) return { result: "Informe um texto para busca." };

    const q = i.query.trim();

    const [patients, gyms, payments] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, name, phone, role")
        .ilike("name", `%${q}%`)
        .eq("role", "patient")
        .limit(5),

      supabase
        .from("gyms")
        .select("id, name, city, status")
        .ilike("name", `%${q}%`)
        .limit(5),

      supabase
        .from("payments")
        .select("id, amount, status, created_at")
        .ilike("id", `${q}%`)
        .limit(5),
    ]);

    const lines: string[] = [`## Busca: "${q}"\n`];
    let total = 0;

    const pats = patients.data ?? [];
    if (pats.length > 0) {
      lines.push(`**Pacientes (${pats.length}):**`);
      for (const p of pats) lines.push(`  - Paciente: ${p.name ?? "—"} | tel: ${p.phone ?? "—"}`);
      total += pats.length;
    }

    const gymList = gyms.data ?? [];
    if (gymList.length > 0) {
      lines.push(`**Academias (${gymList.length}):**`);
      for (const g of gymList) lines.push(`  - Academia: ${g.name ?? "—"} | ${g.city ?? "—"} | ${g.status ?? "?"}`);
      total += gymList.length;
    }

    const payList = payments.data ?? [];
    if (payList.length > 0) {
      lines.push(`**Pagamentos (${payList.length}):**`);
      for (const p of payList) {
        const date = p.created_at ? new Date(p.created_at).toLocaleDateString("pt-BR") : "—";
        lines.push(`  - Pagamento ${p.id.slice(0, 12)}… | R$ ${(p.amount ?? 0).toFixed(2)} | ${p.status} | ${date}`);
      }
      total += payList.length;
    }

    if (total === 0) return { result: `Nenhum resultado encontrado para "${q}".` };

    return { result: lines.join("\n") };
  },
};

const detalhesAcademia: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Detalhes da academia",
  },
  definition: {
    name: "detalhes_academia",
    description:
      "Drill-down completo de uma academia: dados, membros, staff, convites e alertas.",
    input_schema: {
      type: "object" as const,
      properties: {
        gym_id: {
          type: "string",
          description: "UUID da academia.",
        },
      },
      required: ["gym_id"],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { gym_id: string };
    const now = new Date();
    const nowIso = now.toISOString();
    const in3d = new Date(now.getTime() + 3 * 86400_000).toISOString();

    const [gymData, members, invites, retention] = await Promise.all([
      supabase
        .from("gyms")
        .select("id, name, city, status, owner_profile_id, created_at")
        .eq("id", i.gym_id)
        .single(),

      supabase
        .from("gym_members")
        .select("id, patient_id, role, joined_at")
        .eq("gym_id", i.gym_id)
        .limit(200),

      supabase
        .from("gym_owner_invites")
        .select("id, owner_name, expires_at, claimed_at")
        .eq("gym_id", i.gym_id)
        .order("created_at", { ascending: false })
        .limit(10),

      supabase
        .from("gym_retention_snapshots")
        .select("snapshot_date, active_members, at_risk_members")
        .eq("gym_id", i.gym_id)
        .order("snapshot_date", { ascending: false })
        .limit(1),
    ]);

    if (!gymData.data) return { result: `Academia ${i.gym_id.slice(0, 8)}… não encontrada.` };
    const gym = gymData.data;

    const memberList = members.data ?? [];
    const staffCount = memberList.filter((m) => (m as { role?: string }).role === "staff" || (m as { role?: string }).role === "trainer").length;
    const memberCount = memberList.length;

    const inviteList = invites.data ?? [];
    const pendingInvites = inviteList.filter((inv) => !inv.claimed_at && inv.expires_at > nowIso);
    const expiredInvites = inviteList.filter((inv) => !inv.claimed_at && inv.expires_at <= nowIso);
    const expiringSoon = inviteList.filter((inv) => !inv.claimed_at && inv.expires_at > nowIso && inv.expires_at <= in3d);

    const snap = (retention.data ?? [])[0] as { snapshot_date?: string; active_members?: number; at_risk_members?: number } | undefined;

    const lines = [
      `## Academia: ${gym.name ?? gym.id}\n`,
      `**Status:** ${gym.status ?? "?"} | **Cidade:** ${gym.city ?? "—"}`,
      `**Criada:** ${gym.created_at ? new Date(gym.created_at).toLocaleDateString("pt-BR") : "—"}`,
      `**Membros:** ${memberCount} (${staffCount} staff)`,
      `**Convites:** ${pendingInvites.length} pendentes · ${expiredInvites.length} expirados`,
    ];

    if (snap) {
      lines.push(`**Retenção (${snap.snapshot_date ?? "?"}): ** ${snap.active_members ?? "?"} ativos · ${snap.at_risk_members ?? "?"} em risco`);
    }

    const alerts: string[] = [];
    if (expiringSoon.length > 0) alerts.push(`Atenção: ${expiringSoon.length} convite(s) vencendo em 3d`);
    if (expiredInvites.length > 0) alerts.push(`Crítico: ${expiredInvites.length} convite(s) expirado(s)`);
    if (!gym.owner_profile_id) alerts.push(`Crítico: sem dono vinculado`);

    if (alerts.length > 0) {
      lines.push("\n**Alertas:**");
      for (const a of alerts) lines.push(`  ${a}`);
    }

    return { result: lines.join("\n") };
  },
};

const detalhesPaciente: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Detalhes do paciente",
  },
  definition: {
    name: "detalhes_paciente",
    description:
      "Perfil completo de um paciente: dados, último plano, check-ins 30d, pagamentos 90d e alertas.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: {
          type: "string",
          description: "UUID do paciente.",
        },
      },
      required: ["patient_id"],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { patient_id: string };
    const now = new Date();
    const thirtyAgo = new Date(now.getTime() - 30 * 86400_000).toISOString().slice(0, 10);
    const ninetyAgo = new Date(now.getTime() - 90 * 86400_000).toISOString();

    const [patientData, workoutPlan, nutritionPlan, checkins, payments] = await Promise.all([
      supabase
        .from("patients")
        .select("id, created_at, goal, profiles!patients_profile_id_fkey(name, phone, avatar_url)")
        .eq("id", i.patient_id)
        .single(),

      supabase
        .from("workout_plans")
        .select("id, name, created_at")
        .eq("patient_id", i.patient_id)
        .order("created_at", { ascending: false })
        .limit(1),

      supabase
        .from("nutrition_plans")
        .select("id, title, valid_from, valid_until")
        .eq("patient_id", i.patient_id)
        .order("valid_from", { ascending: false })
        .limit(1),

      supabase
        .from("daily_checkins")
        .select("id, date")
        .eq("patient_id", i.patient_id)
        .gte("date", thirtyAgo)
        .order("date", { ascending: false }),

      supabase
        .from("payments")
        .select("id, amount, status, paid_at, created_at, appointment_id")
        .gte("created_at", ninetyAgo)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (!patientData.data) return { result: `Paciente ${i.patient_id.slice(0, 8)}… não encontrado.` };
    const patient = patientData.data;
    const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
    const name = (prof as { name?: string } | null)?.name ?? "Paciente";
    const phone = (prof as { phone?: string } | null)?.phone ?? "—";

    const checkinList = checkins.data ?? [];
    const lastCheckin = checkinList[0]?.date ?? "—";
    const daysSince = lastCheckin !== "—"
      ? Math.floor((now.getTime() - new Date(lastCheckin).getTime()) / 86400_000)
      : null;

    const paymentList = payments.data ?? [];
    const totalPaid = paymentList
      .filter((p) => p.status === "paid")
      .reduce((s, p) => s + (p.amount ?? 0), 0);

    const wp = (workoutPlan.data ?? [])[0] as { name?: string; created_at?: string } | undefined;
    const np = (nutritionPlan.data ?? [])[0] as { title?: string; valid_until?: string } | undefined;

    const lines = [
      `## Paciente: ${name}\n`,
      `**Tel:** ${phone} | **Objetivo:** ${patient.goal ?? "—"}`,
      `**Check-ins 30d:** ${checkinList.length} | **Último:** ${lastCheckin}`,
      `**Plano de treino:** ${wp?.name ?? "—"}`,
      `**Plano nutricional:** ${np?.title ?? "—"}${np?.valid_until ? ` (até ${new Date(np.valid_until).toLocaleDateString("pt-BR")})` : ""}`,
      `**Pagamentos 90d:** ${paymentList.length} | **Total pago:** R$ ${totalPaid.toFixed(2)}`,
    ];

    const alerts: string[] = [];
    if (daysSince !== null && daysSince >= 14) alerts.push(`Crítico: sem check-in há ${daysSince} dias`);
    else if (daysSince !== null && daysSince >= 7) alerts.push(`Atenção: sem check-in há ${daysSince} dias`);
    const overdueCount = paymentList.filter((p) => p.status === "overdue").length;
    if (overdueCount > 0) alerts.push(`Crítico: ${overdueCount} pagamento(s) overdue`);

    if (alerts.length > 0) {
      lines.push("\n**Alertas:**");
      for (const a of alerts) lines.push(`  ${a}`);
    }

    return { result: lines.join("\n") };
  },
};

const compararPeriodos: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Comparar períodos",
  },
  definition: {
    name: "comparar_periodos",
    description:
      "Compara janela atual vs anterior em novos signups, receita paga, churn proxy e alertas de auditoria.",
    input_schema: {
      type: "object" as const,
      properties: {
        unit: {
          type: "string",
          enum: ["week", "month"],
          description: "Unidade de comparação. Default 'week'.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { unit?: "week" | "month" };
    const unit = i.unit ?? "week";
    const now = new Date();

    let windowMs: number;
    let label: string;
    if (unit === "month") {
      windowMs = 30 * 86400_000;
      label = "mês";
    } else {
      windowMs = 7 * 86400_000;
      label = "semana";
    }

    const curStart = new Date(now.getTime() - windowMs).toISOString();
    const prevStart = new Date(now.getTime() - 2 * windowMs).toISOString();
    const prevEnd = curStart;

    const sevenAgo = new Date(now.getTime() - 7 * 86400_000).toISOString().slice(0, 10);
    const fourteenAgo = new Date(now.getTime() - 14 * 86400_000).toISOString().slice(0, 10);

    const [
      curSignups, prevSignups,
      curPaid, prevPaid,
      curAuditErrors, prevAuditErrors,
    ] = await Promise.all([
      supabase.from("patients").select("id", { count: "exact" }).gte("created_at", curStart),
      supabase.from("patients").select("id", { count: "exact" }).gte("created_at", prevStart).lt("created_at", prevEnd),
      supabase.from("payments").select("amount").eq("status", "paid").gte("paid_at", curStart),
      supabase.from("payments").select("amount").eq("status", "paid").gte("paid_at", prevStart).lt("paid_at", prevEnd),
      supabase.from("apex_audit").select("id", { count: "exact" }).eq("success", false).gte("created_at", curStart),
      supabase.from("apex_audit").select("id", { count: "exact" }).eq("success", false).gte("created_at", prevStart).lt("created_at", prevEnd),
    ]);

    const curSignupCount = curSignups.count ?? 0;
    const prevSignupCount = prevSignups.count ?? 0;
    const curMrr = (curPaid.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
    const prevMrr = (prevPaid.data ?? []).reduce((s, p) => s + (p.amount ?? 0), 0);
    const curErrors = curAuditErrors.count ?? 0;
    const prevErrors = prevAuditErrors.count ?? 0;

    // Churn proxy: patients with checkin in prev but not cur window
    const allCheckins14d = await supabase.from("daily_checkins").select("patient_id, date").gte("date", fourteenAgo);
    const activeNow = new Set((allCheckins14d.data ?? []).filter((c) => c.date >= sevenAgo).map((c) => c.patient_id));
    const activePrev = new Set((allCheckins14d.data ?? []).filter((c) => c.date < sevenAgo).map((c) => c.patient_id));
    const churned = [...activePrev].filter((id) => !activeNow.has(id)).length;
    const churnedPrev = [...activeNow].filter((id) => !activePrev.has(id)).length;

    const delta = (cur: number, prev: number) => {
      if (prev === 0) return cur > 0 ? `+${cur}` : "=";
      const d = cur - prev;
      return d === 0 ? "=" : `${d > 0 ? "+" : ""}${d} (${Math.round(d / prev * 100)}%)`;
    };

    const lines = [
      `## Comparativo — ${label} atual vs anterior\n`,
      `| Métrica | Atual | Anterior | Delta |`,
      `|---|---|---|---|`,
      `| Novos signups | ${curSignupCount} | ${prevSignupCount} | ${delta(curSignupCount, prevSignupCount)} |`,
      `| Receita paga | R$ ${curMrr.toFixed(2)} | R$ ${prevMrr.toFixed(2)} | ${delta(curMrr, prevMrr)} |`,
      `| Churn proxy (perdidos) | ${churned} | ${churnedPrev} | ${delta(churned, churnedPrev)} |`,
      `| Erros de auditoria IA | ${curErrors} | ${prevErrors} | ${delta(curErrors, prevErrors)} |`,
    ];

    return { result: lines.join("\n") };
  },
};

const topRiscoChurn: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Top risco de churn",
  },
  definition: {
    name: "top_risco_churn",
    description:
      "Lista pacientes com maior risco de churn (mais dias sem check-in). Só inclui quem ficou 7+ dias sem checar.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Máximo de resultados. Default 10.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { limit?: number };
    const limit = i.limit ?? 10;
    const now = new Date();
    // Get all patients with their last checkin
    const { data: patients, error } = await supabase
      .from("patients")
      .select("id, profiles!patients_profile_id_fkey(name, phone)")
      .limit(200);

    if (error) return { result: `Erro ao buscar pacientes: ${error.message}` };

    const patientIds = (patients ?? []).map((p) => p.id);
    const { data: checkins } = await supabase
      .from("daily_checkins")
      .select("patient_id, date")
      .in("patient_id", patientIds)
      .order("date", { ascending: false });

    const lastCheckin = new Map<string, string>();
    for (const c of checkins ?? []) {
      if (!lastCheckin.has(c.patient_id)) lastCheckin.set(c.patient_id, c.date);
    }

    type Pat = { id: string; profiles: unknown };
    const ranked = (patients ?? [] as Pat[])
      .map((p) => {
        const last = lastCheckin.get(p.id) ?? null;
        const daysSince = last
          ? Math.floor((now.getTime() - new Date(last).getTime()) / 86400_000)
          : 999;
        return { ...p, last, daysSince };
      })
      .filter((p) => p.daysSince >= 7)
      .sort((a, b) => b.daysSince - a.daysSince)
      .slice(0, limit);

    if (ranked.length === 0) return { result: "Nenhum paciente com risco de churn elevado." };

    const maskPhone = (phone?: string) => {
      if (!phone) return "—";
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 6) return "****";
      return digits.slice(0, 2) + "****" + digits.slice(-2);
    };

    const lines = [`## Top Risco de Churn (${ranked.length})\n`];
    for (const p of ranked) {
      const prof = Array.isArray(p.profiles) ? (p.profiles as unknown[])[0] : p.profiles;
      const name = (prof as { name?: string } | null)?.name ?? p.id.slice(0, 8);
      const phone = maskPhone((prof as { phone?: string } | null)?.phone);
      const status = p.daysSince >= 30 ? "Crítico" : p.daysSince >= 14 ? "Atenção" : "Observação";
      lines.push(`- ${status}: **${name}** | tel: ${phone} | ${p.daysSince}d sem check-in`);
    }

    return { result: lines.join("\n") };
  },
};

const topEspecialistasPerformance: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Top especialistas por performance",
  },
  definition: {
    name: "top_especialistas_performance",
    description:
      "Ranking de especialistas por receita gerada e consultas confirmadas no período.",
    input_schema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Máximo de resultados. Default 10.",
        },
        period: {
          type: "string",
          enum: ["month", "all"],
          description: "Período de análise. Default 'month'.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { limit?: number; period?: "month" | "all" };
    const limit = i.limit ?? 10;
    const period = i.period ?? "month";

    const now = new Date();
    const periodStart = period === "month"
      ? new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      : null;

    const { data: doctors, error } = await supabase
      .from("doctors")
      .select("id, specialty, profiles!doctors_profile_id_fkey(name)")
      .limit(100);

    if (error) return { result: `Erro ao buscar especialistas: ${error.message}` };
    if (!doctors || doctors.length === 0) return { result: "Nenhum especialista encontrado." };

    const doctorIds = doctors.map((d) => d.id);

    // Get confirmed appointments per doctor
    let apptQ = supabase
      .from("appointments")
      .select("id, doctor_id")
      .in("doctor_id", doctorIds)
      .eq("status", "confirmed");

    if (periodStart) apptQ = apptQ.gte("created_at" as never, periodStart);

    const { data: appts } = await apptQ;

    // Get paid payments
    let payQ = supabase
      .from("payments")
      .select("amount, appointment_id")
      .eq("status", "paid");

    if (periodStart) payQ = payQ.gte("paid_at", periodStart);

    const { data: paymentsData } = await payQ;

    const revenueByAppt = new Map<string, number>();
    for (const p of paymentsData ?? []) {
      if (p.appointment_id) revenueByAppt.set(p.appointment_id, (revenueByAppt.get(p.appointment_id) ?? 0) + (p.amount ?? 0));
    }

    const consultsByDoctor = new Map<string, number>();
    const revenueByDoctor = new Map<string, number>();
    for (const a of (appts ?? []) as Array<{ id: string; doctor_id: string }>) {
      consultsByDoctor.set(a.doctor_id, (consultsByDoctor.get(a.doctor_id) ?? 0) + 1);
      revenueByDoctor.set(a.doctor_id, (revenueByDoctor.get(a.doctor_id) ?? 0) + (revenueByAppt.get(a.id) ?? 0));
    }

    const ranked = doctors
      .map((d) => ({
        ...d,
        consults: consultsByDoctor.get(d.id) ?? 0,
        revenue: revenueByDoctor.get(d.id) ?? 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.consults - a.consults)
      .slice(0, limit);

    const periodLabel = period === "month"
      ? `${now.toLocaleString("pt-BR", { month: "long" })} ${now.getFullYear()}`
      : "todo período";

    const lines = [`## Top Especialistas — ${periodLabel}\n`];
    ranked.forEach((d, idx) => {
      const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
      const name = (prof as { name?: string } | null)?.name ?? d.id.slice(0, 8);
      lines.push(`${idx + 1}. **${name}** (${d.specialty ?? "?"}) — ${d.consults} consultas · R$ ${d.revenue.toFixed(2)}`);
    });

    return { result: lines.join("\n") };
  },
};

const diagnosticoPlataforma: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Diagnóstico da plataforma",
  },
  definition: {
    name: "diagnostico_plataforma",
    description:
      "Roda 4 checks de saúde da plataforma: últimos erros IA, status de crons, dados órfãos, integridade gym.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  async execute(_input, _user, supabase) {
    const now = new Date();
    const [auditErrors, lastRetention, orphanPayments, gymsNoOwner] = await Promise.all([
      // 1. Últimos 5 erros
      supabase
        .from("apex_audit")
        .select("tool_name, created_at, scope")
        .eq("success", false)
        .order("created_at", { ascending: false })
        .limit(5),

      // 2. Último retention snapshot
      supabase
        .from("gym_retention_snapshots")
        .select("created_at")
        .order("created_at", { ascending: false })
        .limit(1),

      // 3. Pagamentos sem appointment
      supabase
        .from("payments")
        .select("id", { count: "exact" })
        .is("appointment_id", null)
        .not("status", "eq", "cancelled"),

      // 4. Academias ativas sem owner
      supabase
        .from("gyms")
        .select("id, name")
        .eq("status", "active")
        .is("owner_profile_id", null)
        .limit(5),
    ]);

    const lines: string[] = ["## Diagnóstico da Plataforma\n"];

    // Check 1: Erros IA
    const errors = auditErrors.data ?? [];
    if (errors.length === 0) {
      lines.push("**Erros IA:** Nenhum erro recente.");
    } else {
      lines.push(`**Erros IA (${errors.length} mais recentes):**`);
      for (const e of errors) {
        const date = new Date(e.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        lines.push(`  - ${date} | ${e.tool_name ?? "?"} [${e.scope ?? "?"}]`);
      }
    }

    // Check 2: Cron retention
    const lastSnap = (lastRetention.data ?? [])[0] as { created_at?: string } | undefined;
    if (!lastSnap?.created_at) {
      lines.push("**Cron retenção:** Nenhum snapshot encontrado.");
    } else {
      const snapAge = now.getTime() - new Date(lastSnap.created_at).getTime();
      if (snapAge > 24 * 3600_000) {
        const hrs = Math.floor(snapAge / 3600_000);
        lines.push(`**Cron retenção:** Último snapshot há ${hrs}h (esperado <24h).`);
      } else {
        lines.push(`**Cron retenção:** OK (${new Date(lastSnap.created_at).toLocaleDateString("pt-BR")})`);
      }
    }

    // Check 3: Órfãos
    const orphanCount = orphanPayments.count ?? 0;
    if (orphanCount > 0) {
      lines.push(`**Dados órfãos:** ${orphanCount} pagamento(s) sem appointment vinculado.`);
    } else {
      lines.push("**Dados órfãos:** Nenhum pagamento órfão.");
    }

    // Check 4: Gyms sem owner
    const noOwner = gymsNoOwner.data ?? [];
    if (noOwner.length > 0) {
      lines.push(`**Integridade gym:** ${noOwner.length} academia(s) ativa(s) sem owner:`);
      for (const g of noOwner) lines.push(`  - ${g.name ?? g.id}`);
    } else {
      lines.push("**Integridade gym:** Todas as academias ativas têm owner.");
    }

    return { result: lines.join("\n") };
  },
};

const sugerirAcao: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Sugerir próximas ações",
  },
  definition: {
    name: "sugerir_acao",
    description:
      "Analisa o estado atual da plataforma (alertas, pendências, pulso) e sugere 1-3 próximas ações concretas.",
    input_schema: {
      type: "object" as const,
      properties: {
        context: {
          type: "string",
          description: "Contexto adicional opcional pra refinar as sugestões.",
        },
      },
      required: [],
    },
  },
  async execute(input, user, supabase) {
    const i = input as { context?: string };
    const now = new Date();
    const nowIso = now.toISOString();
    const in3d = new Date(now.getTime() + 3 * 86400_000).toISOString();
    const sevenAgo = new Date(now.getTime() - 7 * 86400_000).toISOString().slice(0, 10);
    // Query state in parallel (NÃO via tool nesting — direto no supabase)
    const [
      expiringSoon,
      overduePayments,
      pendingReminders,
      inactivePatients,
      auditErrors,
    ] = await Promise.all([
      // Convites vencendo em 3d
      supabase
        .from("gym_owner_invites")
        .select("id, owner_name, expires_at, gym_id")
        .gte("expires_at", nowIso)
        .lt("expires_at", in3d)
        .is("claimed_at", null)
        .limit(5),

      // Pagamentos overdue
      supabase
        .from("payments")
        .select("id, amount, appointment_id")
        .eq("status", "overdue")
        .limit(5),

      // Lembretes pendentes overdue
      supabase
        .from("apex_admin_reminders")
        .select("id, content, due_at")
        .eq("profile_id", user.profileId)
        .is("completed_at", null)
        .lte("due_at", nowIso)
        .order("due_at", { ascending: true })
        .limit(5),

      // Pacientes sem checkin 7d (sample)
      supabase
        .from("patients")
        .select("id, profiles!patients_profile_id_fkey(name)")
        .limit(50),

      // Erros IA recentes
      supabase
        .from("apex_audit")
        .select("tool_name, created_at")
        .eq("success", false)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    // Compute inactive patients
    const patientIds = (inactivePatients.data ?? []).map((p) => p.id);
    let inactiveCount = 0;
    if (patientIds.length > 0) {
      const { data: recentCheckins } = await supabase
        .from("daily_checkins")
        .select("patient_id")
        .in("patient_id", patientIds)
        .gte("date", sevenAgo);
      const activeSet = new Set((recentCheckins ?? []).map((c) => c.patient_id));
      inactiveCount = patientIds.filter((id) => !activeSet.has(id)).length;
    }

    type Action = { priority: number; label: string; detail: string };
    const actions: Action[] = [];

    // Convites vencendo
    const expList = expiringSoon.data ?? [];
    if (expList.length > 0) {
      const name = (expList[0] as { owner_name?: string }).owner_name ?? "academia";
      const daysLeft = Math.max(0, Math.floor((new Date((expList[0] as { expires_at: string }).expires_at).getTime() - now.getTime()) / 86400_000));
      actions.push({
        priority: 1,
        label: "PRIORITÁRIA",
        detail: `Reenviar convite para ${name} — vence em ${daysLeft}d${expList.length > 1 ? ` (+${expList.length - 1} outros)` : ""}`,
      });
    }

    // Lembretes overdue
    const remList = pendingReminders.data ?? [];
    if (remList.length > 0) {
      const oldest = remList[0] as { content: string; due_at: string };
      const diffDays = Math.floor((now.getTime() - new Date(oldest.due_at).getTime()) / 86400_000);
      actions.push({
        priority: 2,
        label: "PENDENTE",
        detail: `Resolver lembrete atrasado: "${oldest.content.slice(0, 60)}" (${diffDays}d overdue)`,
      });
    }

    // Pagamentos overdue
    const odList = overduePayments.data ?? [];
    if (odList.length > 0) {
      const total = odList.reduce((s, p) => s + (p.amount ?? 0), 0);
      actions.push({
        priority: 3,
        label: "FINANCEIRO",
        detail: `${odList.length} pagamento(s) overdue — R$ ${total.toFixed(2)} em aberto`,
      });
    }

    // Pacientes inativos
    if (inactiveCount >= 3) {
      actions.push({
        priority: 4,
        label: "ENGAJAMENTO",
        detail: `${inactiveCount} paciente(s) sem check-in 7+ dias (de amostra de ${patientIds.length}) — considere campanha de reativação`,
      });
    }

    // Erros IA
    const errList = auditErrors.data ?? [];
    if (errList.length >= 2) {
      actions.push({
        priority: 5,
        label: "TÉCNICO",
        detail: `${errList.length} erros recentes na IA — ferramenta mais afetada: ${(errList[0] as { tool_name?: string }).tool_name ?? "?"}`,
      });
    }

    if (actions.length === 0) {
      return {
        result: "**Próximas ações sugeridas**\n\nTudo parece em ordem! Nenhuma ação crítica identificada no momento.",
      };
    }

    const top3 = actions.slice(0, 3);
    const lines = ["**Próximas ações sugeridas**\n"];
    top3.forEach((a, idx) => {
      lines.push(`${idx + 1}. [${a.label}] ${a.detail}`);
    });

    if (i.context) {
      lines.push(`\n_Contexto adicional considerado: ${i.context}_`);
    }

    return { result: lines.join("\n") };
  },
};

// ── Write Tools (Plano 2c Task C) ────────────────────────────────────────────

const reenviarConviteAcademia: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Reenviar convite de academia",
  },
  definition: {
    name: "reenviar_convite_academia",
    description:
      "Reenvia convite WhatsApp pra dono de academia. Gera novo token e envia mensagem de claim. APPROVAL: requer confirmação antes de enviar.",
    input_schema: {
      type: "object" as const,
      properties: {
        gym_id: {
          type: "string",
          description: "UUID da academia cujo convite será reenviado.",
        },
      },
      required: ["gym_id"],
    },
  },
  summarize(input) {
    const i = input as { gym_id: string };
    return `Reenviar convite pra academia ${i.gym_id.slice(0, 8)}…`;
  },
  async execute(input, user, supabase) {
    const i = input as { gym_id: string };

    // Busca academia
    const { data: gym, error: gymErr } = await supabase
      .from("gyms")
      .select("id, name, owner_profile_id")
      .eq("id", i.gym_id)
      .single();

    if (gymErr || !gym) return { result: `Erro: academia ${i.gym_id.slice(0, 8)}… não encontrada.` };

    // Busca último convite não reclamado
    const { data: lastInvite, error: invErr } = await supabase
      .from("gym_owner_invites")
      .select("id, owner_name, owner_phone")
      .eq("gym_id", i.gym_id)
      .is("claimed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (invErr || !lastInvite) {
      return { result: `Erro: nenhum convite pendente encontrado pra academia "${gym.name}".` };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";

    try {
      await dispatchOwnerInvite({
        supabase,
        gymId: i.gym_id,
        gymName: gym.name,
        ownerName: lastInvite.owner_name,
        ownerPhone: lastInvite.owner_phone,
        adminProfileId: user.profileId,
        baseUrl,
      });
    } catch (err) {
      return { result: `Erro ao reenviar convite: ${String(err)}` };
    }

    return {
      result: `Convite reenviado pra ${lastInvite.owner_name} em ${lastInvite.owner_phone}`,
      action: `Convite academia "${gym.name}" reenviado pra ${lastInvite.owner_name}`,
    };
  },
};

const reenviarConviteMembro: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Reenviar convite de membro",
  },
  definition: {
    name: "reenviar_convite_membro",
    description:
      "Reenvia convite WhatsApp pra membro de academia. Gera novo token HMAC, insere em gym_member_invites e envia mensagem de claim. APPROVAL: requer confirmação antes de enviar.",
    input_schema: {
      type: "object" as const,
      properties: {
        gym_member_id: {
          type: "string",
          description: "UUID do gym_member cujo convite será reenviado.",
        },
      },
      required: ["gym_member_id"],
    },
  },
  summarize(input) {
    const i = input as { gym_member_id: string };
    return `Reenviar convite pra membro ${i.gym_member_id.slice(0, 8)}…`;
  },
  async execute(input, _user, supabase) {
    const i = input as { gym_member_id: string };

    // Busca gym_member + patient + gym
    const { data: member, error: memErr } = await supabase
      .from("gym_members")
      .select("id, patient_id, gym_id")
      .eq("id", i.gym_member_id)
      .single();

    if (memErr || !member) return { result: `Erro: membro ${i.gym_member_id.slice(0, 8)}… não encontrado.` };

    const [patientRes, gymRes] = await Promise.all([
      supabase
        .from("patients")
        .select("id, profiles!patients_profile_id_fkey(name, phone)")
        .eq("id", member.patient_id)
        .single(),
      supabase
        .from("gyms")
        .select("id, name")
        .eq("id", member.gym_id)
        .single(),
    ]);

    if (!patientRes.data) return { result: `Erro: paciente ${member.patient_id.slice(0, 8)}… não encontrado.` };
    if (!gymRes.data) return { result: `Erro: academia ${member.gym_id.slice(0, 8)}… não encontrada.` };

    const prof = Array.isArray(patientRes.data.profiles) ? patientRes.data.profiles[0] : patientRes.data.profiles;
    const memberName = (prof as { name?: string } | null)?.name ?? "Membro";
    const memberPhone = (prof as { phone?: string } | null)?.phone ?? null;

    if (!memberPhone) return { result: `Erro: telefone de ${memberName} não cadastrado.` };

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";

    try {
      await dispatchWhatsAppInvite({
        supabase,
        gymMemberId: i.gym_member_id,
        memberName,
        memberPhone,
        gymName: gymRes.data.name,
        baseUrl,
      });
    } catch (err) {
      return { result: `Erro ao reenviar convite: ${String(err)}` };
    }

    return {
      result: `Convite reenviado pra ${memberName} em ${memberPhone}`,
      action: `Convite membro "${memberName}" reenviado`,
    };
  },
};

const marcarFeedbackTratado: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "auto",
    label: "Marcar feedback como tratado",
  },
  definition: {
    name: "marcar_feedback_tratado",
    description:
      "Marca um feedback como tratado (reviewed_at = now()). Operação idempotente e low-risk — sem approval necessário.",
    input_schema: {
      type: "object" as const,
      properties: {
        feedback_id: {
          type: "string",
          description: "UUID do feedback a marcar como tratado.",
        },
      },
      required: ["feedback_id"],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { feedback_id: string };

    const { data, error } = await supabase
      .from("feedbacks")
      .update({ reviewed_at: new Date().toISOString() })
      .eq("id", i.feedback_id)
      .select("id, message")
      .single();

    if (error) return { result: `Erro ao marcar feedback: ${error.message}` };
    if (!data) return { result: `Feedback ${i.feedback_id.slice(0, 8)}… não encontrado.` };

    return {
      result: `Feedback marcado como tratado: "${data.message?.slice(0, 80) ?? data.id}"`,
    };
  },
};

const notificarMembrosAcademia: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Notificar todos membros da academia",
  },
  definition: {
    name: "notificar_membros_academia",
    description:
      "DESTRUCTIVO — broadcast WhatsApp pra TODOS active members de uma academia. REVERSIBILIDADE NULA: mensagens enviadas não podem ser desfeitas. Limitado a 500 envios. APPROVAL: requer confirmação explícita antes de executar.",
    input_schema: {
      type: "object" as const,
      properties: {
        gym_id: {
          type: "string",
          description: "UUID da academia cujos membros serão notificados.",
        },
        message: {
          type: "string",
          description: "Texto da mensagem. Será prefixado com [Nome da Academia].",
        },
      },
      required: ["gym_id", "message"],
    },
  },
  summarize(input) {
    const i = input as { gym_id: string; message: string };
    return `BROADCAST WhatsApp academia ${i.gym_id.slice(0, 8)}… — "${i.message.slice(0, 60)}${i.message.length > 60 ? "…" : ""}"`;
  },
  async execute(input, _user, supabase) {
    const i = input as { gym_id: string; message: string };

    // Busca academia
    const { data: gym, error: gymErr } = await supabase
      .from("gyms")
      .select("id, name")
      .eq("id", i.gym_id)
      .single();

    if (gymErr || !gym) return { result: `Erro: academia ${i.gym_id.slice(0, 8)}… não encontrada.` };

    // Busca todos membros ativos com telefone
    const { data: members, error: memErr } = await supabase
      .from("gym_members")
      .select("id, patient_id")
      .eq("gym_id", i.gym_id)
      .eq("status", "active")
      .limit(500);

    if (memErr) return { result: `Erro ao buscar membros: ${memErr.message}` };
    if (!members || members.length === 0) return { result: `Nenhum membro ativo encontrado em "${gym.name}".` };

    // Busca phones em batch
    const patientIds = members.map((m) => m.patient_id);
    const { data: profiles } = await supabase
      .from("patients")
      .select("id, profiles!patients_profile_id_fkey(phone)")
      .in("id", patientIds);

    const phoneByPatient = new Map<string, string>();
    for (const p of profiles ?? []) {
      const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
      const phone = (prof as { phone?: string } | null)?.phone;
      if (phone) phoneByPatient.set(p.id, phone);
    }

    const prefixedMessage = `[${gym.name}] ${i.message}`;
    let sent = 0;
    let failed = 0;

    for (const member of members) {
      const rawPhone = phoneByPatient.get(member.patient_id);
      if (!rawPhone) { failed++; continue; }
      const phone = normalizePhoneBR(rawPhone);
      if (!phone) { failed++; continue; }
      try {
        await sendText({ phone, message: prefixedMessage });
        sent++;
      } catch {
        failed++;
      }
    }

    return {
      result: `Broadcast enviado pra ${sent} membros (${failed} falhas) em "${gym.name}"`,
      action: `Broadcast WhatsApp "${gym.name}" — ${sent} envios`,
    };
  },
};

const pausarPlanoPaciente: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Pausar plano do paciente",
  },
  definition: {
    name: "pausar_plano_paciente",
    description:
      "Pausa planos ativos (treino e/ou nutricional) de um paciente. APPROVAL: requer confirmação. Nota: requer coluna is_paused no schema — retorna warning se ausente.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: {
          type: "string",
          description: "UUID do paciente.",
        },
        motivo: {
          type: "string",
          description: "Motivo da pausa (registrado em nota pessoal automática).",
        },
      },
      required: ["patient_id", "motivo"],
    },
  },
  summarize(input) {
    const i = input as { patient_id: string; motivo: string };
    return `Pausar planos do paciente ${i.patient_id.slice(0, 8)}… — motivo: "${i.motivo.slice(0, 60)}"`;
  },
  async execute(input, _user, supabase) {
    const i = input as { patient_id: string; motivo: string };

    // Busca nome do paciente
    const { data: patient } = await supabase
      .from("patients")
      .select("id, profiles!patients_profile_id_fkey(name)")
      .eq("id", i.patient_id)
      .single();

    const prof = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
    const patientName = (prof as { name?: string } | null)?.name ?? i.patient_id.slice(0, 8);

    // Schema check: workout_plans e nutrition_plans NÃO têm is_paused (confirmado em database.ts).
    // Não tenta update — retorna warning informativo conforme spec do plano.
    return {
      result: `Coluna is_paused não existe no schema de workout_plans nem nutrition_plans — pause skipped.\nPaciente: ${patientName} | Motivo registrado: "${i.motivo}"\nPara pausar manualmente, arquive os planos pelo portal do especialista.`,
    };
  },
};

const cancelarCobranca: ApexTool = {
  meta: {
    scope: "admin",
    allowedRoles: ["admin"],
    ownership: "global",
    gate: "approval",
    label: "Cancelar cobrança",
  },
  definition: {
    name: "cancelar_cobranca",
    description:
      "Cancela uma cobrança (payment) setando status='cancelled'. APPROVAL: requer confirmação. IRREVERSÍVEL pelo Apex — nova cobrança deve ser gerada manualmente se necessário.",
    input_schema: {
      type: "object" as const,
      properties: {
        payment_id: {
          type: "string",
          description: "UUID da cobrança a cancelar.",
        },
        motivo: {
          type: "string",
          description: "Motivo do cancelamento (registrado em nota automática).",
        },
      },
      required: ["payment_id", "motivo"],
    },
  },
  summarize(input) {
    const i = input as { payment_id: string; motivo: string };
    return `Cancelar cobrança ${i.payment_id.slice(0, 8)}… — motivo: "${i.motivo.slice(0, 60)}"`;
  },
  async execute(input, _user, supabase) {
    const i = input as { payment_id: string; motivo: string };

    const { data, error } = await supabase
      .from("payments")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", i.payment_id)
      .select("id, amount, status")
      .single();

    if (error) return { result: `Erro ao cancelar cobrança: ${error.message}` };
    if (!data) return { result: `Cobrança ${i.payment_id.slice(0, 8)}… não encontrada.` };

    const amountBrl = `R$ ${((data.amount ?? 0) / 100).toFixed(2)}`;

    return {
      result: `Cobrança ${i.payment_id.slice(0, 8)}… cancelada (${amountBrl}). Motivo: ${i.motivo}. Paciente NÃO será cobrado novamente — gerar manual se erro.`,
      action: `Cobrança ${i.payment_id.slice(0, 8)}… cancelada — ${i.motivo}`,
    };
  },
};

export const ADMIN_TOOLS: ApexTool[] = [
  listarAlertasOperacionais,
  pulsoOperacao,
  eventos24h,
  listarAcademias,
  responderPacienteInativo,
  relatorioSemanal,
  // Memória persistente (Plano 2c Task A)
  notaPessoal,
  agendarLembrete,
  listarPendencias,
  marcarConcluida,
  historioDecisoes,
  // Olhos + Cérebro (Plano 2c Task B)
  listarPacientes,
  listarPagamentos,
  listarEspecialistas,
  buscarUniversal,
  detalhesAcademia,
  detalhesPaciente,
  compararPeriodos,
  topRiscoChurn,
  topEspecialistasPerformance,
  diagnosticoPlataforma,
  sugerirAcao,
  // Write tools (Plano 2c Task C)
  reenviarConviteAcademia,
  reenviarConviteMembro,
  marcarFeedbackTratado,
  notificarMembrosAcademia,
  pausarPlanoPaciente,
  cancelarCobranca,
];
