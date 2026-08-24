// src/lib/marketplace/apex-assistente.ts
//
// Constants + helpers pra subscription "Apex Assistente" (R$199/mês).
// Sprint 4 do marketplace fase 2 (Loja de Agentes).
//
// Estratégia: AbacatePay v2 não tem subscription nativo. Fazemos via:
//   - Primeira charge PIX no subscribe → cria doctor_subscriptions(status=pending)
//   - Webhook PAID → status=active, current_period_end = now + 30d
//   - Cron diário renova: cria nova charge pra subscriptions com
//     current_period_end - 3d (~3 dias antes de vencer)
//   - Se passa current_period_end sem pagar: status=past_due → após 7d: canceled

export const APEX_ASSISTENTE_PRICE_CENTS = 19900; // R$ 199,00
export const APEX_ASSISTENTE_PRICE_BRL = 199;
export const APEX_ASSISTENTE_PERIOD_DAYS = 30;
export const APEX_ASSISTENTE_GRACE_DAYS = 7; // past_due → canceled

// Plan key — alinhado com CHECK constraint da migration 20260520_002:
//   plan IN ('free','assistente')
export const APEX_ASSISTENTE_PLAN_KEY = "assistente";

const UUID_RE = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ASSISTANT_RE = new RegExp(`^assistant_(${UUID_RE})_(\\d+)$`);

export interface ParsedAssistantExternalId {
  subscriptionId: string;
  periodN: number;
}

export function formatAssistantExternalId(subscriptionId: string, periodN: number): string {
  return `assistant_${subscriptionId}_${periodN}`;
}

export function parseAssistantExternalId(externalId: string | null | undefined): ParsedAssistantExternalId | null {
  if (!externalId) return null;
  const m = externalId.match(ASSISTANT_RE);
  if (!m) return null;
  return { subscriptionId: m[1], periodN: parseInt(m[2], 10) };
}

/** Próximo period_end = now + 30d. */
export function computeAssistantPeriodEnd(from: Date = new Date()): Date {
  return new Date(from.getTime() + APEX_ASSISTENTE_PERIOD_DAYS * 24 * 60 * 60 * 1000);
}

/** Subscription ainda válida hoje? Active OU past_due dentro do grace. */
export function isAssistantActive(sub: {
  status: string;
  current_period_end: string | null;
}): boolean {
  if (sub.status === "active") {
    if (!sub.current_period_end) return false;
    return new Date(sub.current_period_end).getTime() > Date.now();
  }
  if (sub.status === "past_due") {
    if (!sub.current_period_end) return false;
    const graceEnd =
      new Date(sub.current_period_end).getTime() + APEX_ASSISTENTE_GRACE_DAYS * 24 * 60 * 60 * 1000;
    return graceEnd > Date.now();
  }
  return false;
}
