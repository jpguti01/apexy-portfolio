'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Check,
  Clipboard,
  Droplets,
  Dumbbell,
  Flame,
  Globe2,
  Heart,
  LockKeyhole,
  Moon,
  Sparkles,
  Trophy,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import type { ChallengeIcon, UserChallenge } from '@/lib/challenges/queries'
import type { AchievementTier } from '@/lib/achievements/tiers'
import { TIER_CONFIG } from '@/lib/achievements/tiers'
import { TierSeal } from '@/components/patient/tier/tier-seal'
import { cn } from '@/lib/utils'

export interface ArenaRankRow {
  userId: string
  name: string
  avatarUrl: string | null
  score: number
  scoreLabel: string
  isMe: boolean
}

interface Props {
  challenges: UserChallenge[]
  leaderboard: ArenaRankRow[]
  referralCode: string | null
  currentTier: AchievementTier
  currentLevel: number
}

type ArenaTab = 'squad' | 'desafios' | 'eventos'

const ICONS: Record<ChallengeIcon, LucideIcon> = {
  water: Droplets,
  utensils: UtensilsCrossed,
  dumbbell: Dumbbell,
  flame: Flame,
  heart: Heart,
  moon: Moon,
  trophy: Trophy,
}

const METRIC_LINK: Record<string, string> = {
  water_ml_today: '/hoje#hydration',
  meals_completed_today: '/meu-plano?tab=dieta',
  workouts_week: '/meu-plano?tab=treino',
  checkin_days_week: '/hoje#checkin',
  sleep_7h_days_week: '/hoje#checkin',
  hydration_days_month: '/hoje#hydration',
}

const TAB_LABEL: Record<ArenaTab, string> = {
  squad: 'Squad',
  desafios: 'Desafios',
  eventos: 'Eventos',
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AP'
}

function challengeProgressText(challenge: UserChallenge) {
  const current = challenge.current
  const target = challenge.challenge.target_value
  if (challenge.challenge.metric === 'water_ml_today') {
    return `${(current / 1000).toFixed(1)}L / ${(target / 1000).toFixed(1)}L`
  }
  const unit =
    challenge.challenge.metric === 'workouts_week'
      ? 'treinos'
      : challenge.challenge.metric === 'meals_completed_today'
        ? 'refeicoes'
        : 'dias'
  return `${Math.floor(current)} / ${Math.floor(target)} ${unit}`
}

