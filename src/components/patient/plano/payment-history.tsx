import { CheckCircle2, Clock, CreditCard, FileText, QrCode, Receipt, XCircle, type LucideIcon } from 'lucide-react'

interface Payment {
  id: string
  amount: number
  status: string
  paid_at: string | null
  created_at: string
  billing_period: string
  external_id: string | null
  abacatepay_link: string | null
  payment_method?: string | null
  provider?: string | null
  provider_checkout_url?: string | null
  display_currency?: string | null
  display_amount_cents?: number | null
}

const STATUS_META: Record<string, { label: string; color: string; Icon: LucideIcon }> = {
  paid: { label: 'Pago', color: '212 245 106', Icon: CheckCircle2 },
  pending: { label: 'Pendente', color: '245 158 11', Icon: Clock },
  cancelled: { label: 'Cancelado', color: '239 68 68', Icon: XCircle },
  overdue: { label: 'Vencido', color: '239 68 68', Icon: XCircle },
}

const METHOD_META: Record<string, { label: string; Icon: LucideIcon }> = {
  pix: { label: 'PIX', Icon: QrCode },
  boleto: { label: 'Boleto', Icon: FileText },
  card: { label: 'Cartão', Icon: CreditCard },
}

function formatPaymentAmount(payment: Payment) {
  if (typeof payment.display_amount_cents === 'number' && payment.display_currency) {
    return (payment.display_amount_cents / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: payment.display_currency,
    })
  }
  return Number(payment.amount).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function formatPeriod(billingPeriod: string, externalId: string | null): string {
  const tierMatch = externalId?.match(/^(?:sub_|paddle_patient_)(pro|master)_/)
  const tierLabel = tierMatch ? tierMatch[1].charAt(0).toUpperCase() + tierMatch[1].slice(1) : 'Plano'
  const periodLabel = billingPeriod === 'yearly' ? 'Anual' : 'Mensal'
  return `${tierLabel} · ${periodLabel}`
}

export function PaymentHistory({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) return null

  return (
    <div>
      <h2 className="font-syne text-lg font-extrabold text-text-primary mb-3 flex items-center gap-2">
        <Receipt size={18} className="text-text-muted" />
        Pagamentos recentes
      </h2>
      <div className="rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] divide-y divide-[var(--color-hairline)]">
        {payments.map((p) => {
          const meta = STATUS_META[p.status] ?? STATUS_META.pending
          const StatusIcon = meta.Icon
          const method = METHOD_META[p.payment_method ?? 'pix'] ?? METHOD_META.pix
          const MethodIcon = method.Icon
          const dateRef = p.paid_at ?? p.created_at
          const pendingUrl = p.abacatepay_link ?? p.provider_checkout_url
          return (
            <div key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5 flex-wrap">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span
                  className="w-9 h-9 rounded-card flex items-center justify-center shrink-0"
                  style={{ background: `rgb(${meta.color} / 0.12)`, color: `rgb(${meta.color})` }}
                >
                  <StatusIcon size={16} strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <p className="font-syne text-sm font-bold text-text-primary truncate">
                    {formatPeriod(p.billing_period, p.external_id)}
                  </p>
                  <p className="text-[11px] text-text-muted">
                    {new Date(dateRef).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {' · '}
                    <span style={{ color: `rgb(${meta.color})` }}>{meta.label}</span>
                    {' · '}
                    <span className="inline-flex items-center gap-1">
                      <MethodIcon size={10} />
                      {method.label}{p.provider === 'paddle' ? ' via Paddle' : ''}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
                  {formatPaymentAmount(p)}
                </span>
                {p.status === 'pending' && pendingUrl && (
                  <a
                    href={pendingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-syne font-bold text-brand-primary hover:underline"
                  >
                    Finalizar
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
