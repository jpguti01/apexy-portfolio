import Link from 'next/link'
import {
  ArrowRight,
  Award,
  Bot,
  Camera,
  CheckCircle2,
  Coins,
  Gift,
  Heart,
  MessageCircle,
  PenSquare,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import {
  ACHIEVEMENT_TIER_ORDER,
  TIER_CONFIG,
  type AchievementTier,
} from '@/lib/achievements/tiers'
import { TIER_PROMOTION_REWARDS } from '@/lib/rewards-engine/tier-rewards'
import type { AchievementReward } from '@/types/achievements'

interface EarnAction {
  icon: LucideIcon
  label: string
  points: number
  cap?: string
}

interface SpendItem {
  icon: LucideIcon
  label: string
  cost: number
  highlight?: boolean
}

const EARN: EarnAction[] = [
  { icon: CheckCircle2, label: 'Check-in diário com peso', points: 1, cap: '1× / dia' },
  { icon: Heart, label: 'Refeição marcada como feita', points: 1, cap: 'até 2× / dia' },
  { icon: MessageCircle, label: 'Comentário publicado', points: 1, cap: 'até 3× / dia' },
  { icon: PenSquare, label: 'Receita publicada no catálogo', points: 5, cap: 'até 2× / semana' },
  { icon: Sparkles, label: 'Treino publicado no catálogo', points: 5, cap: 'até 2× / semana' },
  { icon: Share2, label: 'Conquista compartilhada externamente', points: 3, cap: 'única vez / conquista' },
  { icon: Send, label: 'Publicação compartilhada externamente', points: 3, cap: 'até 2× / semana / publicação' },
  { icon: Award, label: 'Sua publicação ganhou 10 saves', points: 10, cap: 'sem limite' },
]

const SPEND: SpendItem[] = [
  { icon: Bot, label: '1 mensagem extra com a Apex Nutri', cost: 1 },
  { icon: Camera, label: 'Análise de refeição por foto', cost: 3, highlight: true },
  { icon: RefreshCw, label: 'Regenerar plano alimentar com IA', cost: 5, highlight: true },
]

const MONTHLY_EARN_CAP = 200

export function PatientApexRewards({
  tokensBalance,
  tokensEarned30d,
  availableRewardsCount,
  achievementTier,
  patientLevel,
  referralCode,
}: {
  tokensBalance: number
  tokensEarned30d: number
  availableRewardsCount: number
  achievementTier: AchievementTier
  patientLevel: number
  referralCode: string | null
}) {
  return (
    <div
      className="relative rounded-cardLg border overflow-hidden"
      style={{
        borderColor: 'rgb(212 175 95 / 0.35)',
        background:
          'radial-gradient(ellipse at top right, rgb(212 175 95 / 0.08), transparent 50%), radial-gradient(ellipse at bottom left, rgb(168 85 247 / 0.06), transparent 50%), var(--color-bg2)',
      }}
    >
      {/* HERO */}
      <RewardsHero
        tokensBalance={tokensBalance}
        tokensEarned30d={tokensEarned30d}
        availableRewardsCount={availableRewardsCount}
      />

      {/* EARN | REDEEM */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--color-border)] mt-6">
        <RewardsEarn />
        <RewardsRedeem />
      </div>

      {/* LEVELS */}
      <RewardsLevels currentTier={achievementTier} currentLevel={patientLevel} />

      {/* REFERRAL */}
      <RewardsReferral code={referralCode} />
    </div>
  )
}