export function CompetitionArena({
  challenges,
  leaderboard,
  referralCode,
  currentTier,
  currentLevel,
}: Props) {
  const [tab, setTab] = useState<ArenaTab>('squad')
  const [copied, setCopied] = useState(false)
  const tierCfg = TIER_CONFIG[currentTier]
  const inviteUrl = referralCode ? `https://apexy.app/i/${referralCode}` : null
  const activeChallenges = useMemo(
    () => [...challenges].sort((a, b) => Number(b.completed) - Number(a.completed) || b.progress - a.progress).slice(0, 4),
    [challenges],
  )

  async function copyInvite() {
    if (!inviteUrl) return
    await navigator.clipboard?.writeText(inviteUrl)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <section className="mb-6 rounded-[28px] border border-[var(--color-border)] bg-[var(--material-card)] p-4 shadow-card md:p-5">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-1 inline-flex items-center gap-1.5 font-syne text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
            <Sparkles size={13} />
            Comunidade competitiva
          </p>
          <h2 className="font-syne text-2xl font-extrabold text-text-primary md:text-3xl">
            Arena Apexy
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-text-muted">
            Comece com amigos proximos competindo por treino, alimentacao e consistencia. Depois,
            o mesmo motor abre eventos publicos para qualquer pessoa entrar.
          </p>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto rounded-full border border-[var(--color-border)] bg-[var(--material-control)] p-1">
          {(['squad', 'desafios', 'eventos'] as ArenaTab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={cn(
                'rounded-full px-4 py-2 font-syne text-xs font-bold transition-all',
                tab === item ? 'bg-brand-primary text-on-primary shadow-glow' : 'text-text-muted hover:text-text-primary',
              )}
            >
              {TAB_LABEL[item]}
            </button>
          ))}
        </div>
      </div>

      {tab === 'squad' && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--material-control)] p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-syne text-lg font-extrabold text-text-primary">Liga dos amigos</p>
                <p className="text-xs text-text-muted">Pontuacao semanal: treinos, check-ins e hidratacao.</p>
              </div>
              <Link
                href="/voce/ranking?scope=amigos&period=semana"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 py-2 font-syne text-xs font-bold text-text-primary hover:bg-[var(--material-active)]"
              >
                Ranking <ArrowRight size={13} />
              </Link>
            </div>

            <div className="space-y-2">
              {leaderboard.length > 0 ? (
                leaderboard.map((row, index) => (
                  <ArenaRow key={row.userId} row={row} rank={index + 1} />
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--color-border)] p-6 text-center">
                  <Users className="mx-auto mb-2 text-text-muted" size={22} />
                  <p className="font-syne text-sm font-bold text-text-primary">Seu squad ainda esta vazio</p>
                  <p className="mt-1 text-xs text-text-muted">Convide amigos e transforme a semana em uma disputa saudavel.</p>
                </div>
              )}
            </div>
          </div>

          <div
            className="rounded-[24px] border p-4"
            style={{ borderColor: `${tierCfg.color}55`, background: `linear-gradient(135deg, ${tierCfg.color}18, transparent 70%), var(--material-control)` }}
          >
            <div className="mb-4 flex items-center gap-3">
              <TierSeal tier={currentTier} size={58} />
              <div>
                <p className="font-syne text-lg font-extrabold text-text-primary">Convite de temporada</p>
                <p className="text-xs text-text-muted">Lv.{currentLevel} · {tierCfg.label} · {tierCfg.identity}</p>
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-text-muted">Codigo</p>
              <p className="mt-1 font-syne text-2xl font-extrabold text-brand-primary tracking-[0.16em]">
                {referralCode ?? 'APEXY'}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={copyInvite}
                disabled={!inviteUrl}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2.5 font-syne text-xs font-bold text-text-primary disabled:opacity-50"
              >
                <Clipboard size={14} />
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={inviteUrl ? `https://wa.me/?text=${encodeURIComponent(`Bora competir comigo na Apexy: ${inviteUrl}`)}` : '#'}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-primary px-3 py-2.5 font-syne text-xs font-bold text-on-primary"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {tab === 'desafios' && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {activeChallenges.length > 0 ? (
            activeChallenges.map((challenge) => <ArenaChallengeCard key={challenge.challenge.id} challenge={challenge} />)
          ) : (
            <div className="rounded-[24px] border border-dashed border-[var(--color-border)] p-6 md:col-span-2 xl:col-span-4">
              <p className="font-syne text-sm font-bold text-text-primary">Nenhum desafio ativo agora</p>
              <p className="mt-1 text-xs text-text-muted">Quando novos desafios forem publicados, eles entram automaticamente aqui.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'eventos' && (
        <div className="grid gap-3 lg:grid-cols-3">
          <EventCard
            icon={Users}
            title="Sprint dos amigos"
            label="Privado"
            body="Crie uma janela de 7 dias para comparar check-ins, treinos e refeicoes com quem voce convidar."
            href="/voce/ranking?scope=amigos&period=semana"
          />
          <EventCard
            icon={Globe2}
            title="Open Apexy"
            label="Publico em breve"
            body="Evento mensal aberto para todos os usuarios com ranking global, badge publico e premios do ecossistema."
            href="/voce/ranking?scope=global&period=mes"
            locked
          />
          <EventCard
            icon={Trophy}
            title="Combo 3 pilares"
            label="Ciclo atual"
            body="Vence quem fechar treino, hidratacao e check-in no mesmo ciclo. Ideal para comunidades pequenas."
            href="/hoje"
          />
        </div>
      )}
    </section>
  )
}

