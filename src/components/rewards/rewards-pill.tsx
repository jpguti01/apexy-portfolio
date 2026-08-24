"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Award, Flame, Gem, Landmark, Medal, Rocket, ShieldCheck, Sparkles, Star, Target, Trophy, UserPlus, X, type LucideIcon } from "lucide-react";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";

type Level = 'bronze' | 'prata' | 'ouro' | 'platina';

interface BalancePayload {
  enabled: boolean;
  reason?: string;
  balance?: {
    totalPoints: number;
    lifetimePoints: number;
    level: Level;
    levelPerk: string;
    multiplier: number;
    next: { next: string | null; pointsToNext: number };
    referralCode: string | null;
    estimatedBRL: number;
  } | null;
  streak?: {
    current: number;
    longest: number;
    nextThreshold: { days: number; bonusPoints: number } | null;
    daysToNextThreshold: number;
  };
  loginStreakBonus?: { days: number; points: number } | null;
  missionsCompleted?: string[];
  achievementsUnlocked?: string[];
  freezeConsumed?: boolean;
}

const ACHIEVEMENT_LABELS: Record<string, { title: string; icon: LucideIcon; rgb: string }> = {
  first_paid: { title: 'Primeira consulta', icon: Target, rgb: 'var(--color-primary-rgb)' },
  consultations_50: { title: 'Meio centenario', icon: Medal, rgb: '212 175 95' },
  consultations_500: { title: 'Pilar Apex', icon: Landmark, rgb: '212 175 95' },
  first_5_star: { title: 'Primeiro 5 estrelas', icon: Star, rgb: '234 179 8' },
  five_stars_10: { title: 'Excelencia consistente', icon: Sparkles, rgb: '234 179 8' },
  referrals_5: { title: 'Embaixador Apex', icon: UserPlus, rgb: '212 245 106' },
  streak_30: { title: 'Disciplina de 30 dias', icon: Flame, rgb: '239 68 68' },
  platina_reached: { title: 'Nivel Platina', icon: Gem, rgb: '212 245 106' },
};

const MISSION_LABELS: Record<string, string> = {
  consultations_3: 'Atender 3 consultas pagas',
  consultations_5: 'Atender 5 consultas pagas',
  consultations_10: 'Atender 10 consultas pagas',
  review_5_star: 'Receber 1 avaliação 5★',
  review_5_star_x2: 'Receber 2 avaliações 5★',
  content_publish: 'Publicar 1 conteúdo no catálogo',
  referral_registered: 'Indicar 1 colega',
  marketplace_lead: 'Receber 1 paciente do marketplace',
};

const LEVEL_ICON: Record<string, LucideIcon> = {
  bronze: Award,
  prata: Medal,
  ouro: Trophy,
  platina: Gem,
};

const LEVEL_RGB: Record<string, string> = {
  bronze: '180 130 80',
  prata: '180 180 195',
  ouro: '234 179 8',
  platina: '212 245 106',
};

const LEVEL_NAMES: Record<Level, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  platina: 'Platina',
};

const LAST_LEVEL_KEY = 'apx-rewards-last-level-v1';
const LAST_BALANCE_KEY = 'apx-rewards-last-balance-v1';

interface CatchupNotice {
  delta: number;
  newBalance: number;
}

/**
 * Pill compacta no topbar do doctor com saldo Apex Rewards.
 * Some quando feature flag tá OFF — silenciosamente.
 */
