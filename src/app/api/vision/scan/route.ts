// Apex Vision v1 — endpoint principal de scan de prato.
//
// Spec: docs/superpowers/specs/2026-05-29-apex-vision-v1-design.md
//
// Pipeline:
//   1. Auth + profile + patient_id lookup
//   2. Feature flag whisper_v1_enabled gate (oops: vision_v1_enabled)
//   3. Anthropic billing breaker
//   4. Rate limit por tier (Free 5/dia, Pro 50/dia)
//   5. Parse FormData multipart (image)
//   6. SHA-256 da imagem (audit, sem armazenar)
//   7. Upload pra vision-uploads/<patient_id>/<uuid>.jpg (TTL 24h via cron)
//   8. Claude Sonnet 4.6 multimodal via AI Gateway
//   9. parseVisionResult (Zod + fallback regex)
//  10. Query food_library com ILIKE primeira palavra de cada item
//  11. matchFoodLibrary pra cada item → enriquece com macros
//  12. Audit log apex_audit
//  13. Retorna VisionScanResponse (cliente edita, depois chama /save)

import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { randomUUID, createHash } from "crypto";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isAnthropicBillingError,
  isBreakerOpen,
  openBreaker,
} from "@/lib/apex/_shared/billing-guard";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { buildVisionSystemPrompt } from "@/lib/vision/system-prompt";
import { parseVisionResult } from "@/lib/vision/parse-result";
import {
  matchFoodLibrary,
  type FoodLibraryRow,
} from "@/lib/vision/match-library";
import {
  confidenceToNumber,
  type VisionEnrichedItem,
  type VisionScanResponse,
} from "@/lib/vision/types";

export const maxDuration = 60;
export const runtime = "nodejs";

const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const MODEL = useGateway ? "anthropic/claude-sonnet-4-6" : "claude-sonnet-4-6";

const RATE_LIMITS: Record<string, number> = {
  free: 5,
  pro: 50,
  master: 200, // Pro+ futuro
};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4MB upload cap
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

interface FoodLibraryDbRow {
  id: string;
  name: string;
  calories: number | null;
  protein_g: number | null;
  fat_g: number | null;
  carbs_g: number | null;
  ref_weight_g: number | null;
}