function ArenaRow({ row, rank }: { row: ArenaRankRow; rank: number }) {
  return (
    <Link
      href={row.isMe ? '/voce' : `/voce/${row.userId}`}
      className={cn(
        'flex items-center gap-3 rounded-[18px] border p-3 transition-colors',
        row.isMe
          ? 'border-brand-primary/35 bg-brand-primary/[0.07]'
          : 'border-[var(--color-border)] bg-[var(--color-bg)]/30 hover:bg-[var(--material-active)]',
      )}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--material-control)] font-syne text-sm font-extrabold text-text-primary">
        {rank}
      </div>
      {row.avatarUrl ? (
        <img src={row.avatarUrl} alt={`Foto de ${row.name}`} className="h-10 w-10 rounded-full border border-[var(--color-border)] object-cover" />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-primary/25 bg-brand-primary/[0.08] font-syne text-xs font-bold text-brand-primary">
          {initials(row.name)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-syne text-sm font-bold text-text-primary">
          {row.name}
          {row.isMe && <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-brand-primary">voce</span>}
        </p>
        <p className="truncate text-[11px] text-text-muted">{row.scoreLabel}</p>
      </div>
      <div className="text-right">
        <p className="font-syne text-lg font-extrabold text-brand-primary">{row.score}</p>
        <p className="text-[10px] uppercase tracking-[0.12em] text-text-muted">pts</p>
      </div>
    </Link>
  )
}

function ArenaChallengeCard({ challenge }: { challenge: UserChallenge }) {
  const c = challenge.challenge
  const Icon = ICONS[c.icon]
  const pct = Math.max(0, Math.min(100, Math.round(challenge.progress * 100)))
  const href = METRIC_LINK[c.metric] ?? '/hoje'

  return (
    <div className="rounded-[22px] border border-[var(--color-border)] bg-[var(--material-control)] p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-brand-primary/[0.12] text-brand-primary">
          <Icon size={18} />
        </span>
        {challenge.completed && (
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-primary/30 bg-brand-primary/[0.08] px-2 py-1 font-syne text-[10px] font-bold text-brand-primary">
            <Check size={11} />
            Feito
          </span>
        )}
      </div>
      <p className="font-syne text-base font-extrabold text-text-primary">{c.title}</p>
      <p className="mt-1 min-h-[42px] text-xs leading-relaxed text-text-muted">{c.description}</p>
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="text-text-muted">{challengeProgressText(challenge)}</span>
          <span className="font-semibold text-brand-primary">{pct}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--material-active)]">
          <div className="h-full rounded-full bg-brand-primary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-syne text-[11px] font-bold text-text-muted">+{c.reward_xp} XP</span>
        <Link href={challenge.completed ? '/conquistas' : href} className="inline-flex items-center gap-1.5 rounded-full bg-text-primary px-3 py-1.5 font-syne text-[11px] font-bold text-app-bg">
          {challenge.completed ? 'Ver rank' : 'Continuar'} <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  )
}

function EventCard({
  icon: Icon,
  title,
  label,
  body,
  href,
  locked = false,
}: {
  icon: LucideIcon
  title: string
  label: string
  body: string
  href: string
  locked?: boolean
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group rounded-[24px] border border-[var(--color-border)] bg-[var(--material-control)] p-4 transition-all hover:-translate-y-0.5 hover:border-brand-primary/40',
        locked && 'opacity-75',
      )}
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-[15px] bg-brand-primary/[0.12] text-brand-primary">
          <Icon size={19} />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] px-2 py-1 font-syne text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
          {locked && <LockKeyhole size={11} />}
          {label}
        </span>
      </div>
      <p className="font-syne text-lg font-extrabold text-text-primary">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-text-muted">{body}</p>
      <span className="mt-4 inline-flex items-center gap-1.5 font-syne text-xs font-bold text-brand-primary">
        Abrir caminho <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
