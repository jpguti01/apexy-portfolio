export type ShareCtx = {
  patientName: string;
  doctorName: string;
  specialty: string;
  inviteUrl: string;
};

/** Normaliza telefone BR pra formato wa.me (55 + DDD + número, só dígitos). */
function normalizePhoneToWa(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  // Remove leading zeros (Brazilian local prefix)
  const trimmed = digits.replace(/^0+/, "");
  // Se já começa com 55 (BR country code), usa direto. Senão prefixa.
  if (trimmed.startsWith("55") && trimmed.length >= 12) return trimmed;
  return `55${trimmed}`;
}

export function buildWhatsappShareUrl(args: ShareCtx & { phone: string }): string {
  const phoneWa = normalizePhoneToWa(args.phone);
  const text = `Oi ${args.patientName}! Aqui é o(a) ${args.doctorName} (${args.specialty}). Já preparei seu plano no Apexy. Crie sua conta em 30 segundos pelo link: ${args.inviteUrl}`;
  return `https://wa.me/${phoneWa}?text=${encodeURIComponent(text)}`;
}

export type EmailPayload = {
  to: string[];
  subject: string;
  html: string;
  text: string;
};

export function buildEmailPayload(
  args: ShareCtx & { to: string },
): EmailPayload {
  const subject = `${args.doctorName} preparou seu plano no Apexy`;
  const text = `Olá ${args.patientName},

${args.doctorName} (${args.specialty}) preparou seu plano nutricional e de treino no Apexy. Pra acessar, crie sua conta em 30 segundos:

${args.inviteUrl}

Se você não esperava esse email, ignore.`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="font-family:Inter,system-ui,sans-serif;background:#f5f5f5;margin:0;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;">
    <h1 style="font-size:20px;margin:0 0 16px;color:#0F1521;">Olá ${escapeHtml(args.patientName)},</h1>
    <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 24px;">
      ${escapeHtml(args.doctorName)} (${escapeHtml(args.specialty)}) preparou seu plano nutricional e de treino no Apexy. Pra acessar, é só criar sua conta:
    </p>
    <a href="${encodeURI(args.inviteUrl)}" style="display:inline-block;background:#d4f56a;color:#070B14;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:8px;">
      Ativar minha conta
    </a>
    <p style="font-size:12px;color:#94A3B8;margin:32px 0 0;">
      Se você não esperava esse email, ignore.
    </p>
  </div>
</body>
</html>`;

  return { to: [args.to], subject, html, text };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