export function RewardsPill() {
  const [data, setData] = useState<BalancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [levelUp, setLevelUp] = useState<Level | null>(null);
  const [catchup, setCatchup] = useState<CatchupNotice | null>(null);
  const [streakBonus, setStreakBonus] = useState<{ days: number; points: number } | null>(null);
  const [missionDone, setMissionDone] = useState<string[] | null>(null);
  const [achievement, setAchievement] = useState<string | null>(null);
  const [freezeSaved, setFreezeSaved] = useState(false);

  const fetchBalance = useCallback(async (notify: boolean) => {
    try {
      const res = await fetch('/api/rewards/balance', { cache: 'no-store' });
      if (!res.ok) return;
      const j: BalancePayload = await res.json();
      setData(j);
      const balance = j?.balance;
      if (!balance || typeof window === 'undefined') return;

      try {
        // Level-up detection
        const lastLevel = sessionStorage.getItem(LAST_LEVEL_KEY) as Level | null;
        if (notify && lastLevel && lastLevel !== balance.level && isUpgrade(lastLevel, balance.level)) {
          setLevelUp(balance.level);
        }
        sessionStorage.setItem(LAST_LEVEL_KEY, balance.level);

        // Login streak bonus — vem do server quando bate threshold (3/7/14/30)
        if (notify && j?.loginStreakBonus) {
          setStreakBonus(j.loginStreakBonus);
        }

        // Missions completas no último processPassiveRewards — celebra
        if (notify && j?.missionsCompleted && j.missionsCompleted.length > 0) {
          setMissionDone(j.missionsCompleted);
        }

        // Achievement desbloqueado — prioridade mais alta na pilha de toasts
        if (notify && j?.achievementsUnlocked && j.achievementsUnlocked.length > 0) {
          setAchievement(j.achievementsUnlocked[0]); // mostra o primeiro
        }

        // Streak salvo por freeze — UX delight pra justificar resgate de 300 pts
        if (notify && j?.freezeConsumed) {
          setFreezeSaved(true);
        }

        // Catchup notification: pts subiram desde última visita
        const lastBalanceRaw = localStorage.getItem(LAST_BALANCE_KEY);
        const lastBalance = lastBalanceRaw ? parseInt(lastBalanceRaw, 10) : null;
        if (notify && lastBalance !== null && balance.totalPoints > lastBalance && !j?.loginStreakBonus) {
          const delta = balance.totalPoints - lastBalance;
          if (delta > 0 && delta < 5000) {
            setCatchup({ delta, newBalance: balance.totalPoints });
          }
        }
        localStorage.setItem(LAST_BALANCE_KEY, balance.totalPoints.toString());
      } catch {
        /* ignored */
      }
    } catch {
      /* ignored */
    }
  }, []);

  useEffect(() => {
    // Mount: fetch sem notify (estabelece baseline)
    fetchBalance(false).finally(() => setLoading(false));

    // Visibility change: re-fetch + notify se subiu
    function onVisibility() {
      if (document.visibilityState === 'visible') {
        fetchBalance(true);
      }
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [fetchBalance]);

  if (loading) return null;
  if (!data?.enabled || !data.balance) return null;

  const { balance } = data;
  const rgb = LEVEL_RGB[balance.level] ?? LEVEL_RGB.bronze;
  const LevelIcon = LEVEL_ICON[balance.level] ?? Award;

  const streak = data.streak;
  const showStreak = streak && streak.current >= 3;

  return (
    <>
      <Link
        href="/recompensas"
        className="apple-quiet-button hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 transition-colors"
        title={
          showStreak
            ? `${balance.levelPerk} · multiplicador ${balance.multiplier}× · ~R$ ${balance.estimatedBRL.toLocaleString('pt-BR')} em créditos · streak ${streak.current} dia${streak.current === 1 ? '' : 's'}`
            : `${balance.levelPerk} · multiplicador ${balance.multiplier}× · ~R$ ${balance.estimatedBRL.toLocaleString('pt-BR')} em créditos`
        }
        style={{
          background: `linear-gradient(135deg, rgb(${rgb} / 0.1), rgb(${rgb} / 0.04))`,
          border: `1px solid rgb(${rgb} / 0.25)`,
        }}
      >
        <ApexyIconBadge icon={LevelIcon} rgb={rgb} tone={apexyIconToneFromRgb(rgb)} size="xs" active />
        <span className="text-xs font-semibold tabular-nums text-text-primary">
          {balance.totalPoints.toLocaleString('pt-BR')}
        </span>
        {showStreak && (
          <span
            className="inline-flex items-center gap-0.5 text-[10px] font-bold tabular-nums pl-1.5 ml-0.5 border-l"
            style={{ borderColor: `rgb(${rgb} / 0.2)`, color: `rgb(${rgb})` }}
            aria-label={`Streak ${streak.current} dias`}
          >
            <Flame size={10} aria-hidden />
            {streak.current}
          </span>
        )}
      </Link>
      {/* Prioridade: achievement > level-up > mission > streak > catchup */}
      {achievement && (
        <AchievementToast kind={achievement} onClose={() => setAchievement(null)} />
      )}
      {levelUp && !achievement && <LevelUpToastInline level={levelUp} onClose={() => setLevelUp(null)} />}
      {missionDone && !achievement && !levelUp && (
        <MissionDoneToast kinds={missionDone} onClose={() => setMissionDone(null)} />
      )}
      {streakBonus && !achievement && !levelUp && !missionDone && (
        <StreakBonusToast bonus={streakBonus} onClose={() => setStreakBonus(null)} />
      )}
      {freezeSaved && !achievement && !levelUp && !missionDone && !streakBonus && (
        <FreezeSavedToast onClose={() => setFreezeSaved(false)} />
      )}
      {catchup && !achievement && !levelUp && !streakBonus && !missionDone && !freezeSaved && (
        <CatchupToast notice={catchup} onClose={() => setCatchup(null)} />
      )}
    </>
  );
}

function FreezeSavedToast({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
      style={{
        borderColor: 'rgb(239 68 68 / 0.5)',
        background: 'linear-gradient(135deg, rgb(239 68 68 / 0.18), var(--color-surface) 70%)',
        boxShadow: '0 12px 48px -8px rgb(239 68 68 / 0.4)',
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge icon={ShieldCheck} tone="red" size="lg" active />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">
            Streak salvo!
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Sua proteção de streak consumiu 1 dia perdido. Continue logando — bônus de threshold vem aí.
          </p>
        </div>
        <button onClick={onClose} className="text-text-muted hover:text-text-primary flex-shrink-0" aria-label="Fechar">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function AchievementToast({ kind, onClose }: { kind: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 9000);
    return () => clearTimeout(t);
  }, [onClose]);

  const meta = ACHIEVEMENT_LABELS[kind] ?? { title: kind, icon: Trophy, rgb: '212 175 95' };

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-500"
      style={{
        borderColor: 'rgb(212 175 95 / 0.6)',
        background: 'linear-gradient(135deg, rgb(212 175 95 / 0.25), rgb(168 85 247 / 0.1) 60%, var(--color-surface))',
        boxShadow: '0 16px 64px -8px rgb(212 175 95 / 0.5)',
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge icon={meta.icon} rgb={meta.rgb} tone={apexyIconToneFromRgb(meta.rgb)} size="xl" active />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-widest font-bold mb-0.5" style={{ color: 'rgb(212 175 95)' }}>
            Conquista desbloqueada!
          </p>
          <p className="text-base font-bold text-text-primary mb-1 leading-tight">
            {meta.title}
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Permanente no seu perfil.{' '}
            <Link href="/recompensas" className="text-brand-primary hover:underline">
              Ver todas
            </Link>
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-text-muted hover:text-text-primary flex-shrink-0"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function MissionDoneToast({ kinds, onClose }: { kinds: string[]; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 7000);
    return () => clearTimeout(t);
  }, [onClose]);

  const isMultiple = kinds.length > 1;
  const firstLabel = MISSION_LABELS[kinds[0]] ?? kinds[0];

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
      style={{
        borderColor: 'rgb(168 85 247 / 0.5)',
        background: 'linear-gradient(135deg, rgb(168 85 247 / 0.18), var(--color-surface) 70%)',
        boxShadow: '0 12px 48px -8px rgb(168 85 247 / 0.4)',
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge icon={Trophy} tone="purple" size="lg" active />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">
            {isMultiple ? `${kinds.length} missões completas!` : 'Missão completa!'}
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            {isMultiple ? `Incluindo "${firstLabel}".` : `"${firstLabel}".`}{' '}
            Pontos creditados.{' '}
            <Link href="/recompensas" className="text-brand-primary hover:underline">
              Ver detalhes
            </Link>
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-text-muted hover:text-text-primary flex-shrink-0"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function StreakBonusToast({ bonus, onClose }: { bonus: { days: number; points: number }; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 7000);
    return () => clearTimeout(t);
  }, [onClose]);
  const StreakIcon = bonus.days >= 30 ? Rocket : bonus.days >= 14 ? Sparkles : Flame;
  const streakTone = bonus.days >= 30 ? 'purple' : bonus.days >= 14 ? 'orange' : 'red';

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
      style={{
        borderColor: 'rgb(239 68 68 / 0.5)',
        background: 'linear-gradient(135deg, rgb(239 68 68 / 0.18), var(--color-surface) 70%)',
        boxShadow: '0 12px 48px -8px rgb(239 68 68 / 0.4)',
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge icon={StreakIcon} tone={streakTone} size="lg" active />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">
            {bonus.days} dias seguidos!
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Bônus de streak: <strong className="text-text-primary">+{bonus.points.toLocaleString('pt-BR')} pts</strong>.{' '}
            Continue assim — próximo marco em alguns dias.
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-text-muted hover:text-text-primary flex-shrink-0"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function CatchupToast({ notice, onClose }: { notice: CatchupNotice; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
      style={{
        borderColor: 'rgb(212 175 95 / 0.5)',
        background: 'linear-gradient(135deg, rgb(212 175 95 / 0.18), var(--color-surface) 70%)',
        boxShadow: '0 12px 48px -8px rgb(212 175 95 / 0.4)',
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{
            background: 'rgb(212 175 95 / 0.2)',
            color: 'rgb(212 175 95)',
          }}
        >
          <Sparkles size={16} strokeWidth={2} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">
            +{notice.delta.toLocaleString('pt-BR')} pts
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Você ganhou pontos enquanto estava fora. Saldo: <strong className="text-text-primary">{notice.newBalance.toLocaleString('pt-BR')} pts</strong>.{' '}
            <Link href="/recompensas" className="text-brand-primary hover:underline">
              Ver detalhes
            </Link>
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-text-muted hover:text-text-primary flex-shrink-0"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function isUpgrade(from: Level, to: Level): boolean {
  const order: Level[] = ['bronze', 'prata', 'ouro', 'platina'];
  return order.indexOf(to) > order.indexOf(from);
}

function LevelUpToastInline({ level, onClose }: { level: Level; onClose: () => void }) {
  const rgb = LEVEL_RGB[level];
  const Icon = LEVEL_ICON[level] ?? Award;

  useEffect(() => {
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="fixed bottom-6 right-6 z-50 rounded-card border p-4 max-w-sm shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300"
      style={{
        borderColor: `rgb(${rgb} / 0.5)`,
        background: `linear-gradient(135deg, rgb(${rgb} / 0.18), var(--color-surface) 70%)`,
        boxShadow: `0 12px 48px -8px rgb(${rgb} / 0.4)`,
      }}
    >
      <div className="flex items-start gap-3">
        <ApexyIconBadge icon={Icon} rgb={rgb} tone={apexyIconToneFromRgb(rgb)} size="lg" active />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary mb-0.5">
            Você subiu pra {LEVEL_NAMES[level]}!
          </p>
          <p className="text-xs text-text-muted leading-relaxed">
            Novo perk desbloqueado. Veja em{' '}
            <Link href="/recompensas" className="text-brand-primary hover:underline">
              /rewards
            </Link>
            .
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-text-muted hover:text-text-primary flex-shrink-0"
          aria-label="Fechar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}


