"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Gift,
  Heart,
  Landmark,
  Lock,
  Loader2,
  Medal,
  MessageSquare,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Tier } from "@/lib/tiers";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import { RewardsOnboarding } from "./rewards-onboarding";
import { RewardsLeaderboard } from "./rewards-leaderboard";

// ============================================================================
// Tipos (mantidos sincronizados com lib/rewards/config.ts)
// ============================================================================

type RewardLevel = "bronze" | "prata" | "ouro" | "platina";

interface Balance {
  totalPoints: number;
  lifetimePoints: number;
  level: RewardLevel;
  levelPerk: string;
  multiplier: number;
  next: { next: RewardLevel | null; pointsToNext: number };
  referralCode: string | null;
  estimatedBRL: number;
}

interface ReferralStats {
  referralCode: string | null;
  invited: number;
  registered: number;
  converted: number;
  expired: number;
  totalCreditBRL: number;
  totalPointsEarned: number;
  bonusFreeMonthThreshold: number;
  bonusFreeMonthEligible: boolean;
}

interface MissionRow {
  id: string;
  kind: string;
  label: string;
  description: string;
  target: number;
  current: number;
  rewardPoints: number;
  status: 'active' | 'completed' | 'expired';
  completedAt: string | null;
  progressPct: number;
  isCustom: boolean;
  expiresAt: string | null;
  campaignId: string | null;
}

type EarnAction =
  | "consultation_paid"
  | "marketplace_lead"
  | "review_5_star"
  | "referral_converted"
  | "content_post"
  | "streak_30d"
  | "monthly_loyalty"
  | "onboarding_complete"
  | "admin_grant";

type RedeemRewardKey =
  | "apex_credits_50"
  | "marketplace_boost_7d"
  | "upgrade_master_30d"
  | "invoice_discount_50"
  | "badge_top_nutri"
  | "free_month"
  | "streak_freeze_1d";

interface EarningRow {
  id: string;
  action: EarnAction;
  base_points: number;
  multiplier: number;
  effective_points: number;
  created_at: string;
}

interface RedemptionRow {
  id: string;
  reward: RedeemRewardKey;
  cost_points: number;
  status: "active" | "consumed" | "expired" | "refunded";
  expires_at: string | null;
  created_at: string;
}

const ACTION_META: Record<EarnAction, { label: string; icon: LucideIcon; rgb: string }> = {
  consultation_paid: { label: "Consulta paga", icon: Heart, rgb: "239 68 68" },
  marketplace_lead: { label: "Paciente novo", icon: Users, rgb: "212 245 106" },
  review_5_star: { label: "Avaliação 5★", icon: Star, rgb: "234 179 8" },
  referral_converted: { label: "Indicação convertida", icon: UserPlus, rgb: "212 175 95" },
  content_post: { label: "Conteúdo publicado", icon: Sparkles, rgb: "var(--color-primary-rgb)" },
  streak_30d: { label: "Streak 30 dias", icon: TrendingUp, rgb: "168 85 247" },
  monthly_loyalty: { label: "Loyalty mensal", icon: Award, rgb: "212 245 106" },
  onboarding_complete: { label: "Onboarding completo", icon: Trophy, rgb: "245 158 11" },
  admin_grant: { label: "Bônus administrativo", icon: Coins, rgb: "180 130 80" },
};

const REWARD_META: Record<RedeemRewardKey, { label: string; description: string; cost: number; icon: LucideIcon; rgb: string; highlight?: boolean; tier: 'small' | 'stretch' | 'trophy' | 'trophyplus' | 'utility' }> = {
  streak_freeze_1d: { label: "Proteção de streak", description: "Anula 1 dia perdido nos próximos 30 dias. Útil pra quem está em streak alto e teme perder.", cost: 300, icon: Heart, rgb: "239 68 68", tier: 'utility' },
  apex_credits_50: { label: "+50 mensagens Apex", description: "Aumenta sua cota do Apex Clínico em 50 mensagens (válido 30d).", cost: 500, icon: MessageSquare, rgb: "var(--color-primary-rgb)", tier: 'small' },
  marketplace_boost_7d: { label: "Boost marketplace 7d", description: "Top do ranking do marketplace por 7 dias.", cost: 1500, icon: Rocket, rgb: "212 245 106", tier: 'stretch' },
  invoice_discount_50: { label: "R$ 50 desconto", description: "R$ 50 off na próxima fatura (cupom auto-aplicado, válido 90d).", cost: 2500, icon: Wallet, rgb: "234 179 8", highlight: true, tier: 'stretch' },
  badge_top_nutri: { label: "Badge Top Nutri", description: "Badge dourado permanente no seu perfil público + filtro Top Nutri no marketplace.", cost: 6000, icon: Award, rgb: "234 179 8", tier: 'trophy' },
  free_month: { label: "1 mês grátis", description: "Estende sua assinatura em 30 dias (Pro: R$ 79 / Master: R$ 199 de valor).", cost: 10000, icon: Gift, rgb: "168 85 247", highlight: true, tier: 'trophy' },
  upgrade_master_30d: { label: "Master por 30 dias", description: "Upgrade Pro → Master por 30 dias (R$ 199 de valor pleno). Maior recompensa do programa.", cost: 15000, icon: Crown, rgb: "168 85 247", tier: 'trophyplus' },
};

const LEVEL_META: Record<RewardLevel, { name: string; icon: LucideIcon; rgb: string; minPoints: number }> = {
  bronze: { name: "Bronze", icon: Award, rgb: "180 130 80", minPoints: 0 },
  prata: { name: "Prata", icon: Medal, rgb: "180 180 195", minPoints: 1000 },
  ouro: { name: "Ouro", icon: Trophy, rgb: "234 179 8", minPoints: 5000 },
  platina: { name: "Platina", icon: Gem, rgb: "212 245 106", minPoints: 20000 },
};

const ACHIEVEMENT_ICON_BY_KIND: Record<string, LucideIcon> = {
  first_paid: Target,
  consultations_50: Medal,
  consultations_500: Landmark,
  first_5_star: Star,
  five_stars_10: Sparkles,
  referrals_5: UserPlus,
  streak_30: Flame,
  platina_reached: Gem,
};

const LEVEL_ORDER: RewardLevel[] = ["bronze", "prata", "ouro", "platina"];

const LEVEL_MATERIAL: Record<RewardLevel, { surface: string; beam: string; metal: string; shadow: string }> = {
  bronze: {
    surface: "var(--reward-level-bronze-surface)",
    beam: "linear-gradient(90deg, rgb(180 130 80), rgb(245 135 74), rgb(212 175 95))",
    metal: "var(--reward-level-bronze-metal)",
    shadow: "var(--reward-level-bronze-shadow)",
  },
  prata: {
    surface: "var(--reward-level-prata-surface)",
    beam: "linear-gradient(90deg, rgb(115 120 132), rgb(232 235 244), rgb(154 160 176))",
    metal: "var(--reward-level-prata-metal)",
    shadow: "var(--reward-level-prata-shadow)",
  },
  ouro: {
    surface: "var(--reward-level-ouro-surface)",
    beam: "linear-gradient(90deg, rgb(180 130 80), rgb(255 220 112), rgb(234 179 8))",
    metal: "var(--reward-level-ouro-metal)",
    shadow: "var(--reward-level-ouro-shadow)",
  },
  platina: {
    surface: "var(--reward-level-platina-surface)",
    beam: "linear-gradient(90deg, rgb(var(--color-primary-rgb)), rgb(180 255 240), rgb(168 85 247))",
    metal: "var(--reward-level-platina-metal)",
    shadow: "var(--reward-level-platina-shadow)",
  },
};

