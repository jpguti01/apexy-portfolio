// src/app/(patient)/conquistas/tokens/page.tsx
//
// Server Component — extrato de tokens do paciente. Mostra:
//   - saldo atual em destaque
//   - barra do cap mensal (used / 200) + countdown até reset
//   - últimas 30 transactions (humanizadas)
//   - "Como ganhar" derivado do TOKEN_ACTIONS
//   - "Como gastar" derivado do TOKEN_COSTS

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Coins } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  getBalanceWithClient,
  MONTHLY_EARN_CAP,
  TOKEN_ACTIONS,
  TOKEN_COSTS,
  type TokenActionKey,
  type TokenSpendFeature,
} from '@/lib/tokens'
import {
  TokenLedgerTable,
  type LedgerRow,
} from './_components/token-ledger-table'

export const dynamic = 'force-dynamic'

const EARN_LABELS: Record<TokenActionKey, string> = {
  welcome_bonus: 'Concluir o onboarding',
  checkin: 'Fazer check-in diário',
  comment: 'Comentar em uma publicação',
  meal_done: 'Marcar refeição feita',
  publish_recipe: 'Publicar uma receita',
  publish_workout: 'Publicar um treino',
  share_conquest_clicked: 'Compartilhar conquista (com clique externo)',
  share_publication_clicked: 'Compartilhar publicação (com clique externo)',
  publication_saves_10x: '10 saves limpos na sua publicação',
  tutorial_watched: 'Concluir um tutorial Apex Academy',
  tutorial_quiz_passed: 'Acertar o quiz pós-tutorial Apex',
}

const SPEND_LABELS: Record<TokenSpendFeature, string> = {
  nutri_msg: 'Mensagem extra com a Nutri (após o limite grátis)',
  photo_meal: 'Análise de foto da refeição',
  plan_regen: 'Regenerar plano alimentar fora do cooldown',
}

function capResetDays(recalcAt: string | null): number {
  // O cap é "rolling 30 days". Quando recalc roda, ele recomputa a soma
  // dos últimos 30 dias. Para o usuário, mostramos quando a transação mais
  // antiga sai da janela (≈ 30 dias após o último recalc).
  if (!recalcAt) return 30
  const recalcMs = new Date(recalcAt).getTime()
  const target = recalcMs + 30 * 24 * 60 * 60 * 1000
  const diff = target - Date.now()
  if (diff <= 0) return 0
  return Math.ceil(diff / (24 * 60 * 60 * 1000))
}

