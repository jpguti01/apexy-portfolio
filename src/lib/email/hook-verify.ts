import 'server-only';
import { Webhook } from 'standardwebhooks';

/**
 * Aceita 3 formatos de secret:
 * - `v1,whsec_<base64>` (Supabase dashboard copia assim)
 * - `whsec_<base64>`    (Resend e alguns provedores)
 * - `<bare base64>`     (env var manualmente saneado)
 */
function normalizeSecret(raw: string): string {
  if (raw.startsWith('v1,whsec_')) return raw.slice('v1,whsec_'.length);
  if (raw.startsWith('whsec_')) return raw.slice('whsec_'.length);
  if (raw.startsWith('v1,')) return raw.slice('v1,'.length);
  return raw;
}

export function verifySupabaseAuthHook(
  rawBody: string,
  headers: Record<string, string>,
): unknown {
  const fullSecret = process.env.SUPABASE_AUTH_HOOK_SECRET;
  if (!fullSecret) throw new Error('SUPABASE_AUTH_HOOK_SECRET missing');
  const wh = new Webhook(normalizeSecret(fullSecret));
  return wh.verify(rawBody, headers);
}
