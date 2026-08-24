export interface WhatsappArgs {
  patientId: string;
  phone: string;
  title: string;
  body: string;
}

export async function dispatchWhatsapp(args: WhatsappArgs): Promise<void> {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) throw new Error('N8N_WEBHOOK_URL missing');
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ channel: 'apex_proactive', ...args }),
  });
}

export interface EmailArgs {
  to: string;
  subject: string;
  html: string;
}

export async function dispatchEmail(args: EmailArgs): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY missing');
  // Lazy import to keep tests free of resend
  const { Resend } = await import('resend');
  const client = new Resend(apiKey);
  await client.emails.send({
    from: 'Apex <apex@apexy.app>',
    to: args.to,
    subject: args.subject,
    html: args.html,
  });
}
