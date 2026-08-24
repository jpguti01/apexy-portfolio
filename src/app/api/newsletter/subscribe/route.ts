import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { consumeApiRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * POST /api/newsletter/subscribe — captura email pra newsletter Apexy.
 *
 * Usado pelo <NewsletterSignup> em blog, /sobre e outros pontos de
 * captura. Salva em newsletter_subscribers + envia welcome com lead
 * magnet (se aplicavel).
 *
 * Duplo opt-in: por enquanto skipamos (single opt-in) pra reduzir
 * abandono. Migrar pra double opt-in quando tivermos +1k subscribers
 * (LGPD compliance recomenda mas nao exige).
 */

export const runtime = "nodejs";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.APEX_FROM_MARKETING ?? "Apexy <novidades@send.apexy.app>";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SubscribeBody = {
  email: string;
  name?: string;
  source?: string; // 'blog-post', 'sobre-cta', 'lead-magnet-guide', etc
  lead_magnet?: string; // identifier do PDF/guide se aplicavel
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer_url?: string;
};

export async function POST(req: Request) {
  const rateLimit = await consumeApiRateLimit(req, {
    scope: "newsletter-subscribe",
    limit: 8,
    windowSeconds: 60 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  let body: SubscribeBody;
  try {
    body = (await req.json()) as SubscribeBody;
  } catch {
    return NextResponse.json({ error: "Body invalido" }, { status: 400 });
  }

  if (!body.email || !EMAIL_REGEX.test(body.email)) {
    return NextResponse.json({ error: "Email invalido" }, { status: 400 });
  }

  const email = body.email.toLowerCase().trim();
  const sb = createAdminClient();

  // Upsert — se ja existe e esta "unsubscribed", reativa
  const { data: existing } = await sb
    .from("newsletter_subscribers")
    .select("id, status")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    if (existing.status === "active") {
      // Ja inscrito — silenciosamente retorna success (UX neutro)
      return NextResponse.json({ success: true, alreadySubscribed: true });
    }
    // Reativa
    await sb
      .from("newsletter_subscribers")
      .update({
        status: "active",
        unsubscribed_at: null,
        confirmed_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
  } else {
    const { error } = await sb
      .from("newsletter_subscribers")
      .insert({
        email,
        name: body.name?.trim() || null,
        status: "active",
        source: body.source ?? null,
        lead_magnet: body.lead_magnet ?? null,
        utm_source: body.utm_source ?? null,
        utm_medium: body.utm_medium ?? null,
        utm_campaign: body.utm_campaign ?? null,
        referrer_url: body.referrer_url ?? null,
        confirmed_at: new Date().toISOString(),
      });

    if (error) {
      console.error("[newsletter/subscribe] insert failed:", error);
      return NextResponse.json({ error: "Erro ao inscrever" }, { status: 500 });
    }
  }

  // Welcome email (best-effort)
  if (RESEND_API_KEY) {
    try {
      const resend = new Resend(RESEND_API_KEY);
      const firstName = body.name?.split(" ")[0] ?? null;
      const isLeadMagnet = Boolean(body.lead_magnet);
      await resend.emails.send({
        from: FROM_EMAIL,
        to: email,
        subject: isLeadMagnet
          ? "Seu guia Apexy chegou"
          : "Bem-vindo à newsletter Apexy",
        html: welcomeEmailHtml(firstName, body.lead_magnet),
      });
    } catch (err) {
      console.warn("[newsletter/subscribe] welcome email failed:", err);
    }
  }

  return NextResponse.json({ success: true });
}

function welcomeEmailHtml(firstName: string | null, leadMagnet?: string): string {
  const greeting = firstName ? `Olá, ${firstName}!` : "Olá!";
  const isLeadMagnet = Boolean(leadMagnet);

  const magnetSection = isLeadMagnet
    ? `
      <h2 style="font-size:22px;font-weight:700;margin:0 0 16px;color:#f4f1ea;">${greeting}</h2>
      <p style="font-size:16px;line-height:1.6;color:rgba(244,241,234,0.85);margin:0 0 24px;">
        Obrigado por se inscrever na newsletter Apexy. Como prometido, aqui está seu guia:
      </p>
      <a href="https://apexy.app/guides/${leadMagnet}.pdf"
         style="display:inline-block;background:#d4f56a;color:#0a1400;font-weight:600;padding:14px 28px;border-radius:999px;text-decoration:none;font-size:15px;margin-bottom:24px;">
        Baixar o guia (PDF) →
      </a>
    `
    : `
      <h2 style="font-size:22px;font-weight:700;margin:0 0 16px;color:#f4f1ea;">${greeting}</h2>
      <p style="font-size:16px;line-height:1.6;color:rgba(244,241,234,0.85);margin:0 0 24px;">
        Você acaba de se inscrever na newsletter da Apexy. Bem-vindo.
      </p>
    `;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Newsletter Apexy</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#1a1a1f;color:#f4f1ea;margin:0;padding:40px 20px;">
  <div style="max-width:560px;margin:0 auto;background:#23232a;border-radius:16px;padding:40px 32px;">
    <div style="font-size:28px;font-weight:800;color:#d4f56a;letter-spacing:-0.02em;margin-bottom:8px;">Apexy</div>
    <div style="font-size:11px;letter-spacing:0.32em;text-transform:uppercase;color:rgba(244,241,234,0.55);margin-bottom:32px;">Performance · Saúde · Nutrição</div>

    ${magnetSection}

    <div style="border-top:1px solid rgba(244,241,234,0.1);margin:32px 0;"></div>

    <p style="font-size:14px;line-height:1.6;color:rgba(244,241,234,0.7);margin:0 0 12px;">
      <strong>O que esperar:</strong>
    </p>
    <ul style="font-size:14px;line-height:1.7;color:rgba(244,241,234,0.7);padding-left:20px;margin:0 0 24px;">
      <li>1 email por semana com conteúdo prático sobre saúde, treino e nutrição</li>
      <li>Sem spam, sem venda agressiva</li>
      <li>Conteúdo exclusivo de profissionais Apexy verificados</li>
      <li>Cancele a qualquer momento com 1 clique</li>
    </ul>

    <p style="font-size:14px;line-height:1.6;color:rgba(244,241,234,0.6);margin:0;">
      Dúvidas? Responda esse email ou chama no WhatsApp:
      <span style="color:#d4f56a;">canal configurado no app</span>
    </p>

    <div style="margin-top:40px;padding-top:24px;border-top:1px solid rgba(244,241,234,0.1);font-size:11px;color:rgba(244,241,234,0.4);letter-spacing:0.16em;text-transform:uppercase;">
      Apexy Performance · apexy.app
    </div>
  </div>
</body>
</html>`;
}
