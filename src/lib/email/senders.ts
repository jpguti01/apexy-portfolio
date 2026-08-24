import 'server-only';
import { Resend } from 'resend';
import { getEmailEnv, type EmailEnv } from './env';
import type { EmailCategory } from './tokens';

let resendClient: Resend | null = null;

export function getResend(): Resend {
  if (resendClient) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY missing');
  resendClient = new Resend(apiKey);
  return resendClient;
}

export function fromAddressFor(category: EmailCategory): string {
  const env: EmailEnv = getEmailEnv();
  if (category === 'auth') return env.fromSecurity;
  if (category === 'marketing') return env.fromMarketing;
  return env.fromProduct;
}