// ============================================================================
// Página
// ============================================================================

interface CampaignBanner {
  id: string;
  name: string;
  description: string | null;
  bannerText: string | null;
  bannerRgb: string;
  endsAt: string;
  multiplierAction: string | null;
  multiplierValue: number | null;
  discountReward: string | null;
  discountPct: number | null;
}

interface AchievementRow {
  kind: string;
  title: string;
  description: string;
  hint: string;
  rgb: string;
  category: 'consultations' | 'reviews' | 'referrals' | 'engagement' | 'milestone';
  rewardPoints: number;
  unlocked: boolean;
  unlockedAt: string | null;
  progressCurrent: number;
  progressTarget: number;
}

const SHAREABLE_CATEGORIES: AchievementRow['category'][] = ['consultations', 'milestone'];

interface StreakInfo {
  current: number;
  longest: number;
  nextThreshold: { days: number; bonusPoints: number } | null;
  daysToNextThreshold: number;
  autoFreezeEnabled: boolean;
}

interface Props {
  balance: Balance | null;
  tier: Tier;
  referralStats: ReferralStats;
  missions: MissionRow[];
  banner?: CampaignBanner | null;
  achievements?: AchievementRow[];
  /** Necessário pra montar URLs de share das achievements. */
  doctorId?: string;
  streak?: StreakInfo;
  earnings: EarningRow[];
  redemptions: RedemptionRow[];
}

export function RewardsDashboard({ balance, tier, referralStats, missions, banner, achievements, doctorId, streak, earnings, redemptions }: Props) {
  if (!balance) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-1">Apex Rewards</h1>
        <p className="text-sm text-text-muted">Saldo indisponível.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 py-8 space-y-6">
      <RewardsOnboarding />
      <Header />
      {banner && <CampaignBannerCard banner={banner} />}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)] gap-5">
        <BalanceHero balance={balance} tier={tier} />
        <WeeklyDropCard missions={missions} balance={balance} />
      </div>
      <MissionsCard missions={missions} />
      <LevelTrack balance={balance} />
      {streak && <StreakCard streak={streak} />}
      {achievements && achievements.length > 0 && <AchievementsCard achievements={achievements} doctorId={doctorId} />}
      <RewardsLeaderboard />
      <RedeemCatalog balance={balance} />
      <ReferralCard stats={referralStats} />
      <HistoryTabs earnings={earnings} redemptions={redemptions} />
    </div>
  );
}

