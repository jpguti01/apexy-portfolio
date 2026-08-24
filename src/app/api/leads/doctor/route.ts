import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { consumeApiRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * POST /api/leads/doctor — captura de lead de profissional (B2B funnel).
 *
 * Vem do form em /para-profissionais. Salva no doctor_leads + dispara
 * email de boas-vindas via Resend.
 *
 * Anti-spam: rate limit atomico por IP anonimizado + deduplicacao de email.
 */

export const runtime = "nodejs";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.APEX_FROM_PRODUCT ?? "Apex <apex@apexy.app>";

type LeadBody = {
  name: string;
  email: string;
  whatsapp?: string;
  specialty: string;
  council_number?: string;
  instagram?: string;
  current_clients_per_month?: number;
  why_apexy?: string;
  source?: string;
  intent?: string;
  lead_magnet?: string;
  calculator_estimate?: CalculatorEstimate;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer_url?: string;
};

type CalculatorEstimate = {
  clients?: number;
  monthly_fee?: number;
  retention_lift?: number;
  hours_saved?: number;
  hourly_value?: number;
  retained_revenue?: number;
  admin_value?: number;
  monthly_impact?: number;
  annual_impact?: number;
  currency?: string;
};

const VALID_SPECIALTIES = [
  "nutricionista",
  "personal_trainer",
  "medico",
  "psicologo",
  "fisioterapeuta",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const rateLimit = await consumeApiRateLimit(req, {
    scope: "doctor-lead",
    limit: 5,
    windowSeconds: 60 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  let body: LeadBody;
  try {
    body = (await req.json()) as LeadBody;
  } catch {
    return NextResponse.json({ error: "Body invalido" }, { status: 400 });
  }

  // Validacao basica
  if (!body.name || body.name.trim().length < 2) {
    return NextResponse.json({ error: "Nome obrigatorio" }, { status: 400 });
  }
  if (!body.email || !EMAIL_REGEX.test(body.email)) {
    return NextResponse.json({ error: "Email invalido" }, { status: 400 });
  }
  if (!body.specialty || !VALID_SPECIALTIES.includes(body.specialty)) {
    return NextResponse.json({ error: "Especialidade invalida" }, { status: 400 });
  }

  const sb = createAdminClient();
  const source = safeString(body.source, 80) ?? "para-profissionais-form";
  const leadContext = buildLeadContext(body);
  const whyApexy =
    [safeString(body.why_apexy, 900), leadContext].filter(Boolean).join("\n\n") || null;

  // Anti-spam basico: rejeita se mesmo email criou lead nas ultimas 24h
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: existing } = await sb
    .from("doctor_leads")
    .select("id")
    .eq("email", body.email.toLowerCase())
    .gte("created_at", dayAgo)
    .maybeSingle();

  if (existing) {
    // Nao revelamos que ja existe (evita email enumeration)
    return NextResponse.json({ success: true, alreadySubmitted: true });
  }

  // Insert
  const { data: lead, error } = await sb
    .from("doctor_leads")
    .insert({
      name: body.name.trim(),
      email: body.email.toLowerCase().trim(),
      whatsapp: body.whatsapp?.trim() || null,
      specialty: body.specialty,
      council_number: body.council_number?.trim() || null,
      instagram: body.instagram?.trim() || null,
      current_clients_per_month: body.current_clients_per_month ?? null,
      why_apexy: whyApexy,
      source,
      utm_source: body.utm_source ?? null,
      utm_medium: body.utm_medium ?? null,
      utm_campaign: body.utm_campaign ?? null,
      referrer_url: body.referrer_url ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error("[leads/doctor] insert failed:", error);
    return NextResponse.json({ error: "Erro ao salvar" }, { status: 500 });
  }

  // Welcome email (best-effort — nao falha se Resend down)
  if (RESEND_API_KEY) {
    try {
      const resend = new Resend(RESEND_API_KEY);
      const specialtyLabel = SPECIALTY_LABEL[body.specialty] ?? "Profissional";
      await resend.emails.send({
        from: FROM_EMAIL,
        to: body.email,
        subject: `${body.name.split(" ")[0]}, recebemos seu interesse na Apexy`,
        html: welcomeEmailHtml(body.name, specialtyLabel),
      });
    } catch (err) {
      console.warn("[leads/doctor] welcome email failed:", err);
    }
  }

  return NextResponse.json({ success: true, leadId: lead.id });
}

function safeString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function buildLeadContext(body: LeadBody): string | null {
  const lines: string[] = [];
  const source = safeString(body.source, 80);
  const intent = safeString(body.intent, 80);
  const leadMagnet = safeString(body.lead_magnet, 80);

  if (source) lines.push(`Source: ${source}`);
  if (intent) lines.push(`Intent: ${intent}`);
  if (leadMagnet) lines.push(`Lead magnet: ${leadMagnet}`);

  const estimate = body.calculator_estimate;
  if (estimate && typeof estimate === "object") {
    const fields = [
      ["Clients", estimate.clients],
      ["Monthly fee", estimate.monthly_fee],
      ["Retention lift", estimate.retention_lift],
      ["Hours saved", estimate.hours_saved],
      ["Hourly value", estimate.hourly_value],
      ["Retained revenue", estimate.retained_revenue],
      ["Admin value", estimate.admin_value],
      ["Monthly impact", estimate.monthly_impact],
      ["Annual impact", estimate.annual_impact],
    ] as const;

    const formattedEstimate = fields.flatMap(([label, value]) => {
      if (typeof value !== "number" || !Number.isFinite(value)) return [];
      return `${label}: ${Math.round(value)}`;
    });

    const currency = safeString(estimate.currency, 12);
    if (currency) formattedEstimate.push(`Currency: ${currency}`);

    if (formattedEstimate.length > 0) {
      lines.push("Calculator estimate:");
      lines.push(...formattedEstimate.map((line) => `- ${line}`));
    }
  }

  return lines.length > 0 ? lines.join("\n") : null;
}

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: "Nutricionista",
  personal_trainer: "Personal Trainer",
  medico: "Médico",
  psicologo: "Psicólogo",
  fisioterapeuta: "Fisioterapeuta",
};

function welcomeEmailHtml(name: string, specialtyLabel: string): string {
  const firstName = name.split(" ")[0];
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Bem-vindo à Apexy</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#1a1a1f;color:#f4f1ea;margin:0;padding:40px 20px;">
  <div style="max-width:560px;margin:0 auto;background:#23232a;border-radius:16px;padding:40px 32px;">
    <div style="font-size:28px;font-weight:800;color:#d4f56a;letter-spacing:-0.02em;margin-bottom:8px;">Apexy</div>
    <div style="font-size:11px;letter-spacing:0.32em;text-transform:uppercase;color:rgba(244,241,234,0.55);margin-bottom:32px;">Performance · Saúde · Nutrição</div>

    <h1 style="font-size:24px;font-weight:700;margin:0 0 16px;color:#f4f1ea;">Olá, ${firstName}!</h1>

    <p style="font-size:16px;line-height:1.6;color:rgba(244,241,234,0.85);margin:0 0 16px;">
      Recebemos seu interesse em entrar na Apexy como <strong style="color:#d4f56a;">${specialtyLabel}</strong>. Nossa equipe vai analisar seu perfil e entrar em contato em até 2 dias úteis.
    </p>

    <p style="font-size:16px;line-height:1.6;color:rgba(244,241,234,0.85);margin:0 0 24px;">
      Enquanto isso, vale a pena dar uma olhada em <strong>como funciona pra profissionais:</strong>
    </p>

    <a href="https://apexy.app/para-profissionais"
       style="display:inline-block;background:#d4f56a;color:#0a1400;font-weight:600;padding:14px 28px;border-radius:999px;text-decoration:none;font-size:15px;margin-bottom:24px;">
      Conhecer a Apexy →
    </a>

    <div style="border-top:1px solid rgba(244,241,234,0.1);margin:32px 0;"></div>

    <p style="font-size:14px;line-height:1.6;color:rgba(244,241,234,0.6);margin:0 0 12px;">
      <strong>O que vamos avaliar:</strong>
    </p>
    <ul style="font-size:14px;line-height:1.7;color:rgba(244,241,234,0.7);padding-left:20px;margin:0 0 24px;">
      <li>Registro ativo no conselho (CRN/CREF/CRM)</li>
      <li>Experiência mínima na área (~1 ano)</li>
      <li>Comprometimento com atendimento contínuo</li>
    </ul>

    <p style="font-size:14px;line-height:1.6;color:rgba(244,241,234,0.6);margin:0;">
      Qualquer dúvida, responde esse email ou chama no WhatsApp:
      <span style="color:#d4f56a;">canal configurado no app</span>
    </p>

    <div style="margin-top:40px;padding-top:24px;border-top:1px solid rgba(244,241,234,0.1);font-size:11px;color:rgba(244,241,234,0.4);letter-spacing:0.16em;text-transform:uppercase;">
      Apexy Performance · apexy.app
    </div>
  </div>
</body>
</html>`;
}
