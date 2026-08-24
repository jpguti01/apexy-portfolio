export const DOCTOR_NAV_KEY_BY_HREF: Record<string, string> = {
  "/dashboard": "dashboard",
  "/pacientes": "patients",
  "/agenda": "schedule",
  "/medico": "medical",
  "/prescricoes": "prescriptions",
  "/alimentos": "foods",
  "/exercicios": "exercises",
  "/apex": "apex",
  "/pulse": "pulse",
  "/ganhos": "earnings",
  "/preferencias/plano": "plan",
  "/recompensas": "rewards",
  "/marketplace": "marketplace",
  "/loja-agentes": "agent_store",
  "/studio": "studio",
};

export const DOCTOR_QUICK_ACTION_KEY_BY_HREF: Record<string, string> = {
  "/medico": "medical_workspace",
  "/agenda": "release_slot",
  "/prescricoes": "new_nutrition_plan",
  "/prescricoes?tab=treino": "new_workout_plan",
  "/apex": "open_apex",
  "/alimentos": "foods",
  "/exercicios": "exercises",
  "/pacientes": "patients",
};

export function doctorNavKeyForHref(href: string): string | null {
  return DOCTOR_NAV_KEY_BY_HREF[href] ?? null;
}

export function doctorQuickActionKeyForHref(href: string): string | null {
  return DOCTOR_QUICK_ACTION_KEY_BY_HREF[href] ?? null;
}