function StreakCard({ streak }: { streak: StreakInfo }) {
  const [autoFreeze, setAutoFreeze] = useState(streak.autoFreezeEnabled);
  const [saving, setSaving] = useState(false);
  const eligible = streak.current >= 7;
  const visibleDays = Math.max(7, Math.min(14, streak.nextThreshold?.days ?? 7));

  async function toggle() {
    if (saving) return;
    const newValue = !autoFreeze;
    setSaving(true);
    setAutoFreeze(newValue); // optimistic
    try {
      const res = await fetch('/api/rewards/auto-freeze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: newValue }),
      });
      if (!res.ok) {
        setAutoFreeze(!newValue); // revert
      }
    } catch {
      setAutoFreeze(!newValue);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/85 p-5 backdrop-blur-xl">
      <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 translate-x-1/3 -translate-y-1/2 rounded-full bg-red-500/10 blur-3xl" />
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <ApexyIconBadge icon={Flame} tone={streak.current >= 7 ? "red" : "slate"} size="xs" />
            <p className="text-sm font-semibold text-text-primary">Login streak</p>
          </div>
          <p className="text-xs text-text-muted">
            {streak.current === 0
              ? 'Sem streak ativo. Comece logando hoje.'
              : `${streak.current} ${streak.current === 1 ? 'dia' : 'dias'} consecutivos · recorde ${streak.longest}`}
            {streak.nextThreshold && (
              <> · faltam <strong className="text-text-primary">{streak.daysToNextThreshold}</strong> pra próximo bônus (+{streak.nextThreshold.bonusPoints} pts)</>
            )}
          </p>
        </div>
        <p
          className="text-3xl font-bold tabular-nums leading-none flex-shrink-0"
          style={{ letterSpacing: '0', color: streak.current >= 7 ? 'rgb(239 68 68)' : 'var(--color-muted)' }}
        >
          {streak.current}
        </p>
      </div>

      {/* Auto-freeze toggle (visível, mas só efetivo com streak ≥ 7) */}
      <div className="mb-4 rounded-card theme-subpanel p-3">
        <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-widest text-text-muted">
          <span>Calendário de energia</span>
          <span>{streak.current > 0 ? "Hoje pulsando" : "Comece hoje"}</span>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${visibleDays}, minmax(0, 1fr))` }}>
          {Array.from({ length: visibleDays }).map((_, index) => {
            const active = index < Math.min(streak.current, visibleDays);
            const today = active && index === Math.min(streak.current, visibleDays) - 1;
            return (
              <span
                key={index}
                className={`h-4 rounded-full transition-all duration-500 ${today ? "animate-pulse" : ""}`}
                style={{
                  background: active
                    ? "linear-gradient(180deg, rgb(248 113 113), rgb(239 68 68))"
                    : "var(--theme-progress-track)",
                  boxShadow: active ? "0 0 18px rgb(239 68 68 / 0.38)" : "inset 0 0 0 1px var(--theme-border-soft)",
                }}
              />
            );
          })}
        </div>
      </div>

      <div
        className="rounded-input border p-3 flex items-center justify-between gap-3"
        style={{
          borderColor: autoFreeze ? 'rgb(239 68 68 / 0.4)' : 'var(--color-border)',
          background: autoFreeze ? 'rgb(239 68 68 / 0.05)' : 'transparent',
        }}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text-primary mb-0.5 inline-flex items-center gap-1"><ShieldCheck size={12} className="text-red-400" />Protecao automatica</p>
          <p className="text-[11px] text-text-muted leading-relaxed">
            {eligible
              ? 'Ativa quando você atinge streak ≥ 7 dias. Se perder 1 dia, gasta 300 pts automaticamente pra preservar.'
              : 'Disponível com streak ≥ 7 dias. Continue logando pra desbloquear.'}
          </p>
        </div>
        <button
          onClick={toggle}
          disabled={saving || !eligible}
          aria-pressed={autoFreeze}
          className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-40 flex-shrink-0"
          style={{
            background: autoFreeze ? 'rgb(239 68 68)' : 'var(--material-active)',
          }}
          title={!eligible ? 'Disponível a partir de 7 dias de streak' : autoFreeze ? 'Desativar' : 'Ativar'}
        >
          <span
            className="inline-block h-5 w-5 transform rounded-full bg-white transition-transform"
            style={{ transform: autoFreeze ? 'translateX(22px)' : 'translateX(2px)' }}
          />
        </button>
      </div>
    </div>
  );
}

function AchievementsCard({ achievements, doctorId }: { achievements: AchievementRow[]; doctorId?: string }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const total = achievements.length;
  const totalPts = achievements
    .filter((a) => a.unlocked)
    .reduce((s, a) => s + a.rewardPoints, 0);

  return (
    <div className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/85 backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-primary/60 to-transparent" />
      <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Award size={14} className="text-brand-primary" />
            <p className="text-sm font-semibold text-text-primary">Conquistas</p>
          </div>
          <p className="text-xs text-text-muted">
            Marcos vitalícios — desbloqueados ficam permanentes no seu perfil.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest text-text-muted">Desbloqueadas</p>
          <p className="text-lg font-bold text-text-primary tabular-nums leading-none mt-0.5">
            {unlockedCount}/<span className="text-text-muted">{total}</span>
          </p>
          {totalPts > 0 && (
            <p className="text-[10px] text-brand-primary mt-0.5">
              +{totalPts.toLocaleString('pt-BR')} pts ganhos
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 p-4">
        {achievements.map((a) => (
          <AchievementBadge key={a.kind} achievement={a} doctorId={doctorId} />
        ))}
      </div>
    </div>
  );
}

function AchievementBadge({ achievement: a, doctorId }: { achievement: AchievementRow; doctorId?: string }) {
  const canShare = a.unlocked && doctorId && SHAREABLE_CATEGORIES.includes(a.category);
  const progressPct = a.progressTarget > 0
    ? Math.min(100, (a.progressCurrent / a.progressTarget) * 100)
    : 0;
  // Mostra progress bar só pra achievements lockadas com progresso > 0
  const showProgress = !a.unlocked && a.progressCurrent > 0 && a.progressTarget > 1;

  return (
    <div
      className="group relative min-h-[150px] overflow-hidden rounded-card border p-3 text-center transition-all duration-500 hover:-translate-y-1 hover:[transform:perspective(800px)_rotateX(3deg)_rotateY(-4deg)_translateY(-4px)]"
      style={{
        borderColor: a.unlocked ? `rgb(${a.rgb} / 0.4)` : showProgress ? `rgb(${a.rgb} / 0.2)` : 'var(--color-border)',
        background: a.unlocked
          ? `radial-gradient(circle at 50% 0%, rgb(${a.rgb} / 0.18), transparent 36%), linear-gradient(145deg, rgb(${a.rgb} / 0.08), var(--theme-subpanel-bg-strong) 72%)`
          : "var(--theme-subpanel-bg)",
        opacity: a.unlocked ? 1 : 0.72,
        boxShadow: a.unlocked ? `0 20px 70px -55px rgb(${a.rgb} / 0.85)` : undefined,
      }}
      title={
        a.unlocked
          ? `${a.title} · Desbloqueado ${a.unlockedAt ? new Date(a.unlockedAt).toLocaleDateString('pt-BR') : ''} · +${a.rewardPoints} pts`
          : `${a.title} · ${a.hint}${showProgress ? ` · ${a.progressCurrent}/${a.progressTarget}` : ''}`
      }
    >
      <div
        className="relative mb-2 flex justify-center"
        style={!a.unlocked ? { filter: showProgress ? 'grayscale(0.5)' : 'grayscale(0.8)' } : undefined}
      >
        <span
          aria-hidden
          className="absolute top-1/2 h-14 w-14 -translate-y-1/2 rounded-full blur-xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: `rgb(${a.rgb} / ${a.unlocked ? "0.2" : "0.08"})` }}
        />
        <ApexyIconBadge
          icon={a.unlocked ? ACHIEVEMENT_ICON_BY_KIND[a.kind] ?? Trophy : Lock}
          rgb={a.rgb}
          tone={apexyIconToneFromRgb(a.rgb)}
          size="xl"
          active={a.unlocked}
          className="mx-auto transition-transform duration-500 group-hover:scale-110"
        />
      </div>
      <p
        className={`text-xs font-semibold mb-0.5 leading-tight ${a.unlocked ? '' : 'text-text-muted'}`}
        style={a.unlocked ? { color: `rgb(${a.rgb})` } : undefined}
      >
        {a.title}
      </p>
      <p className="text-[10px] text-text-muted/80 leading-tight line-clamp-1 transition-all duration-300 group-hover:line-clamp-3">
        {a.unlocked ? a.description : a.hint}
      </p>

      {/* Progress bar pra lockadas com progresso */}
      {showProgress && (
        <div className="mt-2 space-y-1">
          <div className="h-1 rounded-full bg-[var(--material-active)] overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${progressPct}%`,
                background: `rgb(${a.rgb} / 0.7)`,
              }}
            />
          </div>
          <p className="text-[10px] font-medium tabular-nums" style={{ color: `rgb(${a.rgb})` }}>
            {a.progressCurrent.toLocaleString('pt-BR')}/{a.progressTarget.toLocaleString('pt-BR')}
          </p>
        </div>
      )}

      <p
        className="text-[10px] font-semibold mt-1.5 tabular-nums"
        style={{ color: a.unlocked ? `rgb(${a.rgb})` : 'var(--color-muted)' }}
      >
        +{a.rewardPoints.toLocaleString('pt-BR')} pts
      </p>
      {canShare && <ShareAchievementButton kind={a.kind} title={a.title} doctorId={doctorId!} rgb={a.rgb} />}
    </div>
  );
}

