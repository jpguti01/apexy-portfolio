// src/app/api/voice/parse/route.ts
//
// Recebe transcript em PT-BR, retorna intent estruturado JSON.
// Usa Claude Sonnet 4.6 com system prompt focado.

import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { VOICE_PARSER_SYSTEM_PROMPT } from "@/lib/voice/system-prompt";
import { parseVoiceIntent } from "@/lib/voice/parse-intent";
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from "@/lib/apex/_shared/billing-guard";

export const maxDuration = 30;
export const runtime = "nodejs";

const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const MODEL = useGateway ? "anthropic/claude-sonnet-4-6" : "claude-sonnet-4-6";

function buildClient(): Anthropic {
  return useGateway
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json({ error: "missing_anthropic_credentials" }, { status: 500 });
  }

  // Circuit breaker — se a Anthropic ficou sem crédito recentemente, retorna
  // 503 imediato pra UI mostrar mensagem amigável em vez de spinner infinito.
  if (isBreakerOpen()) {
    return NextResponse.json(
      { error: "billing_breaker_open", message: "Voz temporariamente indisponível (sem crédito IA). Tente em 5 min ou registre manualmente." },
      { status: 503 },
    );
  }

  const body = (await req.json().catch(() => null)) as { transcript?: string; hint_slot?: string } | null;
  const transcript = body?.transcript?.trim();
  if (!transcript) {
    return NextResponse.json({ error: "missing_transcript" }, { status: 400 });
  }
  if (transcript.length > 2000) {
    return NextResponse.json({ error: "transcript_too_long" }, { status: 413 });
  }

  // Dica de horário pra ajudar o parser inferir slot
  const now = new Date();
  const hour = now.getHours();
  const slotHint =
    hour < 11 ? "cafe" :
    hour < 15 ? "almoco" :
    hour < 18 ? "lanche" : "jantar";

  const userMsg = `Transcript: "${transcript}"

Horário atual: ${hour}h (slot provável: ${slotHint})

Retorne SOMENTE o JSON da intent classificada.`;

  try {
    const client = buildClient();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 500,
      system: VOICE_PARSER_SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMsg }],
    });

    const rawText = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const intent = parseVoiceIntent(rawText);

    return NextResponse.json({ intent, transcript });
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return NextResponse.json(
        { error: "billing_low", message: "Sem crédito IA. Voz pausada por 5 min." },
        { status: 503 },
      );
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "parse_failed", detail: msg.slice(0, 500) }, { status: 500 });
  }
}
