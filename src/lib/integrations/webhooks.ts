import { randomBytes, createHmac } from 'crypto';
import { createAdminClient } from '@/lib/supabase/server';
import type { WebhookEvent } from './webhook-events';
import { validateWebhookUrl } from './ssrf-guard';

// Re-exporta o catálogo de eventos pra clientes que só usam essas constants
// sem precisar puxar o módulo server inteiro.
export { WEBHOOK_EVENTS, type WebhookEvent } from './webhook-events';

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(24).toString('hex')}`;
}

export function signPayload(secret: string, body: string, timestamp: number): string {
  const signed = `${timestamp}.${body}`;
  return createHmac('sha256', secret).update(signed).digest('hex');
}

/**
 * Dispara um evento pra todas as subscriptions do doctor que estão escutando.
 * Roda fire-and-forget (não bloqueia o request principal).
 * Falhas são gravadas em webhook_deliveries pra audit.
 */
export async function emitWebhook(params: {
  doctorId: string;
  event: WebhookEvent;
  data: Record<string, unknown>;
}): Promise<void> {
  const { doctorId, event, data } = params;
  const admin = createAdminClient();

  const { data: subs } = await admin
    .from('webhook_subscriptions')
    .select('*')
    .eq('doctor_id', doctorId)
    .eq('active', true)
    .contains('events', [event]);

  if (!subs || subs.length === 0) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const payload = {
    id: crypto.randomUUID(),
    event,
    created_at: new Date().toISOString(),
    data,
  };
  const body = JSON.stringify(payload);

  await Promise.allSettled(
    subs.map(async (sub) => {
      const signature = signPayload(sub.secret, body, timestamp);
      let status: 'success' | 'failed' = 'failed';
      let httpStatus: number | null = null;
      let errorMsg: string | null = null;

      // SSRF guard inline — sub pode ter sido criada antes do guard existir,
      // ou DNS pode ter rebinded.
      const ssrfError = await validateWebhookUrl(sub.url);
      if (ssrfError) {
        await admin.from('webhook_deliveries').insert({
          subscription_id: sub.id,
          event,
          payload: payload as never,
          status: 'failed',
          http_status: null,
          error: `blocked: ${ssrfError}`,
        });
        return;
      }

      try {
        const res = await fetch(sub.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Apexy-Webhooks/1.0',
            'X-Apexy-Event': event,
            'X-Apexy-Timestamp': String(timestamp),
            'X-Apexy-Signature': `t=${timestamp},v1=${signature}`,
          },
          body,
          signal: AbortSignal.timeout(10_000),
        });
        httpStatus = res.status;
        status = res.ok ? 'success' : 'failed';
        if (!res.ok) errorMsg = `HTTP ${res.status}`;
      } catch (err) {
        errorMsg = err instanceof Error ? err.message : 'unknown';
      }

      await admin.from('webhook_deliveries').insert({
        subscription_id: sub.id,
        event,
        payload: payload as never,
        status,
        http_status: httpStatus,
        error: errorMsg,
      });

      await admin
        .from('webhook_subscriptions')
        .update({
          last_delivery_at: new Date().toISOString(),
          last_delivery_status: status,
        })
        .eq('id', sub.id);
    }),
  );
}

/**
 * Versão "depois da response" pra chamar de dentro de handlers de API
 * sem bloquear o request principal.
 *
 * IMPORTANTE: em Vercel Serverless o processo Node congela imediatamente
 * após `return Response(...)`. Um `void promise.catch(...)` sem `waitUntil`
 * é silenciosamente cortado — webhooks nunca chegam ao subscriber e o row
 * de webhook_deliveries pode não ser gravado. Usar `after()` do next/server
 * (Next.js 15+) que garante execução pós-response com runtime estendido.
 */
export function emitWebhookAsync(params: Parameters<typeof emitWebhook>[0]): void {
  void (async () => {
    try {
      const { after } = await import('next/server');
      after(
        emitWebhook(params).catch((err) => {
          console.error('[webhooks] emit failed', err);
        }),
      );
    } catch {
      // Fallback se `after` não estiver disponível (test env, ou Next muito antigo)
      void emitWebhook(params).catch((err) => {
        console.error('[webhooks] emit failed (fallback)', err);
      });
    }
  })();
}