function ShareAchievementButton({ kind, title, doctorId, rgb }: { kind: string; title: string; doctorId: string; rgb: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${typeof window !== 'undefined' ? window.location.origin : 'https://apexy.com.br'}/share/achievement/${doctorId}/${kind}`;
    const text = `Acabei de desbloquear "${title}" no Apex Rewards`;
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await (navigator as Navigator & { share: (data: ShareData) => Promise<void> }).share({
          title: `${title} — Apex Rewards`,
          text,
          url,
        });
        return;
      } catch {
        /* fallback abaixo */
      }
    }
    // Fallback: copia URL
    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank');
    }
  }

  return (
    <button
      onClick={share}
      className="mt-2 w-full text-[10px] font-semibold rounded-input px-2 py-1 transition-colors"
      style={{
        background: `rgb(${rgb} / 0.15)`,
        border: `1px solid rgb(${rgb} / 0.3)`,
        color: `rgb(${rgb})`,
      }}
    >
      {copied ? 'Link copiado!' : 'Compartilhar'}
    </button>
  );
}

function CampaignBannerCard({ banner }: { banner: CampaignBanner }) {
  const endsAt = new Date(banner.endsAt);
  const now = Date.now();
  const daysLeft = Math.max(0, Math.ceil((endsAt.getTime() - now) / 86400_000));

  return (
    <div
      className="rounded-card border p-5 md:p-6 relative overflow-hidden"
      style={{
        borderColor: `rgb(${banner.bannerRgb} / 0.45)`,
        background: `linear-gradient(135deg, rgb(${banner.bannerRgb} / 0.18), rgb(${banner.bannerRgb} / 0.04) 60%, var(--color-surface))`,
        boxShadow: `0 0 32px -10px rgb(${banner.bannerRgb} / 0.4)`,
      }}
    >
      <div className="flex items-start gap-4">
        <span
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, rgb(${banner.bannerRgb} / 0.3), rgb(${banner.bannerRgb} / 0.1))`,
            border: `1px solid rgb(${banner.bannerRgb} / 0.45)`,
            color: `rgb(${banner.bannerRgb})`,
          }}
        >
          <Sparkles size={18} strokeWidth={1.85} />
        </span>
        <div className="flex-1 min-w-0">
          <p
            className="text-[10px] uppercase tracking-widest font-bold mb-1"
            style={{ color: `rgb(${banner.bannerRgb})` }}
          >
            Campanha ativa
          </p>
          <p className="text-base font-semibold text-text-primary mb-1">{banner.bannerText}</p>
          {banner.description && (
            <p className="text-xs text-text-muted leading-relaxed">{banner.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-3 mt-3">
            {banner.multiplierValue && banner.multiplierValue > 1 && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1"
                style={{
                  background: `rgb(${banner.bannerRgb} / 0.15)`,
                  color: `rgb(${banner.bannerRgb})`,
                }}
              >
                {banner.multiplierValue}× pts em{' '}
                {banner.multiplierAction === 'all' ? 'todas as ações' : actionShortLabel(banner.multiplierAction)}
              </span>
            )}
            {banner.discountReward && banner.discountPct && (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-bold rounded-full px-2.5 py-1"
                style={{
                  background: `rgb(${banner.bannerRgb} / 0.15)`,
                  color: `rgb(${banner.bannerRgb})`,
                }}
              >
                {banner.discountPct}% off em {rewardShortLabel(banner.discountReward)}
              </span>
            )}
            <span className="text-[11px] text-text-muted">
              Termina em {daysLeft} {daysLeft === 1 ? 'dia' : 'dias'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function actionShortLabel(action: string | null): string {
  const map: Record<string, string> = {
    consultation_paid: 'consultas',
    marketplace_lead: 'pacientes do marketplace',
    review_5_star: 'avaliações 5★',
    referral_converted: 'indicações',
    content_post: 'conteúdo',
  };
  return map[action ?? ''] ?? 'ações';
}

function rewardShortLabel(reward: string): string {
  const map: Record<string, string> = {
    apex_credits_50: '+50 mensagens Apex',
    marketplace_boost_7d: 'boost 7d',
    upgrade_master_30d: 'Master 30d',
    invoice_discount_50: 'R$ 50 desconto',
    badge_top_nutri: 'badge Top Nutri',
    free_month: '1 mês grátis',
  };
  return map[reward] ?? reward;
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    let raf = 0;

    function tick(now: number) {
      const elapsed = Math.min(1, (now - startedAt) / 520);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(value * eased));
      if (elapsed < 1) raf = requestAnimationFrame(tick);
      else setDisplay(value);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{display.toLocaleString("pt-BR")}</>;
}

// ----------------------------------------------------------------------------
// Missões semanais
// ----------------------------------------------------------------------------

function WeeklyDropCard({ missions, balance }: { missions: MissionRow[]; balance: Balance }) {
  const completedCount = missions.filter((m) => m.status === "completed").length;
  const total = missions.length || 3;
  const allDone = missions.length > 0 && completedCount === missions.length;
  const missing = Math.max(0, total - completedCount);
  const levelMeta = LEVEL_META[balance.level];

  return (
    <div
      className="group relative overflow-hidden rounded-card border p-5 transition-all duration-500 hover:-translate-y-1"
      style={{
        borderColor: allDone ? "rgb(var(--color-primary-rgb) / 0.52)" : `rgb(${levelMeta.rgb} / 0.28)`,
        background: allDone
          ? "var(--reward-weekly-surface-complete)"
          : `radial-gradient(circle at 80% 10%, rgb(${levelMeta.rgb} / 0.13), transparent 34%), var(--reward-weekly-surface)`,
        boxShadow: allDone ? "var(--reward-weekly-shadow-complete)" : "var(--reward-weekly-shadow)",
      }}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand-primary-soft-20 blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      <div className="relative flex h-full flex-col justify-between gap-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <ApexyIconBadge icon={Gift} tone={allDone ? "lime" : "slate"} size="sm" active={allDone} />
              <span className="text-[10px] uppercase tracking-widest text-text-muted">Lucky Drop semanal</span>
            </div>
            <h2 className="text-xl font-bold leading-tight text-text-primary">
              {allDone ? "Baú liberado para abrir." : `${missing} missão${missing === 1 ? "" : "ões"} para liberar o baú.`}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-text-muted">
              Complete as missões da semana para ganhar um drop visual com pontos bônus, boost ou desconto surpresa.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest text-text-muted">Semana</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-text-primary">{completedCount}/{total}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: total }).map((_, index) => {
            const active = index < completedCount;
            return (
              <span
                key={index}
                className={`h-2 rounded-full transition-all duration-500 ${active ? "shadow-[0_0_18px_rgb(var(--color-primary-rgb)/0.55)]" : ""}`}
                style={{ background: active ? "rgb(var(--color-primary-rgb))" : "var(--theme-progress-track)" }}
              />
            );
          })}
        </div>

        <button
          type="button"
          disabled={!allDone}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-input border px-4 text-sm font-bold transition-all duration-300 enabled:hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-45"
          style={{
            background: allDone ? "linear-gradient(135deg, rgb(var(--color-primary-rgb)), rgb(180 255 210))" : "var(--material-control)",
            borderColor: allDone ? "rgb(var(--color-primary-rgb) / 0.45)" : "var(--color-border)",
            color: allDone ? "#06100b" : "var(--color-muted)",
          }}
        >
          <Sparkles size={15} />
          {allDone ? "Abrir baú da semana" : "Bloqueado"}
        </button>
      </div>
    </div>
  );
}

