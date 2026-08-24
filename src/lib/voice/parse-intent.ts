import { z } from "zod";

/** Schema do output do parser de voz. Discriminated union por intent. */
export const VoiceIntentSchema = z.discriminatedUnion("intent", [
  z.object({
    intent: z.literal("log_meal"),
    confidence: z.number().min(0).max(1),
    meal: z.object({
      slot: z.enum(["cafe", "almoco", "lanche", "jantar", "outro"]),
      items: z.array(z.object({
        name: z.string().min(1).max(120),
        qty_g: z.number().min(1).max(2000),
      })).min(1),
    }),
  }),
  z.object({
    intent: z.literal("log_workout"),
    confidence: z.number().min(0).max(1),
    workout: z.object({
      muscle_groups: z.array(z.string()).max(8),
      duration_min: z.number().min(1).max(360).nullable(),
      intensity: z.enum(["light", "moderate", "intense"]).nullable(),
      notes: z.string().nullable().optional(),
    }),
  }),
  z.object({
    intent: z.literal("log_weight"),
    confidence: z.number().min(0).max(1),
    weight_kg: z.number().min(20).max(300),
  }),
  z.object({
    intent: z.literal("query_stats"),
    confidence: z.number().min(0).max(1),
    query: z.enum(["today", "week", "macros", "streak"]),
  }),
  z.object({
    intent: z.literal("play_tutorial"),
    confidence: z.number().min(0).max(1),
    query: z.string().min(2).max(200),
  }),
  z.object({
    intent: z.literal("customize_layout"),
    confidence: z.number().min(0).max(1),
    action: z.enum(["apply_preset", "hide_panel", "show_panel", "reset"]),
    presetId: z.enum(["minimal", "treino", "recovery", "nutri"]).optional(),
    panelId: z
      .enum([
        "specimen",
        "welcome",
        "streak",
        "hydration_quick",
        "next_appointment",
        "apex_briefing",
        "adherence_quick",
        "specialist",
        "reminders",
        "vitals",
        "quest",
      ])
      .optional(),
  }),
  z.object({
    intent: z.literal("unknown"),
    confidence: z.number().min(0).max(1),
    reason: z.string().max(280),
  }),
]);

export type VoiceIntent = z.infer<typeof VoiceIntentSchema>;

/**
 * Parseia JSON do LLM (com tolerância a markdown fences e prosa extra).
 * Throws se o output for inválido.
 */
export function parseVoiceIntent(raw: string): VoiceIntent {
  let cleaned = raw.trim();

  // Strip markdown fences se vierem
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "").replace(/\n?```\s*$/, "");
  }

  // Pega o primeiro objeto JSON {...}
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleaned) as unknown;
  return VoiceIntentSchema.parse(parsed);
}

/** Resumo curto pro toast/modal. PT-BR. */
export function summarizeIntent(intent: VoiceIntent): string {
  switch (intent.intent) {
    case "log_meal": {
      const slotLabel = {
        cafe: "Café",
        almoco: "Almoço",
        lanche: "Lanche",
        jantar: "Jantar",
        outro: "Refeição",
      }[intent.meal.slot];
      const items = intent.meal.items.map((i) => `${i.qty_g}g ${i.name}`).join(", ");
      return `${slotLabel}: ${items}`;
    }
    case "log_workout": {
      const groups = intent.workout.muscle_groups.join(", ");
      const dur = intent.workout.duration_min ? ` (${intent.workout.duration_min}min)` : "";
      return `Treino${dur}: ${groups || "registrado"}`;
    }
    case "log_weight":
      return `Peso: ${intent.weight_kg}kg`;
    case "query_stats":
      return `Mostrar stats: ${intent.query}`;
    case "play_tutorial":
      return `Tutorial: ${intent.query}`;
    case "customize_layout":
      if (intent.action === "apply_preset") return `Preset: ${intent.presetId}`;
      if (intent.action === "hide_panel") return `Esconder painel: ${intent.panelId}`;
      if (intent.action === "show_panel") return `Mostrar painel: ${intent.panelId}`;
      return "Restaurar layout";
    case "unknown":
      return `Não entendi: ${intent.reason}`;
  }
}
