// Apex Vision v1 — endpoint que persiste o food_log após edits do user.
//
// Recebe items já editados (qty_g pode ter mudado, items removidos pelo user
// não vêm), monta INSERT em food_logs + food_log_items, audit log.

import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { MEAL_SLOTS } from "@/lib/vision/types";
import type { VisionSaveResponse } from "@/lib/vision/types";

export const maxDuration = 30;
export const runtime = "nodejs";

const SaveItemSchema = z.object({
  name: z.string().min(1).max(120),
  qty_g: z.number().positive().max(5000),
  library_id: z.string().uuid().nullable(),
  per_100g: z.object({
    kcal: z.number().min(0),
    protein_g: z.number().min(0),
    carb_g: z.number().min(0),
    fat_g: z.number().min(0),
  }),
});

const SaveRequestSchema = z.object({
  items: z.array(SaveItemSchema).min(1).max(10),
  meal_slot: z.enum(MEAL_SLOTS),
  image_path: z.string().min(1),
  image_hash: z.string().length(64), // SHA-256 hex
  inference_ms: z.number().int().min(0),
  confidence_avg: z.number().min(0).max(1),
  notes: z.string().max(500).optional(),
});

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: profileRaw } = await sb
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  const profile = profileRaw as { id: string } | null;
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  const { data: patientRaw } = await sb
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const patient = patientRaw as { id: string } | null;
  if (!patient) {
    return NextResponse.json({ error: "patient_not_found" }, { status: 404 });
  }

  // Feature flag gate — mesmo gate do /scan, defesa em profundidade
  const flagOn = await isFeatureEnabled(sb, "vision_v1_enabled", profile.id);
  if (!flagOn) {
    return NextResponse.json({ error: "feature_disabled" }, { status: 403 });
  }

  let body: z.infer<typeof SaveRequestSchema>;
  try {
    body = SaveRequestSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_body", detail: String(err).slice(0, 500) },
      { status: 400 },
    );
  }

  // Validação crítica: image_path deve começar com patient.id/ — caso contrário
  // paciente poderia forjar log apontando pra Storage de outro paciente.
  // O /scan sempre gera path como `${patient.id}/<uuid>.<ext>`.
  if (!body.image_path.startsWith(`${patient.id}/`)) {
    return NextResponse.json(
      { error: "image_path_mismatch", message: "image_path não pertence a este paciente" },
      { status: 403 },
    );
  }

  // Recompute confidence_avg server-side se necessário: o valor do cliente
  // vai pra audit (não pra billing/rate-limit), então cap em [0,1] já garante
  // valor sano. Inference_ms também só pra observabilidade.
  // image_hash audit-only — cliente errado não afeta segurança.

  // Totais agregados dos items finais (após edits do user)
  const totals = body.items.reduce(
    (acc, it) => {
      const scale = it.qty_g / 100;
      return {
        kcal: acc.kcal + it.per_100g.kcal * scale,
        protein_g: acc.protein_g + it.per_100g.protein_g * scale,
        carb_g: acc.carb_g + it.per_100g.carb_g * scale,
        fat_g: acc.fat_g + it.per_100g.fat_g * scale,
      };
    },
    { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
  );

  const admin = createAdminClient();

  // INSERT food_logs
  const { data: logRaw, error: logErr } = await admin
    .from("food_logs")
    .insert({
      patient_id: patient.id,
      meal_slot: body.meal_slot,
      photo_path: body.image_path,
      total_kcal: round(totals.kcal),
      total_protein_g: round(totals.protein_g),
      total_carb_g: round(totals.carb_g),
      total_fat_g: round(totals.fat_g),
      confidence:
        body.confidence_avg >= 0.75
          ? "high"
          : body.confidence_avg >= 0.5
            ? "medium"
            : "low",
      source: "vision",
      notes: body.notes ?? null,
      // Vision-specific cols (database.ts pode estar stale — cast)
      vision_confidence_avg: body.confidence_avg,
      vision_inference_ms: body.inference_ms,
      vision_image_hash: body.image_hash,
    } as never)
    .select("id")
    .single();

  if (logErr || !logRaw) {
    return NextResponse.json(
      { error: "log_insert_failed", detail: logErr?.message.slice(0, 200) },
      { status: 500 },
    );
  }
  const foodLogId = (logRaw as { id: string }).id;

  // INSERT food_log_items
  const itemRows = body.items.map((it, idx) => {
    const scale = it.qty_g / 100;
    return {
      food_log_id: foodLogId,
      name: it.name,
      content_item_id: it.library_id,
      quantity_g: round(it.qty_g),
      kcal: round(it.per_100g.kcal * scale),
      protein_g: round(it.per_100g.protein_g * scale),
      carb_g: round(it.per_100g.carb_g * scale),
      fat_g: round(it.per_100g.fat_g * scale),
      origin: it.library_id ? "library" : "ai",
      position: idx,
    };
  });
  const { error: itemsErr } = await admin
    .from("food_log_items")
    .insert(itemRows as never);
  if (itemsErr) {
    // Rollback: deleta o food_log órfão (best-effort)
    try {
      await admin.from("food_logs").delete().eq("id", foodLogId);
    } catch {
      // Ignora — log órfão é dano mínimo
    }
    return NextResponse.json(
      { error: "items_insert_failed", detail: itemsErr.message.slice(0, 200) },
      { status: 500 },
    );
  }

  // Audit log
  await admin.from("apex_audit").insert({
    profile_id: profile.id,
    scope: "vision",
    tool_name: "vision_save",
    tool_input: {
      food_log_id: foodLogId,
      items_count: body.items.length,
      total_kcal: round(totals.kcal),
      meal_slot: body.meal_slot,
    },
    success: true,
  });

  const response: VisionSaveResponse = { food_log_id: foodLogId };
  return NextResponse.json(response);
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
