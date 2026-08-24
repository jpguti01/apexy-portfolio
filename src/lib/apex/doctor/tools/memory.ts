import type { ApexTool } from "./types";
import { assertPatientOwnership } from "../security";

const KIND_VALUES = [
  "preferencia",
  "contraindicacao",
  "recomendacao_passada",
  "observacao_clinica",
  "meta_paciente",
] as const;

type Kind = (typeof KIND_VALUES)[number];

const KIND_LABELS: Record<Kind, string> = {
  preferencia: "Preferência",
  contraindicacao: "Contraindicação",
  recomendacao_passada: "Recomendação passada",
  observacao_clinica: "Observação clínica",
  meta_paciente: "Meta de longo prazo",
};

/**
 * Recupera memórias persistentes do paciente — preferências, contraindicações,
 * recomendações anteriores, observações clínicas e metas registradas em
 * sessões anteriores do Apex.
 *
 * O agente é instruído a chamar essa tool no início de qualquer conversa
 * Patient mode pra recuperar contexto cross-conversa. As memórias high-
 * importance também entram automaticamente no buildPatientContext.
 */
const consultarMemoria: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Consultar memória do paciente",
  },
  definition: {
    name: "consultar_memoria_paciente",
    description: "Recupera memórias persistentes registradas em sessões anteriores sobre esse paciente — preferências, contraindicações, recomendações passadas, observações clínicas, metas. Use sempre que iniciar uma conversa nova com paciente conhecido, OU quando precisar saber 'o que já tentamos com esse paciente?'. Retorna ordenado por importância desc, mais recentes primeiro. Filtros opcionais: kind e query.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string" },
        kind: {
          type: "string",
          enum: [...KIND_VALUES],
          description: "Filtra por tipo de memória. Omita pra trazer tudo.",
        },
        query: {
          type: "string",
          description: "Filtro grosseiro por substring no conteúdo. Opcional.",
        },
        limit: { type: "number", description: "Default 20, máx 50." },
      },
      required: ["patient_id"],
    },
  },
  async execute(input, user, supabase) {
    const i = input as { patient_id: string; kind?: Kind; query?: string; limit?: number };
    const owns = await assertPatientOwnership(supabase, i.patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    const limit = Math.min(Math.max(i.limit ?? 20, 1), 50);
    let q = supabase
      .from("apex_patient_memory")
      .select("id, kind, content, tags, importance, created_by, created_at, expires_at")
      .eq("patient_id", i.patient_id)
      .is("archived_at", null)
      .order("importance", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (i.kind) q = q.eq("kind", i.kind);
    if (i.query && i.query.trim().length >= 2) q = q.ilike("content", `%${i.query.trim()}%`);

    const { data, error } = await q;
    if (error) return { result: `Erro: ${error.message}` };

    const now = Date.now();
    const list = (data ?? [])
      .filter((m) => !m.expires_at || new Date(m.expires_at).getTime() > now)
      .map((m) => ({
        id: m.id,
        kind: m.kind,
        kind_label: KIND_LABELS[m.kind as Kind] ?? m.kind,
        importance: m.importance,
        content: m.content,
        tags: m.tags ?? [],
        registered_by: m.created_by,
        registered_at: m.created_at,
      }));

    if (list.length === 0) {
      return {
        result: JSON.stringify({
          status: "empty",
          message: "Sem memórias registradas pra esse paciente ainda. Sugira uma se identificar algo relevante nessa conversa.",
        }),
      };
    }

    return {
      result: JSON.stringify({
        status: "ok",
        total: list.length,
        memories: list,
        usage_hint: "Use estas memórias pra personalizar suas recomendações. Cite quando relevante: 'lembrando da preferência registrada por treino curto manhã...'.",
      }),
    };
  },
};

/**
 * Registra uma nova memória persistente do paciente. Gate de approval —
 * doctor revisa antes de salvar. A memória é cross-conversa e influencia
 * todas as sessões futuras com esse paciente.
 */
const registrarMemoria: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Registrar memória do paciente",
  },
  definition: {
    name: "registrar_memoria_paciente",
    description: "Registra uma memória persistente sobre o paciente — cross-conversa, vai influenciar todas as sessões futuras. Use quando identificar: preferência mapeada, contraindicação confirmada, recomendação que funcionou ou falhou, observação comportamental relevante, ou meta de longo prazo. Conteúdo deve ser específico e acionável — não 'paciente legal' mas sim 'prefere treino manhã antes de trabalho, 45min máximo'. Doctor revisa antes de salvar.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string" },
        kind: {
          type: "string",
          enum: [...KIND_VALUES],
          description: "preferencia · contraindicacao · recomendacao_passada · observacao_clinica · meta_paciente",
        },
        content: {
          type: "string",
          description: "Conteúdo específico e acionável (8-1000 caracteres). Inclua contexto: 'desde X', 'após tentar Y', 'objetivo até Z'.",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Tags opcionais pra facilitar busca futura (ex: ['sono', 'manha', 'cafe'])",
        },
        importance: {
          type: "number",
          description: "1 (trivial) a 5 (crítico — contraindicação, alergia, decisão grande). Default 3.",
        },
        expires_in_days: {
          type: "number",
          description: "Quando a memória deixa de ser relevante. Omita pra permanente. Ex: 90 pra 'preferência atual', 365 pra 'meta deste ano'.",
        },
        source_message: {
          type: "string",
          description: "Snippet do que o doctor disse que motivou essa memória — pra auditoria. Opcional.",
        },
      },
      required: ["patient_id", "kind", "content"],
    },
  },
  summarize(input) {
    const i = input as { kind?: Kind; content?: string; importance?: number };
    const kind = i.kind ? KIND_LABELS[i.kind] : "Memória";
    const imp = i.importance ?? 3;
    return `${kind} (importância ${imp}/5): ${(i.content ?? "").slice(0, 120)}${(i.content ?? "").length > 120 ? "…" : ""}`;
  },
  async execute(input, user, supabase) {
    const i = input as {
      patient_id: string;
      kind: Kind;
      content: string;
      tags?: string[];
      importance?: number;
      expires_in_days?: number;
      source_message?: string;
    };

    if (!user.doctorId) return { result: "Erro: doctor_id não disponível pro usuário atual" };

    const owns = await assertPatientOwnership(supabase, i.patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    if (!KIND_VALUES.includes(i.kind)) {
      return { result: `Erro: kind inválido "${i.kind}". Use: ${KIND_VALUES.join(", ")}.` };
    }

    const content = (i.content ?? "").trim();
    if (content.length < 8 || content.length > 1000) {
      return { result: "Erro: content deve ter entre 8 e 1000 caracteres." };
    }

    const importance = Math.min(Math.max(Math.round(i.importance ?? 3), 1), 5);
    const tags = Array.isArray(i.tags) ? i.tags.filter((t) => typeof t === "string").slice(0, 10) : [];
    const expires_at = i.expires_in_days && i.expires_in_days > 0
      ? new Date(Date.now() + i.expires_in_days * 86_400_000).toISOString()
      : null;

    const { error } = await supabase.from("apex_patient_memory").insert({
      patient_id: i.patient_id,
      doctor_id: user.doctorId,
      kind: i.kind,
      content,
      tags,
      importance,
      source_message: i.source_message ?? null,
      created_by: "apex",
      expires_at,
    });

    if (error) return { result: `Erro: ${error.message}` };

    return {
      result: `Memória registrada (${KIND_LABELS[i.kind]}, importância ${importance}/5).`,
      action: `Memória ${i.kind} registrada`,
    };
  },
};