export default async function TokensLedgerPage() {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) redirect('/login')

  const { data: patient } = await sb
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) redirect('/onboarding')

  const snapshot = await getBalanceWithClient(sb, patient.id)

  const { data: txs } = await sb
    .from('token_transactions')
    .select('id, created_at, reason, delta')
    .eq('patient_id', patient.id)
    .order('created_at', { ascending: false })
    .limit(30)

  const rows: LedgerRow[] = (txs ?? []).map((t) => ({
    id: t.id,
    created_at: t.created_at,
    reason: t.reason,
    delta: t.delta,
  }))

  const capPct = Math.min(
    100,
    Math.max(0, (snapshot.earned_30d / MONTHLY_EARN_CAP) * 100)
  )
  const capRemaining = Math.max(MONTHLY_EARN_CAP - snapshot.earned_30d, 0)
  const resetDays = capResetDays(snapshot.recalc_at)

  // Earn list ordenada por delta desc — destaca os mais valiosos primeiro
  const earnEntries = (Object.entries(TOKEN_ACTIONS) as [
    TokenActionKey,
    (typeof TOKEN_ACTIONS)[TokenActionKey],
  ][])
    .slice()
    .sort((a, b) => b[1].delta - a[1].delta)

  const spendEntries = Object.entries(TOKEN_COSTS) as [
    TokenSpendFeature,
    number,
  ][]

  return (
    <main className="mx-auto max-w-[680px] px-5 pt-8 pb-40 md:pt-10 md:pb-12 space-y-5">
      <div className="space-y-2">
        <Link
          href="/progresso?tab=conquistas"
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Voltar para Conquistas
        </Link>
        <h1 className="font-syne text-3xl font-extrabold text-text-primary">
          Tokens
        </h1>
        <p className="text-sm text-text-muted">
          Sua moeda de ações no Apex. Ganhe fazendo o que importa, gaste para
          desbloquear features extras de IA.
        </p>
      </div>

      {/* Saldo */}
      <section
        className="apex-card p-6"
        aria-labelledby="tokens-balance-heading"
      >
        <p
          id="tokens-balance-heading"
          className="font-syne text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted"
        >
          Saldo atual
        </p>
        <div className="mt-2 flex items-end gap-3">
          <Coins
            size={32}
            className="text-brand-teal flex-shrink-0"
            aria-hidden="true"
          />
          <span className="font-syne text-5xl font-extrabold text-text-primary tabular-nums leading-none">
            {snapshot.balance}
          </span>
          <span className="text-sm text-text-muted pb-1.5">
            {snapshot.balance === 1 ? 'token' : 'tokens'}
          </span>
        </div>
      </section>

      {/* Cap mensal */}
      <section
        className="apex-card p-5"
        aria-labelledby="tokens-cap-heading"
      >
        <div className="flex items-center justify-between gap-3">
          <p
            id="tokens-cap-heading"
            className="font-syne text-sm font-bold text-text-primary"
          >
            Limite mensal de ganho
          </p>
          <span className="text-xs tabular-nums text-text-muted">
            {snapshot.earned_30d} / {MONTHLY_EARN_CAP}
          </span>
        </div>
        <div
          className="mt-3 h-2 rounded-full overflow-hidden bg-[var(--material-control)] border border-[var(--color-border)]"
          role="progressbar"
          aria-label={`Cap mensal: ${snapshot.earned_30d} de ${MONTHLY_EARN_CAP}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(capPct)}
        >
          <div
            className="h-full bg-brand-teal"
            style={{ width: `${capPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-text-muted">
          {capRemaining > 0 ? (
            <>
              Faltam{' '}
              <span className="tabular-nums font-semibold text-text-primary">
                {capRemaining}
              </span>{' '}
              tokens até o limite.
            </>
          ) : (
            <>Você atingiu o limite mensal — novas ações voltam a creditar conforme a janela de 30 dias rola.</>
          )}{' '}
          Janela rolante reseta em{' '}
          <span className="tabular-nums font-semibold text-text-primary">
            {resetDays}
          </span>{' '}
          {resetDays === 1 ? 'dia' : 'dias'}.
        </p>
      </section>

      {/* Extrato */}
      <section className="space-y-2" aria-labelledby="tokens-history-heading">
        <h2
          id="tokens-history-heading"
          className="font-syne text-sm font-bold text-text-primary"
        >
          Últimas movimentações
        </h2>
        <TokenLedgerTable rows={rows} />
      </section>

      {/* Como ganhar */}
      <section className="apex-card p-5" aria-labelledby="tokens-earn-heading">
        <h2
          id="tokens-earn-heading"
          className="font-syne text-sm font-bold text-text-primary"
        >
          Como ganhar
        </h2>
        <ul className="mt-3 space-y-2">
          {earnEntries.map(([key, cfg]) => (
            <li
              key={key}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="text-text-primary">{EARN_LABELS[key]}</span>
              <span className="text-brand-teal tabular-nums font-semibold flex items-center gap-1">
                +{cfg.delta}{' '}
                <Coins size={13} className="opacity-80" aria-hidden="true" />
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Como gastar */}
      <section className="apex-card p-5" aria-labelledby="tokens-spend-heading">
        <h2
          id="tokens-spend-heading"
          className="font-syne text-sm font-bold text-text-primary"
        >
          Como gastar
        </h2>
        <ul className="mt-3 space-y-2">
          {spendEntries.map(([feature, cost]) => (
            <li
              key={feature}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="text-text-primary">{SPEND_LABELS[feature]}</span>
              <span className="text-text-muted tabular-nums font-semibold flex items-center gap-1">
                -{cost}{' '}
                <Coins size={13} className="opacity-70" aria-hidden="true" />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
