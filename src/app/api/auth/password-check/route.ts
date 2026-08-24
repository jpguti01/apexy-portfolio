import { NextResponse } from "next/server";
import { z } from "zod";
import { checkPasswordPolicy } from "@/lib/security/password-policy";
import { consumeApiRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

const Body = z.object({ password: z.string().max(256) });

export async function POST(request: Request) {
  const rateLimit = await consumeApiRateLimit(request, {
    scope: "password-check",
    limit: 20,
    windowSeconds: 15 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_body" }, { status: 400 });

  const result = await checkPasswordPolicy(parsed.data.password);
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}