function buildAnthropic(): Anthropic {
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

/** Converte row do food_library (per ref_weight_g) pra interface
 * de match (per 100g). Macros NULL viram 0. */
function toMatchableRow(row: FoodLibraryDbRow): FoodLibraryRow | null {
  const ref = row.ref_weight_g;
  if (!ref || ref <= 0) return null;
  const scale = 100 / ref;
  return {
    id: row.id,
    name: row.name,
    kcal_per_100g: (row.calories ?? 0) * scale,
    protein_per_100g: (row.protein_g ?? 0) * scale,
    carb_per_100g: (row.carbs_g ?? 0) * scale,
    fat_per_100g: (row.fat_g ?? 0) * scale,
  };
}

export async function POST(req: Request): Promise<NextResponse> {
  // 1. Auth
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json(
      { error: "missing_anthropic_credentials" },
      { status: 500 },
    );
  }

  // 2. Profile + patient (food_logs.patient_id é patients.id, não profiles.id)
  const { data: profileRaw } = await sb
    .from("profiles")
    .select("id, name")
    .eq("user_id", user.id)
    .maybeSingle();
  const profile = profileRaw as { id: string; name: string | null } | null;
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  const { data: patientRaw } = await sb
    .from("patients")
    .select("id, subscription_tier")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const patient = patientRaw as { id: string; subscription_tier: string } | null;
  if (!patient) {
    return NextResponse.json({ error: "patient_not_found" }, { status: 404 });
  }

  // 3. Feature flag
  const flagOn = await isFeatureEnabled(sb, "vision_v1_enabled", profile.id);
  if (!flagOn) {
    return NextResponse.json({ error: "feature_disabled" }, { status: 403 });
  }

  // 4. Anthropic billing breaker
  if (isBreakerOpen()) {
    return NextResponse.json(
      {
        error: "billing_breaker_open",
        message: "Apex Vision temporariamente indisponível (sem crédito IA). Tente em 5 min.",
      },
      { status: 503 },
    );
  }

  // 5. Rate limit por tier
  const tier = patient.subscription_tier || "free";
  const dailyLimit = RATE_LIMITS[tier] ?? RATE_LIMITS.free;
  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count: usedToday } = await admin
    .from("food_logs")
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patient.id)
    .eq("source", "vision")
    .gte("created_at", since);

  if ((usedToday ?? 0) >= dailyLimit) {
    return NextResponse.json(
      {
        error: "rate_limit_exceeded",
        limit: dailyLimit,
        tier,
        message: `Limite de ${dailyLimit} scans/dia atingido pro plano ${tier}.`,
      },
      { status: 429 },
    );
  }

  // 6. Parse FormData
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form_data" }, { status: 400 });
  }
  const file = form.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_image" }, { status: 400 });
  }
  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json(
      { error: "unsupported_format", message: "Use JPEG, PNG ou WEBP." },
      { status: 400 },
    );
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "image_too_large", max_mb: 4 },
      { status: 413 },
    );
  }

  // 7. SHA-256 + buffer
  const imageBuffer = Buffer.from(await file.arrayBuffer());
  const imageHash = createHash("sha256").update(imageBuffer).digest("hex");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  // 8. Upload pra vision-uploads (TTL 24h via cron)
  const imagePath = `${patient.id}/${randomUUID()}.${ext}`;
  const { error: uploadErr } = await admin.storage
    .from("vision-uploads")
    .upload(imagePath, imageBuffer, {
      contentType: file.type,
      upsert: false,
    });
  if (uploadErr) {
    return NextResponse.json(
      { error: "upload_failed", detail: uploadErr.message.slice(0, 200) },
      { status: 500 },
    );
  }

  // 9. Claude vision call
  const tStart = Date.now();
  const systemPrompt = buildVisionSystemPrompt({
    patientName: profile.name ?? "atleta",
    currentHour: new Date().getHours(),
  });

  let rawText: string;
  try {
    const client = buildAnthropic();
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: file.type as "image/jpeg" | "image/png" | "image/webp",
                data: imageBuffer.toString("base64"),
              },
            },
            {
              type: "text",
              text: "Analise o prato acima e retorne o JSON.",
            },
          ],
        },
      ],
    });
    rawText = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      // Cleanup do upload já feito
      await admin.storage.from("vision-uploads").remove([imagePath]).catch(() => null);
      return NextResponse.json(
        {
          error: "billing_low",
          message: "Sem crédito IA. Vision pausado por 5 min.",
        },
        { status: 503 },
      );
    }
    await admin.storage.from("vision-uploads").remove([imagePath]).catch(() => null);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "vision_failed", detail: msg.slice(0, 500) },
      { status: 500 },
    );
  }

  // 10. Parse result
  const parsed = parseVisionResult(rawText);
  if (!parsed.ok) {
    await admin.storage.from("vision-uploads").remove([imagePath]).catch(() => null);
    return NextResponse.json(
      { error: "parse_failed", detail: parsed.error, raw: parsed.raw },
      { status: 502 },
    );
  }
  const inferenceMs = Date.now() - tStart;

  // 11. Pra cada item, busca candidatos em food_library e roda match
  const enriched: VisionEnrichedItem[] = [];
  for (const item of parsed.data.items) {
    const firstWord = item.name.split(/\s+/)[0] ?? item.name;
    const { data: candidatesRaw } = await admin
      .from("food_library")
      .select("id, name, calories, protein_g, fat_g, carbs_g, ref_weight_g")
      .ilike("name", `%${firstWord}%`)
      .limit(30);

    const candidates = (candidatesRaw as FoodLibraryDbRow[] | null) ?? [];
    const matchable = candidates
      .map(toMatchableRow)
      .filter((r): r is FoodLibraryRow => r !== null);

    const matched = matchFoodLibrary(item.name, matchable);

    // Quando matched: usa macros da library (per 100g já convertidos)
    // Quando não: fallback razoável zero (UI mostra como "manual", paciente edita)
    const per100g = matched
      ? matched.per_100g
      : { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 };

    const scale = item.qty_g / 100;
    enriched.push({
      ...item,
      matched: matched
        ? {
            library_id: matched.library_id,
            canonical_name: matched.canonical_name,
            score: matched.score,
          }
        : null,
      per_100g: per100g,
      computed: {
        kcal: per100g.kcal * scale,
        protein_g: per100g.protein_g * scale,
        carb_g: per100g.carb_g * scale,
        fat_g: per100g.fat_g * scale,
      },
    });
  }

  // 12. Totais + confidence average
  const totals = enriched.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.computed.kcal,
      protein_g: acc.protein_g + it.computed.protein_g,
      carb_g: acc.carb_g + it.computed.carb_g,
      fat_g: acc.fat_g + it.computed.fat_g,
    }),
    { kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 },
  );

  const confAvg =
    enriched.length === 0
      ? 0
      : enriched.reduce((sum, it) => sum + confidenceToNumber(it.confidence), 0) /
        enriched.length;

  // 13. Audit log
  await admin.from("apex_audit").insert({
    profile_id: profile.id,
    scope: "vision",
    tool_name: "vision_scan",
    tool_input: {
      items_count: enriched.length,
      matched_count: enriched.filter((it) => it.matched !== null).length,
      confidence_avg: confAvg,
      inference_ms: inferenceMs,
      total_kcal: totals.kcal,
    },
    success: true,
  });

  const response: VisionScanResponse = {
    items: enriched,
    meal_slot_guess: parsed.data.meal_slot_guess,
    notes: parsed.data.notes,
    totals,
    image_path: imagePath,
    image_hash: imageHash,
    inference_ms: inferenceMs,
    confidence_avg: confAvg,
  };

  return NextResponse.json(response);
}
