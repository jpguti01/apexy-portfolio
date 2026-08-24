import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const DIRECT_MODEL = process.env.APEX_MODEL ?? "claude-sonnet-4-6";
const DIRECT_FALLBACK_MODEL = process.env.APEX_FALLBACK_MODEL ?? "claude-sonnet-4-5";

function toGatewayModel(model: string): string {
  return model.startsWith("anthropic/") ? model : `anthropic/${model}`;
}

function providerStatus(err: unknown): number | undefined {
  return typeof err === "object" && err !== null && "status" in err
    ? Number((err as { status?: unknown }).status)
    : undefined;
}

function providerMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null && "error" in err) {
    const nested = (err as { error?: { message?: unknown } }).error?.message;
    if (typeof nested === "string") return nested;
  }
  return String(err);
}

function safeFailure(err: unknown) {
  const status = providerStatus(err);
  const msg = providerMessage(err).toLowerCase();
  let reason = "provider_error";
  if (status === 401) reason = "auth_error";
  else if (status === 403) reason = "permission_error";
  else if (status === 429 || msg.includes("rate limit")) reason = "rate_limited";
  else if (msg.includes("credit") || msg.includes("billing")) reason = "billing_error";
  else if (msg.includes("model") || msg.includes("not found")) reason = "model_error";
  else if (status && status >= 500) reason = "provider_unstable";
  return { reason, status: status ?? null };
}

async function probe(client: Anthropic, model: string) {
  const started = Date.now();
  const message = await client.messages.create({
    model,
    max_tokens: 8,
    temperature: 0,
    messages: [{ role: "user", content: "Reply with only: ok" }],
  });
  return {
    ok: true,
    model,
    latency_ms: Date.now() - started,
    stop_reason: message.stop_reason,
  };
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const attempts: Array<{ provider: "gateway" | "direct"; model: string; client: Anthropic }> = [];
  if (process.env.AI_GATEWAY_API_KEY) {
    const gateway = new Anthropic({
      baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
      apiKey: process.env.AI_GATEWAY_API_KEY,
    });
    attempts.push({ provider: "gateway", model: toGatewayModel(DIRECT_MODEL), client: gateway });
    if (DIRECT_FALLBACK_MODEL !== DIRECT_MODEL) {
      attempts.push({ provider: "gateway", model: toGatewayModel(DIRECT_FALLBACK_MODEL), client: gateway });
    }
  }
  if (process.env.ANTHROPIC_API_KEY) {
    const direct = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    attempts.push({ provider: "direct", model: DIRECT_MODEL, client: direct });
    if (DIRECT_FALLBACK_MODEL !== DIRECT_MODEL) {
      attempts.push({ provider: "direct", model: DIRECT_FALLBACK_MODEL, client: direct });
    }
  }

  if (attempts.length === 0) {
    return NextResponse.json({ ok: false, reason: "missing_provider_env" }, { status: 503 });
  }

  const failures: Array<{ provider: string; model: string; reason: string; status: number | null }> = [];
  for (const attempt of attempts) {
    try {
      const result = await probe(attempt.client, attempt.model);
      return NextResponse.json({
        ...result,
        provider: attempt.provider,
        checked_at: new Date().toISOString(),
        failures,
      });
    } catch (err) {
      const failure = safeFailure(err);
      failures.push({ provider: attempt.provider, model: attempt.model, ...failure });
    }
  }

  return NextResponse.json(
    { ok: false, checked_at: new Date().toISOString(), failures },
    { status: 503 },
  );
}
