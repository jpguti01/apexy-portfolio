// Apex Whisper v1 — endpoint que gera fala (texto via Claude + áudio via
// ElevenLabs) durante o treino.
//
// Spec: docs/superpowers/specs/2026-05-29-apex-whisper-v1-design.md
//
// Fluxo:
//   1. Auth check.
//   2. Profile load + whisper_enabled check.
//   3. Feature flag whisper_v1_enabled gate.
//   4. Anthropic billing breaker check.
//   5. Rate limit (200/dia/paciente).
//   6. Valida body Zod.
//   7. Monta system prompt via buildSystemPrompt.
//   8. Chama Claude Haiku 4.5 via AI Gateway → texto.
//   9. Chama ElevenLabs Flash v2 (mock se sem key) → MP3.
//  10. Insere row em whisper_utterances_log.
//  11. Audit log em apex_audit.
//  12. Retorna { text, audio_base64, voice_id, generated_ms, log_id, mock }.

import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isAnthropicBillingError,
  isBreakerOpen,
  openBreaker,
} from "@/lib/apex/_shared/billing-guard";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { getPersona } from "@/lib/whisper/personas";
import { buildSystemPrompt } from "@/lib/whisper/system-prompt";
import { synthesizeUtterance } from "@/lib/whisper/server-tts";
import { WhisperUtteranceRequestSchema } from "@/lib/whisper/api-schemas";
import type { WhisperUtteranceRequest } from "@/lib/whisper/api-schemas";
import {
  countUtterancesLast24h,
  insertUtteranceLog,
  loadWhisperProfile,
} from "@/lib/whisper/whisper-db";

export const maxDuration = 30;
export const runtime = "nodejs";

const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const MODEL = useGateway ? "anthropic/claude-haiku-4-5" : "claude-haiku-4-5";
const DAILY_LIMIT = 200;

function buildAnthropic(): Anthropic {
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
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

  // 2. Profile + whisper_enabled gate
  const profile = await loadWhisperProfile(sb, user.id);
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }
  if (!profile.whisper_enabled) {
    return NextResponse.json({ error: "whisper_disabled" }, { status: 403 });
  }

  // 3. Feature flag (rollout faseado)
  const flagOn = await isFeatureEnabled(sb, "whisper_v1_enabled", profile.id);
  if (!flagOn) {
    return NextResponse.json({ error: "feature_disabled" }, { status: 403 });
  }

  // 4. Anthropic billing breaker
  if (isBreakerOpen()) {
    return NextResponse.json(
      {
        error: "billing_breaker_open",
        message: "Coach por voz indisponível (sem crédito IA). Tente em 5 min.",
      },
      { status: 503 },
    );
  }

  // 5. Rate limit
  const dailyCount = await countUtterancesLast24h(profile.id);
  if (dailyCount >= DAILY_LIMIT) {
    return NextResponse.json(
      {
        error: "rate_limit_exceeded",
        limit: DAILY_LIMIT,
        message: `Limite diário de ${DAILY_LIMIT} falas atingido.`,
      },
      { status: 429 },
    );
  }

  // 6. Body validation
  let body: WhisperUtteranceRequest;
  try {
    body = WhisperUtteranceRequestSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_body", detail: String(err).slice(0, 500) },
      { status: 400 },
    );
  }

  // 7. Resolve persona (body override > profile default > apex fallback)
  const personaSlug =
    body.persona_slug ?? profile.whisper_persona_slug ?? "apex";
  const persona = getPersona(personaSlug);

  // 8. Build system prompt
  const systemPrompt = buildSystemPrompt({
    persona,
    patientName: profile.name ?? "atleta",
    workoutPlan:
      body.context.type === "workout_start"
        ? body.context.plan
        : {
            summary: "treino em andamento",
            totalExercises: 0,
            estimatedMin: 0,
            focusMuscles: [],
          },
    recentPRs: body.recent_prs ?? [],
    context: body.context,
  });

  // 9. Generate text via Claude Haiku
  const tStart = Date.now();
  let text: string;
  try {
    const client = buildAnthropic();
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 120,
      system: systemPrompt,
      messages: [{ role: "user", content: "Gere a fala agora." }],
    });
    text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text.trim())
      .join(" ")
      .replace(/^["'`]+|["'`]+$/g, "")
      .trim();
    if (!text) throw new Error("empty_llm_response");
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return NextResponse.json(
        {
          error: "billing_low",
          message: "Sem crédito IA. Coach por voz pausado por 5 min.",
        },
        { status: 503 },
      );
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "llm_failed", detail: msg.slice(0, 500) },
      { status: 500 },
    );
  }
  const llmMs = Date.now() - tStart;

  // 10. Synthesize (ElevenLabs ou mock)
  let tts: Awaited<ReturnType<typeof synthesizeUtterance>>;
  try {
    tts = await synthesizeUtterance({
      text,
      voice_id: persona.voice_id_elevenlabs,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // TTS falhou — registra log com error, cliente usa Web Speech fallback
    const { id: logId } = await insertUtteranceLog({
      patient_id: profile.id,
      workout_completion_id: body.workout_completion_id ?? null,
      context_type: body.context.type,
      persona_slug: personaSlug,
      text,
      voice_id: persona.voice_id_elevenlabs,
      generated_ms: llmMs,
      error_message: msg.slice(0, 1000),
    });

    return NextResponse.json({
      text,
      audio_base64: null,
      voice_id: persona.voice_id_elevenlabs,
      generated_ms: llmMs,
      log_id: logId,
      mock: false,
      use_web_speech_fallback: true,
      tts_error: msg.slice(0, 200),
    });
  }

  const generatedMs = llmMs + tts.ms;

  // 11. Insert log row
  const { id: logId, error: logErr } = await insertUtteranceLog({
    patient_id: profile.id,
    workout_completion_id: body.workout_completion_id ?? null,
    context_type: body.context.type,
    persona_slug: personaSlug,
    text,
    voice_id: persona.voice_id_elevenlabs,
    generated_ms: generatedMs,
    cache_hit: false,
  });

  if (logErr && process.env.NODE_ENV !== "production") {
    console.warn("[whisper] log insert failed:", logErr);
  }

  // 12. Audit (best-effort)
  const admin = createAdminClient();
  await admin.from("apex_audit").insert({
    profile_id: profile.id,
    scope: "whisper",
    tool_name: "whisper_utterance",
    tool_input: {
      context_type: body.context.type,
      persona_slug: personaSlug,
      mock: tts.mock,
      generated_ms: generatedMs,
    },
    success: true,
  });

  return NextResponse.json({
    text,
    audio_base64: tts.audio_base64,
    voice_id: persona.voice_id_elevenlabs,
    generated_ms: generatedMs,
    log_id: logId,
    mock: tts.mock,
    use_web_speech_fallback: tts.mock,
  });
}