function MissionsCard({ missions }: { missions: MissionRow[] }) {
  if (missions.length === 0) {
    return (
      <div className="bg-surface border border-[var(--color-border)] rounded-card p-5">
        <div className="flex items-center gap-2 mb-2">
          <Rocket size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Missões da semana</p>
        </div>
        <p className="text-xs text-text-muted">Suas missões serão geradas no próximo acesso. Atualize a página em 1-2 minutos.</p>
      </div>
    );
  }

  const completedCount = missions.filter((m) => m.status === 'completed').length;
  const activeCount = missions.filter((m) => m.status === 'active').length;
  const totalReward = missions.reduce((s, m) => s + m.rewardPoints, 0);
  const earnedReward = missions
    .filter((m) => m.status === 'completed')
    .reduce((s, m) => s + m.rewardPoints, 0);
  const completionPct = Math.round((completedCount / Math.max(missions.length, 1)) * 100);
  const missionSubtitle =
    completedCount === missions.length
      ? "Semana fechada. O próximo ciclo abre na segunda-feira."
      : completedCount === 0
      ? "Escolha uma missão para começar. O progresso reinicia toda segunda-feira."
      : `${completedCount} de ${missions.length} completas. Continue para liberar o Lucky Drop.`;

  return (
    <div className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/85 backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-primary/60 to-transparent" />
      <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Rocket size={14} className="text-brand-primary" />
            <p className="text-sm font-semibold text-text-primary">Missões da semana</p>
          </div>
          <p className="text-xs text-text-muted">{missionSubtitle}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-[10px] uppercase tracking-widest text-text-muted">Concluídas</p>
          <p className="text-lg font-bold text-text-primary tabular-nums leading-none mt-0.5">
            {completedCount}/<span className="text-text-muted">{missions.length}</span>
          </p>
          {earnedReward > 0 && (
            <p className="text-[10px] text-brand-primary mt-0.5">
              +{earnedReward.toLocaleString('pt-BR')} / {totalReward.toLocaleString('pt-BR')} pts
            </p>
          )}
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="h-1.5 overflow-hidden rounded-full theme-progress-track">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-primary via-[#d4f56a] to-[#a855f7] transition-all duration-700"
            style={{ width: `${completionPct}%`, boxShadow: completedCount === missions.length ? "0 0 22px rgb(var(--color-primary-rgb) / 0.58)" : undefined }}
          />
        </div>
      </div>

      <div className="grid gap-3 p-5">
        {missions.map((m) => (
          <MissionRow key={m.id} mission={m} />
        ))}
      </div>

      {activeCount === 0 && completedCount === missions.length && (
        <div className="px-5 py-3 bg-brand-primary-soft-10 text-xs text-brand-primary text-center font-medium">
          Semana completa. O Lucky Drop já está liberado e o próximo ciclo abre na segunda-feira.
        </div>
      )}
    </div>
  );
}

function MissionRow({ mission }: { mission: MissionRow }) {
  const isComplete = mission.status === 'completed';
  const isExpired = mission.status === 'expired';
  const progress = isComplete ? 100 : Math.min(100, mission.progressPct);
  const isCustom = mission.isCustom;
  // Cor especial pra missões custom (roxo da campanha)
  const accentRgb = isCustom ? '168 85 247' : 'var(--color-primary-rgb)';

  return (
    <div
      className={`group rounded-card border px-4 py-3.5 flex items-start gap-3 transition-all duration-300 hover:-translate-y-0.5 ${isExpired ? 'opacity-50' : ''}`}
      style={{
        borderColor: isComplete ? 'rgb(var(--color-primary-rgb) / 0.38)' : isCustom ? 'rgb(168 85 247 / 0.28)' : 'var(--color-border)',
        background: isComplete
          ? 'linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.08), var(--theme-subpanel-bg-strong))'
          : isCustom
          ? 'linear-gradient(135deg, rgb(168 85 247 / 0.08), var(--theme-subpanel-bg-strong))'
          : 'var(--theme-subpanel-bg)',
        boxShadow: isComplete ? '0 18px 48px -42px rgb(var(--color-primary-rgb) / 0.8)' : undefined,
      }}
    >
      <span
        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{
          background: isComplete
            ? 'rgb(212 245 106 / 0.15)'
            : isCustom
            ? 'rgb(168 85 247 / 0.15)'
            : 'var(--material-active)',
          border: isComplete
            ? '1px solid rgb(212 245 106 / 0.4)'
            : isCustom
            ? '1px solid rgb(168 85 247 / 0.4)'
            : '1px solid var(--color-border)',
          color: isComplete
            ? 'rgb(212 245 106)'
            : isCustom
            ? 'rgb(168 85 247)'
            : 'var(--color-muted)',
        }}
      >
        {isComplete ? <Check size={14} strokeWidth={2.5} /> : isCustom ? <Sparkles size={13} /> : <Trophy size={13} />}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className={`text-sm font-medium truncate ${isComplete ? 'text-text-muted line-through' : 'text-text-primary'}`}>
              {mission.label}
            </p>
            {isCustom && !isComplete && (
              <span
                className="inline-flex items-center text-[9px] uppercase tracking-wider font-bold rounded-full px-1.5 py-0.5 flex-shrink-0"
                style={{
                  background: 'rgb(168 85 247 / 0.15)',
                  color: 'rgb(168 85 247)',
                }}
              >
                Especial
              </span>
            )}
          </div>
          <p
            className="text-sm font-semibold tabular-nums whitespace-nowrap"
            style={{ color: isComplete ? 'rgb(212 245 106)' : `rgb(${accentRgb})` }}
          >
            +{mission.rewardPoints.toLocaleString('pt-BR')} pts
          </p>
        </div>
        {isCustom && mission.description && !isComplete && (
          <p className="text-[11px] text-text-muted mb-1.5 leading-relaxed">{mission.description}</p>
        )}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-[var(--material-active)] overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${progress}%`,
                background: isComplete
                  ? 'linear-gradient(90deg, rgb(212 245 106), rgb(212 245 106 / 0.8))'
                  : `linear-gradient(90deg, rgb(${accentRgb}), rgb(${accentRgb} / 0.8))`,
              }}
            />
          </div>
          <span className="text-[10px] text-text-muted tabular-nums whitespace-nowrap">
            {mission.current}/{mission.target}
          </span>
        </div>
        {isCustom && mission.expiresAt && !isComplete && (
          <p className="text-[10px] text-text-muted/70 mt-1">
            Termina em {new Date(mission.expiresAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
          </p>
        )}
      </div>
    </div>
  );
}

function Header() {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Coins size={16} className="text-brand-primary drop-shadow-[0_0_12px_rgb(var(--color-primary-rgb)/0.45)]" />
          <h1 className="text-2xl font-bold text-text-primary">Apex Rewards</h1>
        </div>
        <p className="text-sm text-text-muted max-w-2xl">
          Programa de pontos, missões e benefícios reais para acelerar sua operação sem parecer uma tela de planilha.
        </p>
      </div>
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-primary-soft-20 bg-brand-primary-soft-10 px-3 py-1.5 text-[11px] font-semibold text-brand-primary">
        <Sparkles size={12} />
        Multiplicador por plano + nível
      </span>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Hero — saldo + nível + multiplicador
// ----------------------------------------------------------------------------

function BalanceHero({ balance, tier }: { balance: Balance; tier: Tier }) {
  const levelMeta = LEVEL_META[balance.level];
  const material = LEVEL_MATERIAL[balance.level];
  const next = balance.next.next;
  const currentMin = levelMeta.minPoints;
  const nextMin = next ? LEVEL_META[next].minPoints : Math.max(balance.lifetimePoints, currentMin + 1);
  const progress = next
    ? Math.min(100, Math.max(0, ((balance.lifetimePoints - currentMin) / Math.max(nextMin - currentMin, 1)) * 100))
    : 100;

  return (
    <div
      className="group relative overflow-hidden rounded-card border p-6 md:p-8 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.008]"
      style={{
        borderColor: `rgb(${levelMeta.rgb} / 0.45)`,
        background: material.surface,
        boxShadow: material.shadow,
      }}
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl" style={{ background: `rgb(${levelMeta.rgb} / 0.18)` }} />
        <div className="absolute left-0 top-0 h-px w-full" style={{ background: material.beam }} />
      </div>
      <div className="relative grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ApexyIconBadge
              icon={levelMeta.icon}
              rgb={levelMeta.rgb}
              tone={apexyIconToneFromRgb(levelMeta.rgb)}
              size="sm"
              active
            />
            <span className="text-[10px] uppercase tracking-widest text-text-muted">Saldo atual · Nível {levelMeta.name}</span>
          </div>
          <p
            className="text-5xl md:text-6xl font-bold text-text-primary leading-none mb-1 tabular-nums"
            style={{ letterSpacing: "-0.03em" }}
          >
            <AnimatedNumber value={balance.totalPoints} />
            <span className="text-2xl text-text-muted font-normal ml-2">pts</span>
          </p>
          <p className="text-xs text-text-muted">
            ≈ R$ {balance.estimatedBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} em créditos · lifetime {balance.lifetimePoints.toLocaleString("pt-BR")} pts
          </p>
          <div className="mt-5 max-w-xl">
            <div className="mb-2 flex items-center justify-between text-[11px] text-text-muted">
              <span>Energia do nível</span>
              <span>{next ? `${balance.next.pointsToNext.toLocaleString("pt-BR")} pts para ${LEVEL_META[next].name}` : "Nível máximo ativo"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full theme-progress-track shadow-inner">
              <div
                className="h-full rounded-full transition-all duration-700 group-hover:brightness-125"
                style={{
                  width: `${progress}%`,
                  background: material.beam,
                  boxShadow: `0 0 22px rgb(${levelMeta.rgb} / 0.46)`,
                }}
              />
            </div>
          </div>
        </div>

        <div
          className="rounded-card p-4 min-w-[190px] text-center md:text-left backdrop-blur-xl transition-transform duration-500 group-hover:translate-x-1"
          style={{
            background: `linear-gradient(135deg, rgb(${levelMeta.rgb} / 0.14), var(--theme-subpanel-bg-strong) 72%)`,
            border: `1px solid rgb(${levelMeta.rgb} / 0.32)`,
          }}
        >
          <p className="text-[10px] uppercase tracking-widest text-text-muted">Multiplicador</p>
          <p
            className="text-3xl font-bold leading-none mt-1"
            style={{ color: material.metal, letterSpacing: "-0.02em" }}
          >
            {balance.multiplier}×
          </p>
          <p className="text-[11px] text-text-muted mt-1.5 leading-snug">
            no plano <span className="text-text-primary capitalize">{tier}</span> {balance.level !== "bronze" && `+ bônus ${balance.level}`}
          </p>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Track de nível com progress bar
// ----------------------------------------------------------------------------

function LevelTrack({ balance }: { balance: Balance }) {
  const currentMin = LEVEL_META[balance.level].minPoints;
  const next = balance.next.next;
  const nextMin = next ? LEVEL_META[next].minPoints : currentMin;
  const progress = next
    ? Math.min(100, ((balance.lifetimePoints - currentMin) / Math.max(nextMin - currentMin, 1)) * 100)
    : 100;

  return (
    <div className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/85 p-5 backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand-primary/70 to-transparent" />
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={14} className="text-brand-primary" />
        <p className="text-sm font-semibold text-text-primary">Progresso de nível</p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {LEVEL_ORDER.map((lvl) => {
          const meta = LEVEL_META[lvl];
          const reached = balance.lifetimePoints >= meta.minPoints;
          const isCurrent = balance.level === lvl;
          return (
            <div
              key={lvl}
              className="min-h-[108px] rounded-card border bg-[var(--theme-subpanel-bg)] p-3 text-center transition-all duration-300 hover:-translate-y-0.5"
              style={{
                borderColor: isCurrent
                  ? `rgb(${meta.rgb} / 0.5)`
                  : reached
                  ? `rgb(${meta.rgb} / 0.25)`
                  : "var(--color-border)",
                background: isCurrent
                  ? `linear-gradient(135deg, rgb(${meta.rgb} / 0.1), transparent 80%)`
                  : "transparent",
                opacity: reached ? 1 : 0.5,
              }}
            >
              <ApexyIconBadge
                icon={meta.icon}
                rgb={meta.rgb}
                tone={apexyIconToneFromRgb(meta.rgb)}
                size="sm"
                active={isCurrent}
                className="mx-auto mb-1"
              />
              <p
                className="text-xs font-semibold"
                style={{ color: reached ? `rgb(${meta.rgb})` : "var(--color-muted)" }}
              >
                {meta.name}
              </p>
              <p className="text-[10px] text-text-muted/80 tabular-nums">
                {meta.minPoints.toLocaleString("pt-BR")}+
              </p>
            </div>
          );
        })}
      </div>

      {next && (
        <>
          <div className="flex items-center justify-between text-[11px] text-text-muted mb-1.5">
            <span>{balance.lifetimePoints.toLocaleString("pt-BR")} / {nextMin.toLocaleString("pt-BR")} pts</span>
            <span>
              <strong style={{ color: `rgb(${LEVEL_META[next].rgb})` }}>{balance.next.pointsToNext.toLocaleString("pt-BR")}</strong> pts pra {LEVEL_META[next].name}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--material-active)] overflow-hidden">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${progress}%`,
                background: `linear-gradient(90deg, rgb(${LEVEL_META[balance.level].rgb}), rgb(${LEVEL_META[next].rgb}))`,
              }}
            />
          </div>
        </>
      )}

      <p className="text-xs text-text-muted mt-3 leading-relaxed">
        <strong className="text-text-primary">Perk atual:</strong> {balance.levelPerk}
      </p>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Catálogo de recompensas
