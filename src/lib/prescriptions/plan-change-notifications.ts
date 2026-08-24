import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";

export type PlanChangeKind = "nutrition" | "workout";
export type PlanChangeType = "created" | "updated";

type AdminClient = SupabaseClient<Database>;

interface NotifyPlanChangeInput {
  patientId: string;
  planId: string;
  kind: PlanChangeKind;
  changeType: PlanChangeType;
  planTitle: string;
  sourcePlanId?: string | null;
  actorProfileId?: string | null;
}

export interface NotifyPlanChangeResult {
  apexEventCreated: boolean;
  notificationCreated: boolean;
  duplicate: boolean;
}

const PLAN_COPY = {
  nutrition: {
    href: "/meu-plano?tab=dieta",
    icon: "Sparkles",
    noun: "plano alimentar",
    createdTitle: "Plano alimentar criado",
    updatedTitle: "Plano alimentar atualizado",
    createdBody: "Seu especialista publicou um novo plano alimentar. Confira as refeicoes, metas e observacoes antes da proxima refeicao.",
    updatedBody: "Seu especialista ajustou seu plano alimentar. Confira as refeicoes, metas e observacoes atualizadas.",
  },
  workout: {
    href: "/meu-plano?tab=treino",
    icon: "Dumbbell",
    noun: "plano de treino",
    createdTitle: "Plano de treino criado",
    updatedTitle: "Plano de treino atualizado",
    createdBody: "Seu especialista publicou um novo treino. Confira a estrutura antes da proxima sessao.",
    updatedBody: "Seu especialista ajustou seu treino. Confira exercicios, observacoes e organizacao atualizada.",
  },
} as const;

function profileFromRelation<T extends { user_id?: string | null; name?: string | null }>(
  value: T | T[] | null | undefined,
): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export async function notifyPatientPlanChange(
  admin: AdminClient,
  input: NotifyPlanChangeInput,
): Promise<NotifyPlanChangeResult> {
  const copy = PLAN_COPY[input.kind];
  const title = input.changeType === "updated" ? copy.updatedTitle : copy.createdTitle;
  const baseBody = input.changeType === "updated" ? copy.updatedBody : copy.createdBody;
  const planLabel = input.planTitle.trim() ? ` "${input.planTitle.trim()}"` : "";
  const body = `${baseBody}${planLabel ? ` Plano:${planLabel}.` : ""}`;

  const payload = {
    plan_id: input.planId,
    plan_kind: input.kind,
    change_type: input.changeType,
    source_plan_id: input.sourcePlanId ?? null,
    actor_profile_id: input.actorProfileId ?? null,
  };

  const { data: existing } = await admin
    .from("apex_proactive_events")
    .select("id")
    .eq("patient_id", input.patientId)
    .eq("trigger_type", "new_plan_generated")
    .contains("payload_json", { plan_id: input.planId, plan_kind: input.kind })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return { apexEventCreated: false, notificationCreated: false, duplicate: true };
  }

  const { error: apexError } = await admin.from("apex_proactive_events").insert({
    patient_id: input.patientId,
    trigger_type: "new_plan_generated",
    severity: "info",
    surface: "card",
    channels: ["inapp"],
    title,
    body,
    cta_label: input.kind === "nutrition" ? "Ver dieta" : "Ver treino",
    cta_href: copy.href,
    payload_json: payload as Json,
    status: "pending",
  });

  if (apexError) {
    throw new Error(`apex_proactive_events insert failed: ${apexError.message}`);
  }

  const { data: patient } = await admin
    .from("patients")
    .select("id, profile_id, profiles!patients_profile_id_fkey(user_id, name)")
    .eq("id", input.patientId)
    .maybeSingle();

  const profile = profileFromRelation(patient?.profiles);
  let notificationCreated = false;

  if (profile?.user_id) {
    const { error: notificationError } = await admin.from("notification_feed").insert({
      user_id: profile.user_id,
      profile_id: patient?.profile_id ?? null,
      category: "apex",
      title,
      body: input.changeType === "updated"
        ? `Toque para abrir seu ${copy.noun} atualizado no Apexy.`
        : `Toque para abrir seu novo ${copy.noun} no Apexy.`,
      href: copy.href,
      icon: copy.icon,
    });

    if (notificationError) {
      throw new Error(`notification_feed insert failed: ${notificationError.message}`);
    }

    notificationCreated = true;
  }

  return { apexEventCreated: true, notificationCreated, duplicate: false };
}
