import Link from 'next/link';
import { Calendar, RefreshCw } from 'lucide-react';

interface Props {
  expiresAt: string | null;
  hasPendingChange: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 7;

/**
 * Banner visivel pro Master quando faltam <= 7 dias pra renovacao.
 * - Lembra de renovar
 * - Se ja' tem pending_change agendado: cita que a troca rola na renovacao
 * - Linka pra /preferencias/plano (pagamento) ou /conta/trocar-especialista
 */
export function RenewalBanner({ expiresAt, hasPendingChange }: Props) {
  if (!expiresAt) return null;
  const expiresMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return null;

  const daysLeft = Math.ceil((expiresMs - Date.now()) / MS_PER_DAY);
  if (daysLeft > WINDOW_DAYS) return null;

  const isExpired = daysLeft <= 0;
  const dayLabel = isExpired
    ? 'expirou'
    : daysLeft === 1
    ? 'vence amanhã'
    : `vence em ${daysLeft} dias`;

  return (
    <div
      data-design="2.0"
      className={`rounded-cardLg border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 ${
        isExpired
          ? 'bg-red-500/10 border-red-500/40'
          : daysLeft <= 3
          ? 'bg-amber-500/10 border-amber-500/40'
          : 'bg-purple-500/10 border-purple-500/30'
      }`}
    >
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <Calendar
          size={18}
          className={
            isExpired ? 'text-red-400' : daysLeft <= 3 ? 'text-amber-400' : 'text-purple-400'
          }
        />
        <div className="min-w-0">
          <p className="font-syne font-bold text-text-primary text-sm">
            Seu plano Master {dayLabel}
          </p>
          <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
            {hasPendingChange ? (
              <>
                Renove pra continuar com o acompanhamento — sua troca de especialista
                rola automaticamente na renovação.
              </>
            ) : isExpired ? (
              <>Renove agora pra não perder o acesso ao seu especialista.</>
            ) : (
              <>Renove pra manter o acompanhamento sem interrupção.</>
            )}
          </p>
        </div>
      </div>
      <Link
        href="/preferencias/plano"
        className="inline-flex items-center justify-center gap-2 bg-purple-500 text-on-primary font-syne text-xs font-bold py-2.5 px-4 rounded-card hover:opacity-90 transition-opacity shrink-0"
      >
        <RefreshCw size={12} /> Renovar agora
      </Link>
    </div>
  );
}
