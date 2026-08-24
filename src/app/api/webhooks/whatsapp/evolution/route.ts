// Webhook nativo da Evolution API. Recebe `messages.upsert` brutos da
// instância apexy e persiste em chat_histories (best-effort).
//
// Auth: querystring `?secret=<secret>` validado contra EVOLUTION_WEBHOOK_SECRET
// (segredo gerado nesta sessão; configurado tanto no Vercel quanto no
// painel da instância no Cloudfy).
//
// Por que NÃO modifiquei o /api/webhooks/whatsapp existente:
// aquele endpoint espera payload já estruturado pelo n8n (action=checkin|message).
// Este aqui é o ponto de entrada bruto pra evitar acoplamento e manter
// o caminho n8n→Apex intocado pra quando o agente Nutri vier.

import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { parseEvolutionInbound, renderInboundContent } from "@/lib/whatsapp/parse-inbound";
import { verifySharedSecret } from "@/lib/security/signed-integration";

export const runtime = "nodejs";

const SECRET = process.env.EVOLUTION_WEBHOOK_SECRET;

function unauthorized(reason: string) {
  console.warn(`[evolution-webhook] unauthorized: ${reason}`);
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

export async function POST(request: NextRequest) {
  // Auth via query string (Evolution não suporta header customizado em todos os builds)
  const url = new URL(request.url);
  const provided = url.searchParams.get("secret");
  if (!SECRET) {
    // Sem env var setada, recusa tudo — evita "open relay" se webhook URL vazar
    return unauthorized("EVOLUTION_WEBHOOK_SECRET not configured");
  }
  if (!verifySharedSecret(provided, SECRET)) {
    return unauthorized("secret mismatch");
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const inbound = parseEvolutionInbound(payload);

  // Sempre 200 pra Evolution não ficar reentregando — mensagens ignoradas
  // (grupos, fromMe, sem texto/mídia) são esperadas e não são erro.
  if (!inbound) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabase = createAdminClient();

  // Lookup de profile pelo phone. Salva mesmo se não achar (orphan_phone) —
  // útil pra ver leads que mandaram mensagem antes de cadastrar.
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("phone", inbound.phone)
    .maybeSingle();

  let patientId: string | null = null;
  if (profile) {
    const { data: patient } = await supabase
      .from("patients")
      .select("id")
      .eq("profile_id", profile.id)
      .maybeSingle();
    patientId = patient?.id ?? null;
  }

  const content = renderInboundContent(inbound);

  if (patientId) {
    const { error } = await supabase.from("chat_histories").insert({
      patient_id: patientId,
      role: "user",
      content,
    });
    if (error) {
      console.error("[evolution-webhook] chat_histories insert failed", { error, messageId: inbound.messageId });
      // ainda retorna 200 — não vamos pedir Evolution pra reentregar
      return NextResponse.json({ ok: true, persisted: false, reason: "insert_failed" });
    }
    return NextResponse.json({ ok: true, persisted: true, patientId });
  }

  // Phone desconhecido — log estruturado pro caso de queremos rastrear leads
  console.info("[evolution-webhook] orphan phone (no patient match)", {
    phone: inbound.phone,
    pushName: inbound.pushName,
    text: inbound.text.slice(0, 80),
    messageId: inbound.messageId,
  });
  return NextResponse.json({ ok: true, persisted: false, reason: "no_patient" });
}
