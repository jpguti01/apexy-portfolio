import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { earnTokensWithClient } from "@/lib/tokens";
import { verifySharedSecret } from "@/lib/security/signed-integration";

// This endpoint is called by n8n after the Nutri agent processes a WhatsApp message.
// It handles two operations:
//   1. checkin — save daily check-in data (weight, sleep, mood, trained)
//   2. message — save a chat message to chat_histories

interface CheckinPayload {
  action: "checkin";
  phone: string;
  date?: string; // ISO date YYYY-MM-DD, defaults to today
  weight_kg?: number;
  sleep_hours?: number;
  trained?: boolean;
  mood?: number; // 1-5
}

interface MessagePayload {
  action: "message";
  phone: string;
  role: "user" | "assistant";
  content: string;
}

type Payload = CheckinPayload | MessagePayload;

const WEBHOOK_SECRET = process.env.WHATSAPP_WEBHOOK_SECRET;

export async function POST(request: NextRequest) {
  if (!WEBHOOK_SECRET) {
    console.error("[whatsapp-webhook] WHATSAPP_WEBHOOK_SECRET not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }
  if (!verifySharedSecret(request.headers.get("x-webhook-secret"), WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Payload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.phone || !body.action) {
    return NextResponse.json({ error: "Missing phone or action" }, { status: 400 });
  }

  const supabase = createAdminClient();

  // Resolve patient_id from phone number (stored in profiles)
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("phone", body.phone)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Patient not found for this phone" }, { status: 404 });
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier")
    .eq("profile_id", profile.id)
    .single();

  if (!patient) {
    return NextResponse.json({ error: "Patient record not found" }, { status: 404 });
  }

  if (body.action === "checkin") {
    const today = new Date().toISOString().split("T")[0];
    const date = body.date ?? today;

    const { error } = await supabase
      .from("daily_checkins")
      .upsert(
        {
          patient_id: patient.id,
          date,
          source: "whatsapp",
          ...(body.weight_kg != null ? { weight_kg: body.weight_kg } : {}),
          ...(body.sleep_hours != null ? { sleep_hours: body.sleep_hours } : {}),
          ...(body.trained != null ? { trained: body.trained } : {}),
          ...(body.mood != null ? { mood: body.mood } : {}),
        },
        { onConflict: "patient_id,date" }
      );

    if (error) {
      console.error("[whatsapp-webhook] checkin upsert error", error);
      return NextResponse.json({ error: "Failed to save checkin" }, { status: 500 });
    }

    // Token de check-in — só credita se peso foi registrado nesta linha.
    // daily_cap=1 protege contra duplicidade no mesmo dia. Best-effort.
    if (body.weight_kg != null) {
      try {
        const { data: row } = await supabase
          .from("daily_checkins")
          .select("id")
          .eq("patient_id", patient.id)
          .eq("date", date)
          .maybeSingle();
        await earnTokensWithClient(supabase, patient.id, "checkin", {
          sourceKind: "achievement",
          sourceId: row?.id ?? undefined,
        });
      } catch (err) {
        console.warn("[whatsapp-webhook] checkin token earn failed", err);
      }
    }

    // Apex Coach proativo — reage a mood baixo. Best-effort, não quebra check-in.
    if (typeof body.mood === "number" && body.mood <= 2) {
      try {
        const { dispatchBadCheckinReaction } = await import("@/lib/apex-proactive/actions");
        // Webhook nao tem sessao auth, entao puxamos o tier direto do patient
        // (getCurrentTier usa auth.getUser()).
        const tier = ((patient as { subscription_tier?: string }).subscription_tier ?? "free") as
          | "free"
          | "pro"
          | "master";
        await dispatchBadCheckinReaction(supabase, {
          patientId: patient.id,
          profileName: profile.name ?? "voce",
          tier,
          mood: body.mood,
          sleepHours: body.sleep_hours ?? null,
          trained: body.trained ?? null,
        });
      } catch (err) {
        console.error("[apex-proativo] bad_checkin_reaction (whatsapp) falhou", err);
        // do not break check-in flow on hook failure
      }
    }

    return NextResponse.json({ ok: true, action: "checkin", date });
  }

  if (body.action === "message") {
    const { error } = await supabase.from("chat_histories").insert({
      patient_id: patient.id,
      role: body.role,
      content: body.content,
    });

    if (error) {
      console.error("[whatsapp-webhook] message insert error", error);
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, action: "message" });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
