import "server-only";

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export type ApiRateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  unavailable?: boolean;
};

type RateLimitOptions = {
  scope: string;
  limit: number;
  windowSeconds: number;
  failClosed?: boolean;
};

function requestFingerprint(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";
  const salt =
    process.env.RATE_LIMIT_SALT ||
    process.env.SIGNUP_IP_SALT ||
    process.env.CRON_SECRET ||
    "apexy-api-rate-limit-v1";

  return createHash("sha256")
    .update(`${salt}\u0000${ip}\u0000${userAgent}`)
    .digest("hex");
}

export async function consumeApiRateLimit(
  request: Request,
  options: RateLimitOptions,
): Promise<ApiRateLimitResult> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_api_rate_limit", {
      p_scope: options.scope,
      p_fingerprint_hash: requestFingerprint(request),
      p_limit: options.limit,
      p_window_seconds: options.windowSeconds,
    });

    if (error) throw error;
    const row = data?.[0];
    if (!row) throw new Error("Rate-limit RPC returned no result");

    return {
      allowed: row.allowed,
      remaining: row.remaining,
      retryAfterSeconds: row.retry_after_seconds,
    };
  } catch (error) {
    console.error("[rate-limit] counter unavailable", {
      scope: options.scope,
      error,
    });
    return {
      allowed: !options.failClosed,
      remaining: 0,
      retryAfterSeconds: 60,
      unavailable: true,
    };
  }
}

export function rateLimitResponse(result: ApiRateLimitResult) {
  return NextResponse.json(
    {
      error: result.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded",
      retry_after_seconds: result.retryAfterSeconds,
    },
    {
      status: result.unavailable ? 503 : 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    },
  );
}
