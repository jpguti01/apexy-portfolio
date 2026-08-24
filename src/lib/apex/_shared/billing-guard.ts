/**
 * Guard compartilhado pra detectar erros de billing/crédito da Anthropic API
 * e implementar circuit breaker em memória.
 *
 * Problema: quando a API key da Anthropic fica sem crédito, qualquer call
 * retorna 400 com "credit balance is too low". Em dev, qualquer console.error
 * dispara o overlay vermelho do Next. Em prod, retentar 1000 vezes só
 * desperdiça latência (cada call fica esperando ~500ms pra falhar).
 *
 * Solução: detecta o erro específico, abre o circuit por 5 min, durante
 * esse tempo todas as calls retornam null IMEDIATAMENTE sem tentar.
 */

let breakerOpenUntil = 0;
const BREAKER_DURATION_MS = 5 * 60 * 1000; // 5 minutos

/** Detecta se um erro veio de billing/crédito insuficiente. */
export function isAnthropicBillingError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; message?: string; error?: { message?: string }; type?: string };
  const msg = (e.message ?? e.error?.message ?? "").toLowerCase();
  // Anthropic retorna 400 com mensagem específica
  return (
    msg.includes("credit balance is too low") ||
    msg.includes("plans & billing") ||
    msg.includes("insufficient_balance") ||
    msg.includes("billing")
  );
}

/** Se o breaker estiver aberto, retorna o ts até quando fica fechado. 0 = OK pra chamar. */
export function getBreakerOpenUntil(): number {
  if (Date.now() >= breakerOpenUntil) {
    breakerOpenUntil = 0;
    return 0;
  }
  return breakerOpenUntil;
}

export function isBreakerOpen(): boolean {
  return getBreakerOpenUntil() > 0;
}

/** Abre o breaker. Próximas calls pulam por BREAKER_DURATION_MS. */
export function openBreaker(): void {
  breakerOpenUntil = Date.now() + BREAKER_DURATION_MS;
  // Em dev: aviso ÚNICO no console (warn, não error — evita overlay do Next)
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `[apex] Anthropic billing breaker aberto por ${BREAKER_DURATION_MS / 60000}min. ` +
      `Adicione créditos em https://console.anthropic.com/settings/billing pra reativar.`,
    );
  }
}

/** Reseta manualmente (útil em testes). */
export function resetBreaker(): void {
  breakerOpenUntil = 0;
}
