'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { motion } from 'framer-motion'
import { Loader2, AlertCircle, QrCode, Copy, Check, Sparkles, Tag, X, FileText, ExternalLink, CreditCard, ShieldCheck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import {
  CardBrandStrip,
  PaymentMethodSelector,
  type PaymentMethod,
} from '@/components/billing/payment-method-selector'

type TargetTier = 'pro' | 'master'
type BillingPeriod = 'monthly' | 'yearly'
type Audience = 'patient' | 'doctor'

declare global {
  interface Window {
    Paddle?: {
      Environment?: { set: (environment: 'sandbox' | 'production') => void }
      Initialize: (options: Record<string, unknown>) => void
      Checkout: { open: (options: Record<string, unknown>) => void }
    }
    __apexPaddleInitialized?: boolean
  }
}

interface Props {
  endpoint: '/api/billing/upgrade' | '/api/billing/upgrade-doctor'
  targetTier: TargetTier
  price: number
  displayPrice?: string
  checkoutPriceLabel?: string
  billingCountry?: string
  billingPeriod?: BillingPeriod
  customerName: string
  customerEmail: string
  customerCpf: string
  customerPhone: string
}

interface AppliedCoupon {
  code: string
  discountCents: number
  finalCents: number
}

interface Charge {
  paymentId: string
  transactionId: string | null
  paymentMethod: PaymentMethod
  // PIX
  brCode: string | null
  brCodeBase64: string | null
  // Boleto
  boletoBarcode: string | null
  // Comum
  url: string | null
  expiresAt: string
}

function toPaddleLocale(locale: string): string {
  const normalized = locale.toLowerCase()
  if (normalized.startsWith('pt')) return 'pt'
  if (normalized.startsWith('es')) return 'es'
  if (normalized.startsWith('fr')) return 'fr'
  if (normalized.startsWith('de')) return 'de'
  if (normalized.startsWith('zh')) return 'zh'
  return 'en'
}

export function UpgradeCheckoutInline({
  endpoint,
  targetTier,
  price,
  displayPrice,
  checkoutPriceLabel,
  billingCountry,
  billingPeriod = 'monthly',
  customerName,
  customerEmail,
  customerCpf,
  customerPhone,
}: Props) {
  const supportsBrazilianPayments = !billingCountry || billingCountry === 'BR'
  const router = useRouter()
  const locale = useLocale()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [charge, setCharge] = useState<Charge | null>(null)
  const [copied, setCopied] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'paid' | 'cancelled' | 'expired'>('pending')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    supportsBrazilianPayments ? 'pix' : 'card',
  )

  useEffect(() => {
    if (!supportsBrazilianPayments && paymentMethod !== 'card') {
      setPaymentMethod('card')
    }
  }, [paymentMethod, supportsBrazilianPayments])

  // Cupom
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const value = params.get('cupom') ?? params.get('coupon')
    if (!value) return
    setCouponInput(value.trim().toUpperCase().slice(0, 32))
  }, [])

  const accentColor = targetTier === 'master' ? 'rgb(168 85 247)' : 'rgb(245 135 74)'
  const accentBorder = targetTier === 'master' ? 'rgb(168 85 247 / 0.4)' : 'rgb(245 135 74 / 0.4)'
  const accentBg = targetTier === 'master' ? 'rgb(168 85 247 / 0.08)' : 'rgb(245 135 74 / 0.08)'
  const tierLabel = targetTier === 'master' ? 'Master' : 'Pro'
  const audience: Audience = endpoint === '/api/billing/upgrade-doctor' ? 'doctor' : 'patient'
  const hasRegionalDisplay = !!displayPrice && !!checkoutPriceLabel && displayPrice !== checkoutPriceLabel

  const grossCents = price * 100
  const finalCents = appliedCoupon?.finalCents ?? grossCents
  const finalPrice = finalCents / 100
  const fallbackPriceLabel = `R$ ${finalPrice.toFixed(2).replace('.', ',')}`
  const selectedPriceLabel = hasRegionalDisplay ? displayPrice : fallbackPriceLabel
  const checkoutLocale = toPaddleLocale(locale)

  // B3.1 — polling do status após gerar charge.
  // PIX: tick 4s, 5min total (paciente paga em segundos no app bancário).
  // Boleto: tick 30s, 10min total — só pra cobrir o caso raro de paciente
  // já ter aberto o app bancário, lido o QR de pagamento embutido no boleto
  // e pago instantaneamente. Caso normal (compensação D+1 a D+3) não vai
  // ser capturado por polling — usuário fecha a tela e recebe email/WhatsApp.
  const [pollTimedOut, setPollTimedOut] = useState(false)
  useEffect(() => {
    if (!charge || paymentStatus !== 'pending') return
    const isBoleto = charge.paymentMethod === 'boleto'
    const TIMEOUT_MS = isBoleto ? 10 * 60_000 : 5 * 60_000
    const POLL_MS = isBoleto ? 30_000 : 4_000
    const startedAt = Date.now()
    setPollTimedOut(false)
    const interval = setInterval(async () => {
      if (Date.now() - startedAt > TIMEOUT_MS) {
        clearInterval(interval)
        setPollTimedOut(true)
        return
      }
      try {
        const res = await fetch(`/api/billing/status?paymentId=${charge.paymentId}`)
        if (!res.ok) return
        const j = (await res.json()) as { status?: 'pending' | 'paid' | 'cancelled' | 'expired' }
        if (j.status === 'paid') {
          setPaymentStatus('paid')
          clearInterval(interval)
          // Refresh server data pra atualizar tier visualmente
          setTimeout(() => router.refresh(), 800)
        } else if (j.status === 'cancelled' || j.status === 'expired') {
          setPaymentStatus(j.status)
          clearInterval(interval)
        }
      } catch {
        // erro de rede silencioso — próximo tick tenta de novo
      }
    }, POLL_MS)
    return () => clearInterval(interval)
  }, [charge, paymentStatus, router])

  // Validações antes de chamar API
  const missingFields: string[] = []
  if (!customerName.trim()) missingFields.push('nome')
  if (!customerEmail.trim()) missingFields.push('email')
  if (paymentMethod !== 'card') {
    if (!customerCpf.trim()) missingFields.push('CPF')
    if (!customerPhone.trim()) missingFields.push('telefone')
  }

  async function loadPaddle() {
    if (window.Paddle) return window.Paddle

    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[src="https://cdn.paddle.com/paddle/v2/paddle.js"]')
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true })
        existing.addEventListener('error', () => reject(new Error('paddle_script_failed')), { once: true })
        return
      }

      const script = document.createElement('script')
      script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('paddle_script_failed'))
      document.head.appendChild(script)
    })

    if (!window.Paddle) throw new Error('paddle_not_loaded')
    return window.Paddle
  }

  async function openPaddleCheckout(transactionId: string) {
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
    if (!token) throw new Error('missing_paddle_client_token')

    const paddle = await loadPaddle()
    if (!window.__apexPaddleInitialized) {
      const paddleEnv = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT ?? 'sandbox'
      if (paddleEnv === 'sandbox') paddle.Environment?.set('sandbox')
      paddle.Initialize({ token })
      window.__apexPaddleInitialized = true
    }

    paddle.Checkout.open({
      transactionId,
      settings: {
        displayMode: 'overlay',
        theme: 'light',
        locale: checkoutLocale,
      },
    })
  }

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    setCouponLoading(true)
    setCouponError(null)
    try {
      const res = await fetch('/api/billing/preview-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          tier: targetTier,
          billing_period: billingPeriod,
          audience,
        }),
      })
      const j = await res.json()
      if (!j.ok) {
        setCouponError(j.message ?? 'Cupom inválido.')
        setAppliedCoupon(null)
        return
      }
      setAppliedCoupon({
        code: j.code,
        discountCents: j.discount_cents,
        finalCents: j.final_cents,
      })
      setCouponInput('')
    } catch {
      setCouponError('Erro de conexão.')
    } finally {
      setCouponLoading(false)
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null)
    setCouponError(null)
  }

  async function handleStart() {
    if (missingFields.length > 0) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(paymentMethod === 'card' ? '/api/billing/checkout' : endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(paymentMethod === 'card' ? { audience } : {}),
          tier: targetTier,
          billing_period: billingPeriod,
          payment_method: paymentMethod,
          ...(appliedCoupon && paymentMethod !== 'card' ? { coupon_code: appliedCoupon.code } : {}),
        }),
      })
      const j = await res.json()
      if (!res.ok) {
        setError(j.error ?? 'Não foi possível iniciar o pagamento.')
        return
      }
      if (paymentMethod === 'card') {
        setCharge({
          paymentId: j.paymentId,
          transactionId: j.transactionId ?? j.paymentId,
          paymentMethod: 'card',
          brCode: null,
          brCodeBase64: null,
          boletoBarcode: null,
          url: j.url ?? null,
          expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        })
        try {
          await openPaddleCheckout(j.transactionId ?? j.paymentId)
        } catch {
          setError('Checkout do cartão criado, mas não foi possível abrir a janela. Use o botão de reabrir ou o link seguro abaixo.')
        }
        return
      }
      setCharge({
        paymentId: j.paymentId,
        transactionId: null,
        paymentMethod: j.payment_method ?? paymentMethod,
        brCode: j.brCode ?? null,
        brCodeBase64: j.brCodeBase64 ?? null,
        boletoBarcode: j.boletoBarcode ?? null,
        url: j.url,
        expiresAt: j.expiresAt,
      })
    } catch {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  function copyChargeCode() {
    if (!charge) return
    const code = charge.paymentMethod === 'boleto' ? charge.boletoBarcode : charge.brCode
    if (!code) return
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2400)
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8 rounded-cardLg border p-6"
      style={{ borderColor: accentBorder, background: accentBg }}
    >
      <p className="mb-1 font-syne text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: accentColor }}>
        Upgrade para {tierLabel}
      </p>
      <h2 className="font-syne text-xl font-extrabold text-text-primary mb-1">
        {appliedCoupon ? (
          <>
            <span className="line-through text-text-muted/60 text-base mr-2">
              {hasRegionalDisplay ? displayPrice : `R$ ${price.toFixed(2).replace('.', ',')}`}
            </span>
            R$ {finalPrice.toFixed(2).replace('.', ',')}
          </>
        ) : (
          <>{hasRegionalDisplay ? displayPrice : `R$ ${price.toFixed(2).replace('.', ',')}`}</>
        )}
        <span className="text-xs text-text-muted ml-1">
          / {billingPeriod === 'yearly' ? 'ano' : 'mês'}
        </span>
      </h2>
      <p className="text-xs text-text-muted mb-4">
        Escolha como quer pagar. Cartão abre uma janela segura do Paddle; PIX e boleto são processados no checkout brasileiro.
      </p>
      {hasRegionalDisplay && paymentMethod !== 'card' && (
        <p className="text-[11px] text-text-muted -mt-3 mb-4">
          Checkout brasileiro: {checkoutPriceLabel}
          {billingCountry ? ` (${billingCountry})` : ''}.
        </p>
      )}
      {hasRegionalDisplay && paymentMethod === 'card' && (
        <p className="text-[11px] text-text-muted -mt-3 mb-4">
          Checkout internacional: {displayPrice}
          {billingCountry ? ` (${billingCountry})` : ''}. Impostos locais podem ser calculados pelo Paddle.
        </p>
      )}

      {!charge && (
        <div className="mb-4">
          <PaymentMethodSelector
            value={paymentMethod}
            onChange={(method) => {
              setPaymentMethod(method)
              setError(null)
            }}
            supportsBrazilianPayments={supportsBrazilianPayments}
            disabled={loading}
            priceLabel={selectedPriceLabel}
          />
        </div>
      )}

      {/* Cupom de desconto */}
      {!charge && paymentMethod !== 'card' && (
        <div className="mb-4">
          {appliedCoupon ? (
            <div className="flex items-center justify-between gap-2 bg-brand-primary/10 border border-brand-primary/30 rounded-card px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <Tag size={12} className="text-brand-primary flex-shrink-0" />
                <span className="text-xs font-semibold text-text-primary truncate">
                  {appliedCoupon.code}
                </span>
                <span className="text-xs text-brand-primary font-medium">
                  −R$ {(appliedCoupon.discountCents / 100).toFixed(2).replace('.', ',')}
                </span>
              </div>
              <button
                onClick={handleRemoveCoupon}
                className="text-text-muted hover:text-text-primary transition-colors flex-shrink-0"
                aria-label="Remover cupom"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Cupom de desconto"
                  disabled={couponLoading}
                  className="flex-1 px-3 py-2 bg-app-bg3 border border-border-strong rounded-input text-xs text-text-primary placeholder:text-text-muted/60 outline-none focus:border-white/20 transition-colors uppercase"
                />
                <button
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !couponInput.trim()}
                  className="px-4 py-2 text-xs font-bold border border-border-strong text-text-primary rounded-input hover:bg-app-bg3 disabled:opacity-50 transition-colors"
                >
                  {couponLoading ? <Loader2 size={11} className="animate-spin" /> : 'Aplicar'}
                </button>
              </div>
              {couponError && (
                <p className="mt-2 text-xs text-brand-red">{couponError}</p>
              )}
            </div>
          )}
        </div>
      )}

      {missingFields.length > 0 && !charge && (
        <div className="rounded-card bg-app-bg3 border border-border-strong p-4 text-sm text-text-primary">
          <p className="font-semibold mb-1.5 flex items-center gap-2">
            <AlertCircle size={14} className="text-brand-orange" />
            Complete seu cadastro antes de continuar:
          </p>
          <p className="text-xs text-text-muted">
            Faltando: {missingFields.join(', ')}.{' '}
            <Link href="/conta" className="underline" style={{ color: accentColor }}>
              Atualizar agora
            </Link>
          </p>
        </div>
      )}

      {!charge && missingFields.length === 0 && paymentMethod === 'card' && (
        <button
          onClick={handleStart}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-card py-3 font-syne text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ background: accentColor, color: 'var(--color-bg)' }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
          {loading ? 'Abrindo checkout seguro...' : `Adicionar cartão e pagar - ${selectedPriceLabel ?? fallbackPriceLabel}`}
        </button>
      )}

      {!charge && missingFields.length === 0 && paymentMethod !== 'card' && (
        <button
          onClick={handleStart}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-card py-3 font-syne text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ background: accentColor, color: 'var(--color-bg)' }}
        >
          {loading
            ? <Loader2 size={16} className="animate-spin" />
            : (paymentMethod === 'boleto' ? <FileText size={16} /> : <QrCode size={16} />)}
          {loading
            ? `Gerando ${paymentMethod === 'boleto' ? 'boleto' : 'PIX'}…`
            : `Pagar com ${paymentMethod === 'boleto' ? 'boleto' : 'PIX'} — R$ ${finalPrice.toFixed(2).replace('.', ',')}`}
        </button>
      )}

      {error && (
        <p className="mt-3 text-sm text-brand-red flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </p>
      )}

      {charge && charge.paymentMethod === 'pix' && paymentStatus === 'pending' && (
        <div className="mt-4 space-y-4">
          <div className="bg-white p-4 rounded-card flex items-center justify-center">
            <Image
              src={`data:image/png;base64,${charge.brCodeBase64 ?? ''}`}
              alt="QR Code PIX"
              width={220}
              height={220}
              unoptimized
            />
          </div>
          <button
            onClick={copyChargeCode}
            className="w-full inline-flex items-center justify-center gap-2 bg-app-bg3 border border-border-strong text-text-primary font-syne text-xs font-bold py-3 rounded-card hover:border-white/20 transition-colors"
          >
            {copied ? <Check size={14} className="text-brand-primary" /> : <Copy size={14} />}
            {copied ? 'Copiado!' : 'Copiar PIX copia-e-cola'}
          </button>
          <p className="text-[11px] text-text-muted text-center flex items-center justify-center gap-1.5">
            <Loader2 size={11} className="animate-spin" />
            Aguardando pagamento. Esta tela atualiza automaticamente.
          </p>
          <p className="text-[10px] text-text-muted/70 text-center">
            QR válido até {new Date(charge.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
          </p>
        </div>
      )}

      {charge && charge.paymentMethod === 'boleto' && paymentStatus === 'pending' && (
        <div className="mt-4 space-y-4">
          <div className="rounded-card border border-border-strong bg-app-bg3 p-4">
            <p className="text-[10px] uppercase tracking-widest font-syne font-bold text-text-muted mb-2">
              Linha digitável
            </p>
            <p className="font-mono text-xs text-text-primary break-all leading-relaxed">
              {charge.boletoBarcode}
            </p>
          </div>

          <button
            onClick={copyChargeCode}
            className="w-full inline-flex items-center justify-center gap-2 bg-app-bg3 border border-border-strong text-text-primary font-syne text-xs font-bold py-3 rounded-card hover:border-white/20 transition-colors"
          >
            {copied ? <Check size={14} className="text-brand-primary" /> : <Copy size={14} />}
            {copied ? 'Copiado!' : 'Copiar linha digitável'}
          </button>

          <a
            href={charge.url ?? '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-card py-3 font-syne text-xs font-bold transition-opacity hover:opacity-90"
            style={{ background: accentColor, color: 'var(--color-bg)' }}
          >
            <ExternalLink size={14} />
            Abrir boleto (PDF)
          </a>

          <div className="rounded-card border border-border-strong bg-app-bg3/50 p-3 text-[11px] text-text-muted space-y-1.5">
            <p>
              <span className="font-semibold text-text-primary">Vencimento:</span>{' '}
              {new Date(charge.expiresAt).toLocaleDateString('pt-BR', { dateStyle: 'long' })}
            </p>
            <p>
              Após vencimento: multa de 2% + juros de 1% ao mês (proporcional aos dias de atraso).
            </p>
            {pollTimedOut ? (
              <p className="text-[10px] text-text-muted/70 pt-1">
                Boleto compensa em 1-3 dias úteis. Você pode fechar esta tela — assim que o pagamento confirmar, seu plano é ativado automaticamente e avisamos por WhatsApp/email.
              </p>
            ) : (
              <p className="text-[10px] text-text-muted/70 pt-1">
                Boleto compensa em 1-3 dias úteis. Esta tela atualiza enquanto estiver aberta; caso feche, avisamos por WhatsApp/email quando o pagamento confirmar.
              </p>
            )}
          </div>
        </div>
      )}

      {charge && charge.paymentMethod === 'card' && paymentStatus === 'pending' && (
        <div className="mt-4 rounded-card border border-border-strong bg-app-bg3/50 p-4 text-center space-y-3">
          <CreditCard size={24} className="mx-auto" style={{ color: accentColor }} />
          <p className="text-sm font-semibold text-text-primary">
            Checkout seguro do cartão aberto
          </p>
          <p className="text-xs text-text-muted">
            Finalize no Paddle. A Apexy não recebe número do cartão nem CVV; assim que o webhook confirmar, esta tela atualiza automaticamente.
          </p>
          <div className="flex justify-center">
            <CardBrandStrip />
          </div>
          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
            <ShieldCheck size={12} style={{ color: accentColor }} />
            Tokenização, antifraude e 3DS quando exigido pela bandeira.
          </p>
          <button
            type="button"
            onClick={() => openPaddleCheckout(charge.transactionId ?? charge.paymentId).catch(() => setError('Não foi possível reabrir o checkout do cartão.'))}
            className="inline-flex w-full items-center justify-center gap-2 rounded-card py-3 font-syne text-xs font-bold transition-opacity hover:opacity-90"
            style={{ background: accentColor, color: 'var(--color-bg)' }}
          >
            <ExternalLink size={14} />
            Reabrir checkout do cartão
          </button>
          {charge.url && (
            <a
              href={charge.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 border border-border-strong bg-app-bg3 text-text-primary font-syne text-xs font-bold py-3 rounded-card hover:border-white/20 transition-colors"
            >
              <ExternalLink size={14} />
              Abrir link seguro em nova aba
            </a>
          )}
        </div>
      )}

      {charge && paymentStatus === 'paid' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 rounded-card bg-brand-primary/10 border border-brand-primary/40 p-5 text-center space-y-2"
        >
          <Sparkles size={32} className="mx-auto text-brand-primary" />
          <p className="font-syne text-base font-extrabold text-brand-primary">
            Plano {tierLabel} ativado!
          </p>
          <p className="text-xs text-text-muted">
            Aproveite seus benefícios. A página vai atualizar.
          </p>
        </motion.div>
      )}

      {charge && paymentStatus === 'cancelled' && (
        <div className="mt-4 rounded-card bg-brand-red/10 border border-brand-red/40 p-4 text-center space-y-1.5">
          <AlertCircle size={20} className="mx-auto text-brand-red" />
          <p className="text-sm font-semibold text-brand-red">
            Pagamento não confirmado
          </p>
          <p className="text-xs text-text-muted">
            A cobrança foi cancelada. Recarregue a página pra tentar de novo.
          </p>
        </div>
      )}

      {charge && paymentStatus === 'expired' && (
        <div className="mt-4 rounded-card bg-brand-orange/10 border border-brand-orange/40 p-4 text-center space-y-1.5">
          <AlertCircle size={20} className="mx-auto text-brand-orange" />
          <p className="text-sm font-semibold text-brand-orange">
            Boleto vencido
          </p>
          <p className="text-xs text-text-muted">
            O prazo de pagamento expirou. Recarregue a página pra gerar um novo boleto.
          </p>
        </div>
      )}
    </motion.section>
  )
}