/**
 * Arquiva uma memória — soft delete. A memória deixa de aparecer em
 * consultas e contexto, mas fica preservada pra auditoria.
 */
const arquivarMemoria: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Arquivar memória do paciente",
  },
  definition: {
    name: "arquivar_memoria_paciente",
    description: "Arquiva (soft-delete) uma memória que ficou obsoleta ou incorreta. A memória sai do contexto do agente mas fica preservada no banco pra auditoria. Use IDs retornados por consultar_memoria_paciente.",
    input_schema: {
      type: "object" as const,
      properties: {
        memory_id: { type: "string" },
        reason: { type: "string", description: "Opcional — por que está arquivando (auditoria)." },
      },
      required: ["memory_id"],
    },
  },
  summarize(input) {
    const i = input as { memory_id: string; reason?: string };
    return `Arquivar memória ${i.memory_id.slice(0, 8)}${i.reason ? ` — ${i.reason}` : ""}`;
  },
  async execute(input, user, supabase) {
    const i = input as { memory_id: string; reason?: string };
    if (!user.doctorId && user.role !== "admin") {
      return { result: "Erro: somente doctor ou admin pode arquivar memória." };
    }

    // Recupera pra verificar ownership
    const { data: existing, error: readErr } = await supabase
      .from("apex_patient_memory")
      .select("id, patient_id, doctor_id")
      .eq("id", i.memory_id)
      .maybeSingle();

    if (readErr) return { result: `Erro: ${readErr.message}` };
    if (!existing) return { result: "Erro: memória não encontrada." };

    if (user.role !== "admin" && existing.doctor_id !== user.doctorId) {
      return { result: "Erro: memória não pertence ao especialista atual." };
    }

    const { error } = await supabase
      .from("apex_patient_memory")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", i.memory_id);

    if (error) return { result: `Erro: ${error.message}` };

    return { result: "Memória arquivada.", action: "Memória arquivada" };
  },
};

export const MEMORY_TOOLS: ApexTool[] = [consultarMemoria, registrarMemoria, arquivarMemoria];