// ----------------------------------------------------------------------------

function RedeemCatalog({ balance }: { balance: Balance }) {
  const [redeeming, setRedeeming] = useState<RedeemRewardKey | null>(null);
  const [successKey, setSuccessKey] = useState<RedeemRewardKey | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);

  async function redeem(key: RedeemRewardKey) {
    if (redeeming) return;

    setRedeeming(key);
    setSuccessKey(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reward: key }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          kind: "error",
          message: json.reason === "insufficient_points" ? "Saldo insuficiente." : (json.message ?? "Falha ao resgatar."),
        });
      } else {
        setSuccessKey(key);
        setFeedback({
          kind: "success",
          message: `Resgate efetuado. Novo saldo: ${json.newBalance?.toLocaleString("pt-BR")} pts.`,
        });
        // Reload pra refletir saldo + redemption no histórico
        setTimeout(() => window.location.reload(), 1200);
      }
    } catch {
      setFeedback({ kind: "error", message: "Erro de rede." });
    } finally {
      setRedeeming(null);
    }
  }

  const rewards = Object.entries(REWARD_META) as [RedeemRewardKey, typeof REWARD_META[RedeemRewardKey]][];

  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <Gift size={14} className="text-brand-primary" />
          <p className="text-sm font-semibold text-text-primary">Resgatar pontos</p>
        </div>
        <p className="text-xs text-text-muted mt-0.5">
          Você tem <strong className="text-text-primary tabular-nums">{balance.totalPoints.toLocaleString("pt-BR")} pts</strong> pra trocar.
        </p>
      </div>

      {feedback && (
        <div
          className={`px-5 py-3 text-xs ${
            feedback.kind === "success"
              ? "bg-brand-primary-soft-10 text-brand-primary border-b border-brand-primary-soft-30"
              : "bg-danger/10 text-danger border-b border-danger/30"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
        {rewards.map(([key, cfg]) => {
          const Icon = cfg.icon;
          const canAfford = balance.totalPoints >= cfg.cost;
          const isLoading = redeeming === key;
          const progressToReward = Math.min(100, (balance.totalPoints / Math.max(cfg.cost, 1)) * 100);
          const justRedeemed = successKey === key;
          return (
            <div
              key={key}
              className="group relative overflow-hidden rounded-card border px-5 py-4 flex items-start gap-3 transition-all duration-500 hover:-translate-y-1 hover:scale-[1.01]"
              style={{
                borderColor: canAfford ? `rgb(${cfg.rgb} / 0.42)` : "var(--color-border)",
                background: canAfford
                  ? `radial-gradient(circle at 88% 6%, rgb(${cfg.rgb} / 0.14), transparent 34%), linear-gradient(145deg, rgb(${cfg.rgb} / 0.065), var(--theme-subpanel-bg-strong) 72%)`
                  : "var(--theme-subpanel-bg)",
                boxShadow: canAfford ? `0 22px 70px -58px rgb(${cfg.rgb} / 0.82)` : undefined,
              }}
            >
              {justRedeemed && (
                <div className="pointer-events-none absolute inset-0">
                  <span className="absolute right-8 top-5 h-2 w-2 animate-ping rounded-full" style={{ background: `rgb(${cfg.rgb})` }} />
                  <span className="absolute right-16 top-10 h-1.5 w-1.5 animate-ping rounded-full delay-150" style={{ background: `rgb(${cfg.rgb})` }} />
                  <span className="absolute right-12 bottom-8 h-1 w-1 animate-ping rounded-full delay-300" style={{ background: `rgb(${cfg.rgb})` }} />
                </div>
              )}
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
                style={{
                  background: `linear-gradient(135deg, rgb(${cfg.rgb} / 0.18), rgb(${cfg.rgb} / 0.06))`,
                  border: `1px solid rgb(${cfg.rgb} / 0.3)`,
                  color: `rgb(${cfg.rgb})`,
                }}
              >
                <Icon size={16} strokeWidth={1.85} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 mb-0.5">
                  <p className="text-sm font-semibold text-text-primary">{cfg.label}</p>
                  <p
                    className="text-sm font-bold tabular-nums whitespace-nowrap"
                    style={{ color: `rgb(${cfg.rgb})` }}
                  >
                    {cfg.cost.toLocaleString("pt-BR")}
                  </p>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed mb-2">{cfg.description}</p>
                <div className="mb-3 h-1.5 overflow-hidden rounded-full theme-progress-track">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${progressToReward}%`,
                      background: `linear-gradient(90deg, rgb(${cfg.rgb} / 0.55), rgb(${cfg.rgb}))`,
                      boxShadow: canAfford ? `0 0 16px rgb(${cfg.rgb} / 0.42)` : undefined,
                    }}
                  />
                </div>
                <button
                  onClick={() => redeem(key)}
                  disabled={!canAfford || isLoading}
                  className="text-[11px] font-semibold rounded-input px-3 py-1.5 transition-all disabled:opacity-50 active:scale-[0.98]"
                  style={{
                    background: canAfford ? `rgb(${cfg.rgb} / 0.15)` : "var(--material-active)",
                    color: canAfford ? `rgb(${cfg.rgb})` : "var(--color-muted)",
                    border: `1px solid ${canAfford ? `rgb(${cfg.rgb} / 0.3)` : "var(--color-border)"}`,
                  }}
                >
                  {isLoading ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 size={11} className="animate-spin" />
                      Resgatando…
                    </span>
                  ) : canAfford ? "Resgatar" : `Faltam ${(cfg.cost - balance.totalPoints).toLocaleString("pt-BR")} pts`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Card resumido do programa de indicação (linka pra /preferencias/plano)
// ----------------------------------------------------------------------------

function ReferralCard({ stats }: { stats: ReferralStats }) {
  const [copied, setCopied] = useState(false);
  const code = stats.referralCode ?? "—";
  const shareUrl = stats.referralCode ? `https://apexy.com.br/indique?ref=${stats.referralCode}` : "";

  async function copy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignored */
    }
  }

  return (
    <div
      className="rounded-card border p-5 md:p-6"
      style={{
        borderColor: "rgb(212 175 95 / 0.35)",
        background: "radial-gradient(ellipse at left, rgb(212 175 95 / 0.06), transparent 50%), var(--color-surface)",
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Share2 size={14} style={{ color: "rgb(212 175 95)" }} />
        <p className="text-sm font-semibold text-text-primary">Programa de indicação</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Stat label="Indicações" value={stats.invited} />
        <Stat label="Cadastraram" value={stats.registered} />
        <Stat label="Pagantes" value={stats.converted} highlight />
        <Stat label="Créditos ganhos" value={`R$ ${stats.totalCreditBRL.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`} />
      </div>

      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <code className="flex-1 text-xs bg-background border border-[var(--color-border)] rounded-input px-3 py-2 font-mono text-text-primary">
          {code}
        </code>
        <button
          onClick={copy}
          disabled={!shareUrl}
          className="text-xs font-semibold rounded-input px-4 py-2 active:scale-[0.98] transition-transform whitespace-nowrap disabled:opacity-50"
          style={{
            background: "linear-gradient(135deg, rgb(212 175 95), rgb(212 175 95 / 0.85))",
            color: "var(--color-on-primary, #0a0a0d)",
          }}
        >
          {copied ? "Copiado!" : "Copiar link"}
        </button>
      </div>

      {stats.converted > 0 && stats.converted < stats.bonusFreeMonthThreshold && (
        <p className="text-[11px] text-text-muted/80 mt-3">
          Faltam <strong style={{ color: "rgb(212 175 95)" }}>{stats.bonusFreeMonthThreshold - stats.converted}</strong> indicações pagantes pra ganhar 1 mês grátis bônus.
        </p>
      )}
      {stats.bonusFreeMonthEligible && (
        <p className="text-[11px] font-semibold mt-3" style={{ color: "rgb(212 175 95)" }}>
          Bônus de mês grátis desbloqueado — será creditado na próxima renovação.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number | string; highlight?: boolean }) {
  return (
    <div
      className="rounded-card border px-3 py-2.5 text-center"
      style={{
        borderColor: highlight ? "rgb(212 175 95 / 0.3)" : "var(--color-border)",
        background: highlight ? "rgb(212 175 95 / 0.06)" : "transparent",
      }}
    >
      <p
        className="text-lg font-bold tabular-nums leading-none"
        style={{
          color: highlight ? "rgb(212 175 95)" : "var(--color-text)",
          letterSpacing: "-0.01em",
        }}
      >
        {value}
      </p>
      <p className="text-[10px] uppercase tracking-wider text-text-muted/70 mt-1">{label}</p>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Histórico em tabs (Earnings | Redemptions)
// ----------------------------------------------------------------------------

function HistoryTabs({ earnings, redemptions }: { earnings: EarningRow[]; redemptions: RedemptionRow[] }) {
  const [tab, setTab] = useState<"earnings" | "redemptions">("earnings");

  // Agrupa earnings por dia pra UX cleaner
  const earningsByDay = useMemo(() => {
    const groups: Record<string, EarningRow[]> = {};
    for (const e of earnings) {
      const day = new Date(e.created_at).toISOString().slice(0, 10);
      (groups[day] ??= []).push(e);
    }
    return Object.entries(groups).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [earnings]);

  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="border-b border-[var(--color-border)]">
        <div className="flex">
          <TabButton active={tab === "earnings"} onClick={() => setTab("earnings")}>
            Histórico de pontos
            <span className="ml-1.5 text-[10px] tabular-nums text-text-muted">({earnings.length})</span>
          </TabButton>
          <TabButton active={tab === "redemptions"} onClick={() => setTab("redemptions")}>
            Resgates
            <span className="ml-1.5 text-[10px] tabular-nums text-text-muted">({redemptions.length})</span>
          </TabButton>
        </div>
      </div>

      {tab === "earnings" ? (
        earnings.length === 0 ? (
          <EmptyState
            icon={Coins}
            title="Sem pontos ainda"
            description="Atenda consultas, receba avaliações 5★, indique colegas. Cada ação vale pontos."
          />
        ) : (
          <div className="divide-y divide-[var(--color-hairline)]">
            {earningsByDay.map(([day, rows]) => {
              const dayLabel = formatDay(day);
              const dayTotal = rows.reduce((s, r) => s + r.effective_points, 0);
              return (
                <div key={day}>
                  <div className="px-5 py-2 bg-[var(--material-card)]/40 border-b border-[var(--color-hairline)] flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest text-text-muted">{dayLabel}</span>
                    <span className="text-xs font-semibold text-brand-primary tabular-nums">+{dayTotal.toLocaleString("pt-BR")} pts</span>
                  </div>
                  {rows.map((r) => {
                    const meta = ACTION_META[r.action];
                    const Icon = meta.icon;
                    return (
                      <div key={r.id} className="px-5 py-3 flex items-center gap-3 hover:bg-[var(--material-card)]/30 transition-colors">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{
                            background: `rgb(${meta.rgb} / 0.12)`,
                            color: `rgb(${meta.rgb})`,
                          }}
                        >
                          <Icon size={13} strokeWidth={2} />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-text-primary">{meta.label}</p>
                          <p className="text-[10px] text-text-muted">
                            {new Date(r.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                            {Number(r.multiplier) > 1 && ` · multiplicador ${r.multiplier}×`}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">
                          +{r.effective_points.toLocaleString("pt-BR")}
                        </p>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )
      ) : redemptions.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="Sem resgates ainda"
          description="Use seus pontos pra desbloquear créditos de IA, descontos, boost no marketplace ou meses grátis."
        />
      ) : (
        <div className="divide-y divide-[var(--color-hairline)]">
          {redemptions.map((r) => {
            const cfg = REWARD_META[r.reward];
            const Icon = cfg.icon;
            const expired = r.expires_at && new Date(r.expires_at) < new Date();
            const statusLabel: Record<RedemptionRow["status"], string> = {
              active: expired ? "Expirado" : "Ativo",
              consumed: "Consumido",
              expired: "Expirado",
              refunded: "Estornado",
            };
            return (
              <div key={r.id} className="px-5 py-3 flex items-center gap-3">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: `rgb(${cfg.rgb} / 0.12)`, color: `rgb(${cfg.rgb})` }}
                >
                  <Icon size={13} strokeWidth={2} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary">{cfg.label}</p>
                  <p className="text-[10px] text-text-muted">
                    {new Date(r.created_at).toLocaleDateString("pt-BR")} · {statusLabel[r.status]}
                    {r.expires_at && r.status === "active" && !expired && ` · expira ${new Date(r.expires_at).toLocaleDateString("pt-BR")}`}
                  </p>
                </div>
                <p className="text-sm font-semibold text-text-muted tabular-nums whitespace-nowrap">
                  -{r.cost_points.toLocaleString("pt-BR")}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 px-5 py-3 text-sm font-medium transition-colors ${
        active
          ? "text-text-primary border-b-2 border-brand-primary"
          : "text-text-muted hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <Icon size={32} className="text-text-muted/40 mx-auto mb-3" />
      <p className="text-sm font-medium text-text-primary mb-1">{title}</p>
      <p className="text-xs text-text-muted max-w-xs mx-auto leading-relaxed">{description}</p>
    </div>
  );
}

function formatDay(iso: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
  if (iso === today) return "Hoje";
  if (iso === yesterday) return "Ontem";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

// ============================================================================
// Level-up toast (bônus — detecta lifetime crossing threshold em sessionStorage)
// ============================================================================

export function LevelUpToast({ level }: { level: RewardLevel }) {
  const [show, setShow] = useState(false);
  const meta = LEVEL_META[level];

  useEffect(() => {
    const key = `apx-lvl-shown-${level}`;
    if (typeof sessionStorage !== "undefined" && !sessionStorage.getItem(key)) {
      setShow(true);
      sessionStorage.setItem(key, "1");
      const t = setTimeout(() => setShow(false), 6000);
      return () => clearTimeout(t);
    }
  }, [level]);

  if (!show) return null;
  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg"
      style={{
        borderColor: `rgb(${meta.rgb} / 0.5)`,
        background: `linear-gradient(135deg, rgb(${meta.rgb} / 0.15), var(--color-surface) 60%)`,
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge
          icon={meta.icon}
          rgb={meta.rgb}
          tone={apexyIconToneFromRgb(meta.rgb)}
          size="lg"
          active
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">Você subiu pra {meta.name}!</p>
          <p className="text-xs text-text-muted leading-relaxed">Novo perk desbloqueado.</p>
        </div>
        <button
          onClick={() => setShow(false)}
          className="text-text-muted hover:text-text-primary"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

// Re-exports auxiliares
export { ACTION_META, REWARD_META, LEVEL_META, type EarnAction as RewardsEarnAction };
