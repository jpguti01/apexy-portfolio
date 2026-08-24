import 'server-only';
import { NextResponse, after } from 'next/server';
import { verifySupabaseAuthHook } from '@/lib/email/hook-verify';
import {
  renderAuthEmail,
  type AuthEmailType,
  type AuthEmailInput,
} from '@/lib/email/auth-dispatcher';
import { getResend, fromAddressFor } from '@/lib/email/senders';
import { createAdminClient } from '@/lib/supabase/server';
import { resolveAuthRedirectPath } from '@/lib/auth/redirect-path';

interface SupabaseAuthHookPayload {
  user: {
    id: string;
    email: string;
    user_metadata?: Record<string, unknown> | null;
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type:
      | 'signup'
      | 'recovery'
      | 'magiclink'
      | 'email_change_current'
      | 'email_change_new'
      | 'invite'
      | 'reauthentication';
    site_url: string;
    token_new?: string;
    token_hash_new?: string;
  };
}

const SUPABASE_TO_LOCAL: Record<
  SupabaseAuthHookPayload['email_data']['email_action_type'],
  AuthEmailType
> = {
  signup: 'signup',
  recovery: 'recovery',
  magiclink: 'magiclink',
  email_change_current: 'email_change',
  email_change_new: 'email_change',
  invite: 'invite',
  reauthentication: 'reauthentication',
};

const AUTH_BASE_ENV_KEYS = [
  'APEX_BASE_URL',
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_APP_URL',
] as const;

function normalizeBaseUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim().replace(/^['"]|['"]$/g, '');
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

function isSupabaseAuthApiUrl(raw: string | null | undefined): boolean {
  try {
    const url = new URL(raw ?? '');
    return url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/auth/v1');
  } catch {
    return false;
  }
}

function resolveAuthEmailBaseUrl(p: SupabaseAuthHookPayload): string {
  for (const key of AUTH_BASE_ENV_KEYS) {
    const base = normalizeBaseUrl(process.env[key]);
    if (base) return base;
  }

  const redirectBase = normalizeBaseUrl(p.email_data.redirect_to);
  if (redirectBase && !isSupabaseAuthApiUrl(p.email_data.redirect_to)) return redirectBase;

  const siteBase = normalizeBaseUrl(p.email_data.site_url);
  if (siteBase && !isSupabaseAuthApiUrl(p.email_data.site_url)) return siteBase;

  throw new Error('Missing valid application base URL for auth email');
}

function buildActionUrl(p: SupabaseAuthHookPayload): string {
  const base = resolveAuthEmailBaseUrl(p);
  const rawType = p.email_data.email_action_type;
  // Supabase auth/confirm aceita só tipos canônicos (signup, recovery, magiclink,
  // email_change, invite, reauthentication) — colapsar email_change_current/_new pra email_change.
  const canonicalType: 'signup' | 'recovery' | 'magiclink' | 'email_change' | 'invite' | 'reauthentication' =
    rawType === 'email_change_current' || rawType === 'email_change_new' ? 'email_change' : rawType;
  // No fluxo email_change_new, o token correto é token_hash_new (Supabase emite os 2).
  const tokenHash =
    rawType === 'email_change_new' && p.email_data.token_hash_new
      ? p.email_data.token_hash_new
      : p.email_data.token_hash;
  const next = resolveAuthRedirectPath(p.email_data.redirect_to, base);
  const params = new URLSearchParams({
    token_hash: tokenHash,
    type: canonicalType,
    next,
  });
  return `${base}/auth/confirm?${params.toString()}`;
}

function buildAuthInput(p: SupabaseAuthHookPayload): AuthEmailInput {
  const type = SUPABASE_TO_LOCAL[p.email_data.email_action_type];
  const actionUrl = buildActionUrl(p);
  const meta = (p.user.user_metadata ?? {}) as Record<string, string | undefined>;

  switch (type) {
    case 'signup':
      return {
        type: 'signup',
        to: p.user.email,
        name: meta.name ?? meta.full_name ?? null,
        actionUrl,
      };
    case 'recovery':
      return { type: 'recovery', to: p.user.email, actionUrl };
    case 'magiclink':
      return { type: 'magiclink', to: p.user.email, actionUrl };
    case 'email_change': {
      const isCurrent = p.email_data.email_action_type === 'email_change_current';
      const oldEmail = isCurrent ? p.user.email : meta.previous_email ?? p.user.email;
      const newEmail = isCurrent ? meta.email_to ?? p.user.email : p.user.email;
      return {
        type: 'email_change',
        to: p.user.email,
        oldEmail,
        newEmail,
        actionUrl,
        isNewAddress: !isCurrent,
      };
    }
    case 'invite': {
      const inviterName = meta.inviter_name ?? 'Equipe Apexy';
      const inviterInitials =
        inviterName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((s) => s[0]?.toUpperCase() ?? '')
          .join('') || 'A';
      const roleLabel = meta.role_label ?? 'profissional';
      return {
        type: 'invite',
        to: p.user.email,
        inviterName,
        inviterInitials,
        roleLabel,
        actionUrl,
      };
    }
    case 'reauthentication':
      return { type: 'reauthentication', to: p.user.email, actionUrl };
  }
}

async function logEvent(args: {
  resendId: string;
  template: string;
  to: string;
  userId: string | null;
  subject: string;
}) {
  try {
    const supabase = createAdminClient();
    await supabase.from('email_events').insert({
      resend_id: args.resendId,
      event_type: 'sent',
      email_template: args.template,
      email_category: 'auth',
      to_email: args.to,
      to_user_id: args.userId,
      subject: args.subject,
    });
  } catch (err) {
    console.error('[auth-email] log failed', err);
  }
}

export async function POST(req: Request): Promise<Response> {
  const rawBody = await req.text();
  const headers = {
    'webhook-id': req.headers.get('webhook-id') ?? '',
    'webhook-timestamp': req.headers.get('webhook-timestamp') ?? '',
    'webhook-signature': req.headers.get('webhook-signature') ?? '',
  };

  let payload: SupabaseAuthHookPayload;
  try {
    payload = verifySupabaseAuthHook(rawBody, headers) as SupabaseAuthHookPayload;
  } catch (err) {
    console.warn('[auth-email] HMAC verification failed', err);
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  const input = buildAuthInput(payload);
  const rendered = await renderAuthEmail(input);
  const from = fromAddressFor('auth');
  const toEmail = payload.user.email;
  const userId = payload.user.id ?? null;
  const template = `auth.${payload.email_data.email_action_type}`;
  const subject = rendered.subject;

  // Dispara o envio + log em background. Supabase recebe 200 em ~50ms,
  // não fica esperando Resend (500-1500ms) — UX percebida muito mais rápida.
  // Falha de envio é logada em admin_alerts via webhook do Resend.
  after(async () => {
    try {
      const resend = getResend();
      const result = await resend.emails.send({
        from,
        to: toEmail,
        subject,
        html: rendered.html,
        text: rendered.text,
      });
      if (result.error) {
        console.error('[auth-email] resend error', result.error);
        return;
      }
      await logEvent({
        resendId: result.data?.id ?? '',
        template,
        to: toEmail,
        userId,
        subject,
      });
    } catch (err) {
      console.error('[auth-email] background send failed', err);
    }
  });

  return NextResponse.json({ ok: true });
}
