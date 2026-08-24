// Apex Whisper v1 — endpoint pra cliente reportar eventos pós-geração
// (played, skipped, error). Atualiza whisper_utterances_log + audit log.
//
// Spec: docs/superpowers/specs/2026-05-29-apex-whisper-v1-design.md

import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { WhisperLogRequestSchema } from "@/lib/whisper/api-schemas";
import type { WhisperLogRequest } from "@/lib/whisper/api-schemas";
import { updateUtteranceLog } from "@/lib/whisper/whisper-db";

export const maxDuration = 10;
export const runtime = "nodejs";

export async function POST(req: Request): Promise<NextResponse> {
  // 1. Auth
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 2. Profile (precisa do profile.id pra filtro de defesa adicional)
  const { data: profile } = await sb
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  // 3. Body validation
  let body: WhisperLogRequest;
  try {
    body = WhisperLogRequestSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_body", detail: String(err).slice(0, 500) },
      { status: 400 },
    );
  }

  // 4. Map event → patch
  const patch: { played_at?: string; skipped?: boolean; error_message?: string } = {};
  switch (body.event) {
    case "played":
      patch.played_at = new Date().toISOString();
      break;
    case "skipped":
      patch.skipped = true;
      break;
    case "error":
      patch.error_message = body.error_message ?? "client_reported_error";
      break;
  }

  // 5. Update
  const { error } = await updateUtteranceLog(body.log_id, profile.id, patch);
  if (error) {
    return NextResponse.json(
      { error: "log_update_failed", detail: error.slice(0, 200) },
      { status: 500 },
    );
  }

  // 6. Audit (best-effort)
  const admin = createAdminClient();
  await admin.from("apex_audit").insert({
    profile_id: profile.id,
    scope: "whisper",
    tool_name: `whisper_${body.event}`,
    tool_input: { log_id: body.log_id },
    success: true,
  });

  return NextResponse.json({ ok: true });
}