function RewardsHero({
  tokensBalance,
  tokensEarned30d,
  availableRewardsCount,
}: {
  tokensBalance: number
  tokensEarned30d: number
  availableRewardsCount: number
}) {
  return (
    <div className="px-6 md:px-8 pt-6 md:pt-8 pb-2">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span
          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold rounded-full px-2.5 py-1"
          style={{
            background: 'linear-gradient(135deg, rgb(212 175 95 / 0.2), rgb(168 85 247 / 0.15))',
            border: '1px solid rgb(212 175 95 / 0.4)',
            color: 'rgb(212 175 95)',
          }}
        >
          <Coins size={11} />
          Apex Rewards
        </span>
        <span className="text-[10px] uppercase tracking-wider text-text-muted">
          programa de engajamento
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-start">
        <div>
          <h2
            className="text-2xl md:text-3xl font-bold text-text-primary leading-tight font-syne"
            style={{ letterSpacing: '0' }}
          >
            Você se cuida, a gente recompensa.
          </h2>
          <p className="text-sm text-text-muted leading-relaxed mt-2 max-w-2xl">
            Cada check-in, refeição marcada, conteúdo publicado e amigo indicado vira{' '}
            <strong className="text-text-primary">tokens Apex</strong>. Use pra pedir mais ajuda da
            Apex IA, regenerar seu plano ou converter em dias Pro grátis. Sua disciplina vira
            economia.
          </p>
        </div>

        <div className="flex flex-col gap-2 min-w-[180px]">
          <div
            className="rounded-card p-4"
            style={{
              background: 'linear-gradient(135deg, rgb(212 175 95 / 0.12), rgb(212 175 95 / 0.04))',
              border: '1px solid rgb(212 175 95 / 0.3)',
            }}
          >
            <p className="text-[10px] uppercase tracking-widest text-text-muted">Saldo atual</p>
            <p
              className="text-3xl font-bold leading-none mt-1 tabular-nums font-syne"
              style={{ color: 'rgb(212 175 95)', letterSpacing: '0' }}
            >
              {tokensBalance}
            </p>
            <p className="text-[11px] text-text-muted mt-1.5">
              tokens · {tokensEarned30d}/{MONTHLY_EARN_CAP} ganhos nos últimos 30d
            </p>
          </div>
          {availableRewardsCount > 0 && (
            <Link
              href="/conquistas/recompensas"
              className="rounded-card p-3 flex items-center justify-between gap-2 hover:opacity-90 transition-opacity"
              style={{
                background: 'linear-gradient(135deg, rgb(168 85 247 / 0.12), rgb(168 85 247 / 0.04))',
                border: '1px solid rgb(168 85 247 / 0.3)',
              }}
            >
              <div>
                <p className="text-[10px] uppercase tracking-widest text-text-muted">Recompensas</p>
                <p
                  className="text-lg font-bold tabular-nums font-syne"
                  style={{ color: 'rgb(168 85 247)' }}
                >
                  {availableRewardsCount} disponíveis
                </p>
              </div>
              <ArrowRight size={14} style={{ color: 'rgb(168 85 247)' }} />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

function RewardsEarn() {
  return (
    <div className="bg-[var(--color-bg2)] px-6 md:px-7 py-5">
      <div className="flex items-center gap-2 mb-4">
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center"
          style={{
            background: 'rgb(212 175 95 / 0.15)',
            border: '1px solid rgb(212 175 95 / 0.35)',
            color: 'rgb(212 175 95)',
          }}
        >
          <Coins size={13} />
        </span>
        <p className="text-sm font-semibold text-text-primary">Como ganhar tokens</p>
      </div>
      <ul className="space-y-2.5">
        {EARN.map((e) => {
          const Icon = e.icon
          return (
            <li key={e.label} className="flex items-start gap-3">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: 'rgb(212 175 95 / 0.1)', color: 'rgb(212 175 95)' }}
              >
                <Icon size={12} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm text-text-primary">{e.label}</p>
                  <p
                    className="text-sm font-semibold tabular-nums whitespace-nowrap"
                    style={{ color: 'rgb(212 175 95)' }}
                  >
                    +{e.points}
                  </p>
                </div>
                {e.cap && <p className="text-[10px] text-text-muted/70 mt-0.5">{e.cap}</p>}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-[10px] text-text-muted/70 mt-4 pt-3 border-t border-[var(--color-hairline)]">
        Cap mensal: {MONTHLY_EARN_CAP} tokens (rolling 30d) — pra evitar farming.
      </p>
    </div>
  )
}

function RewardsRedeem() {
  return (
    <div className="bg-[var(--color-bg2)] px-6 md:px-7 py-5">
      <div className="flex items-center gap-2 mb-4">
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center"
          style={{
            background: 'rgb(168 85 247 / 0.15)',
            border: '1px solid rgb(168 85 247 / 0.35)',
            color: 'rgb(168 85 247)',
          }}
        >
          <Gift size={13} />
        </span>
        <p className="text-sm font-semibold text-text-primary">Como gastar tokens</p>
      </div>
      <ul className="space-y-2.5">
        {SPEND.map((r) => {
          const Icon = r.icon
          return (
            <li
              key={r.label}
              className={`flex items-start gap-3 ${r.highlight ? 'rounded-input -mx-2 px-2 py-1.5' : ''}`}
              style={
                r.highlight
                  ? { background: 'rgb(168 85 247 / 0.06)', border: '1px solid rgb(168 85 247 / 0.2)' }
                  : undefined
              }
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: 'rgb(168 85 247 / 0.1)', color: 'rgb(168 85 247)' }}
              >
                <Icon size={12} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm text-text-primary">{r.label}</p>
                  <p
                    className="text-sm font-semibold tabular-nums whitespace-nowrap"
                    style={{ color: 'rgb(168 85 247)' }}
                  >
                    {r.cost} {r.cost === 1 ? 'token' : 'tokens'}
                  </p>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-[10px] text-text-muted/70 mt-4 pt-3 border-t border-[var(--color-hairline)]">
        Marcos completos rendem dias Pro grátis, cupons e brindes — veja seus rewards desbloqueados em{' '}
        <Link href="/conquistas/recompensas" className="text-brand-primary hover:underline">
          /conquistas/recompensas
        </Link>
        .
      </p>
    </div>
  )
}

function summarizeReward(r: AchievementReward): string {
  switch (r.type) {
    case 'pro_days':
      return `${r.value}d Pro grátis`
    case 'tokens':
      return `+${r.value} tokens`
    case 'coupon':
      return `${r.percentage}% off (${r.valid_days}d)`
    case 'cosmetic':
      return 'Avatar/frame exclusivo'
    case 'public_badge':
      return 'Badge público no perfil'
    case 'physical':
      return 'Brinde físico Apex'
    case 'bundle':
      return 'Pacote especial'
    default:
      return ''
  }
}

const TIERS_ORDER: AchievementTier[] = ACHIEVEMENT_TIER_ORDER

function RewardsLevels({
  currentTier,
  currentLevel,
}: {
  currentTier: AchievementTier
  currentLevel: number
}) {
  return (
    <div className="px-6 md:px-8 py-6 border-t border-[var(--color-border)] bg-[var(--material-card)]/30">
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={14} className="text-brand-primary" />
        <p className="text-[10px] uppercase tracking-widest text-text-muted">
          Tiers de conquista · perks por nível
        </p>
        <span className="ml-auto text-[10px] text-text-muted">
          Você está em <strong className="text-text-primary">{TIER_CONFIG[currentTier].label}</strong> · Lv.{currentLevel}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {TIERS_ORDER.map((tier) => {
          const cfg = TIER_CONFIG[tier]
          const rewards = TIER_PROMOTION_REWARDS[tier] ?? []
          const isCurrent = tier === currentTier
          return (
            <div
              key={tier}
              className="rounded-card p-3 transition-all hover:scale-[1.02]"
              style={{
                background: `linear-gradient(135deg, ${cfg.color}1A, transparent 80%), var(--color-bg2)`,
                border: isCurrent ? `1.5px solid ${cfg.color}` : `1px solid ${cfg.color}33`,
                boxShadow: isCurrent ? `0 0 24px -8px ${cfg.color}66` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[12px] font-semibold font-syne" style={{ color: cfg.color }}>
                  {cfg.label}
                </span>
                {isCurrent && (
                  <span className="text-[8px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded-full bg-brand-primary text-on-primary">
                    Você
                  </span>
                )}
              </div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted/80 mb-2 tabular-nums">
                Lv.{cfg.minLevel}–{cfg.maxLevel}
              </p>
              {rewards.length === 0 ? (
                <p className="text-[10px] text-text-muted leading-snug italic">Tier inicial</p>
              ) : (
                <ul className="space-y-1">
                  {rewards.map((r, i) => (
                    <li key={i} className="text-[10px] text-text-muted leading-snug">
                      · {summarizeReward(r)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function RewardsReferral({ code }: { code: string | null }) {
  const inviteUrl = code ? `https://apexy.app/i/${code}` : null

  return (
    <div className="px-6 md:px-8 py-6 border-t border-[var(--color-border)]">
      <div className="flex items-center gap-2 mb-3">
        <Share2 size={14} className="text-brand-orange" />
        <p className="text-[10px] uppercase tracking-widest text-brand-orange font-bold">
          Indique amigos · sem limite
        </p>
      </div>

      <p className="font-syne text-base font-extrabold text-text-primary leading-tight mb-4">
        Como funciona o programa de indicação
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        {/* Recompensa 1 — 1 amigo Pro pagante */}
        <div className="rounded-card border border-brand-primary/30 bg-brand-primary/5 p-4">
          <div className="flex items-start gap-3">
            <span className="font-syne text-2xl font-extrabold text-brand-primary tabular-nums leading-none mt-1">
              1
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-syne text-sm font-bold text-text-primary leading-tight">
                amigo seu vira Pro pagante
              </p>
              <p className="text-[11px] text-text-muted mt-1.5 leading-relaxed">
                Vale por cada amigo — não tem limite. Por amigo Pro, você ganha
                <strong className="text-brand-primary"> 30 dias Pro grátis</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Recompensa 2 — 3 amigos ativos */}
        <div className="rounded-card border border-brand-orange/30 bg-brand-orange/5 p-4">
          <div className="flex items-start gap-3">
            <span className="font-syne text-2xl font-extrabold text-brand-orange tabular-nums leading-none mt-1">
              3
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-syne text-sm font-bold text-text-primary leading-tight">
                amigos ativos no Apexy
              </p>
              <p className="text-[11px] text-text-muted mt-1.5 leading-relaxed">
                Quando 3 amigos seus completam o onboarding e usam o app, você
                ganha um <strong className="text-brand-orange">cupom de R$ 30 no marketplace</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Regra fina */}
      <div className="rounded-input border border-[var(--color-hairline)] bg-[var(--color-bg)]/30 px-3 py-2 mb-4 text-[11px] text-text-muted leading-relaxed">
        <strong className="text-text-primary">Importante:</strong> só cadastrar
        não conta. A recompensa só é liberada depois que o amigo (a) confirma o
        primeiro pagamento Pro — pra &quot;1 amigo vira Pro&quot; — ou (b) completa o
        onboarding e fica ativo — pra &quot;3 amigos ativos&quot;. Isso evita fraude e
        garante que sua indicação foi de verdade.
      </div>

      {/* Link de convite */}
      {inviteUrl ? (
        <div>
          <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold mb-1.5">
            Seu link pessoal
          </p>
          <div className="flex items-center gap-2 rounded-card border border-[var(--color-border)] bg-[var(--color-bg2)] px-4 py-2.5">
            <code className="text-xs text-text-primary truncate font-mono flex-1 min-w-0">
              {inviteUrl}
            </code>
          </div>
        </div>
      ) : (
        <p className="text-xs text-text-muted italic">
          Seu link pessoal é gerado quando você completa o onboarding.
        </p>
      )}
    </div>
  )
}
