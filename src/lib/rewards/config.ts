/**
 * Apex Rewards — configuração canônica (single source of truth).
 *
 * Spec: docs/superpowers/specs/2026-05-08-apex-rewards-doctor-program-design.md
 *
 * Princípios:
 * - 1 ponto = R$ 0,05 (R$ 1.000 pts = R$ 50 desconto)
 * - Multiplicador por tier: Free 1×, Pro 1.5×, Master 2×
 * - Pontos expiram após 12 meses sem ganho/resgate (ver scheduled job)
 */
import type { Tier } from '@/lib/tiers';

export const POINTS_TO_BRL = 0.05; // 1 pt = R$ 0,05

export const TIER_MULTIPLIER: Record<Tier, number> = {
  free: 1.0,
  pro: 1.5,
  master: 2.0,
};

// Ações que ganham pontos. Valores reduzidos vs design original pra preservar
// margem (Pro doctor com 30 pacientes = ~337 pts/mês = R$ 16,87 vs R$ 79 MRR).
export type EarnAction =
  | 'consultation_paid'
  | 'marketplace_lead'
  | 'review_5_star'
  | 'referral_converted'
  | 'content_post'
  | 'streak_30d'
  | 'monthly_loyalty'
  | 'onboarding_complete'
  | 'admin_grant'
  | 'login_streak_bonus'
  | 'achievement_unlocked';

export interface EarnConfig {
  basePoints: number;
  /** Cap mensal por doctor pra essa ação. `null` = sem cap. */
  monthlyCap: number | null;
  /** `true` = ação só pontua 1× lifetime. */
  oneTime: boolean;
  description: string;
}

export const EARN_CONFIG: Record<EarnAction, EarnConfig> = {
  consultation_paid: {
    basePoints: 5,
    monthlyCap: 100, // até 100 consultas pontuáveis/mês = 500 base × 1.5 (pro) = 750 pts
    oneTime: false,
    description: 'Consulta confirmada e paga via Apex',
  },
  marketplace_lead: {
    basePoints: 25,
    monthlyCap: null,
    oneTime: false,
    description: 'Paciente novo via marketplace (atribuição confirmada)',
  },
  review_5_star: {
    basePoints: 50,
    monthlyCap: null,
    oneTime: false,
    description: 'Avaliação 5 estrelas recebida do paciente',
  },
  referral_converted: {
    basePoints: 300,
    monthlyCap: null,
    oneTime: false,
    description: 'Indicação aceita (indicado virou Pro/Master pago)',
  },
  content_post: {
    basePoints: 500,
    monthlyCap: 2, // 2 posts/mês = 1000 base × multiplier
    oneTime: false,
    description: 'Conteúdo postado no catálogo (vídeo, receita, treino)',
  },
  streak_30d: {
    basePoints: 200,
    monthlyCap: 1,
    oneTime: false,
    description: 'Streak de 30 dias ativo (login + ação relevante)',
  },
  monthly_loyalty: {
    basePoints: 25,
    monthlyCap: 1,
    oneTime: false,
    description: 'Mês completo como assinante Pro/Master',
  },
  onboarding_complete: {
    basePoints: 100,
    monthlyCap: 1,
    oneTime: true,
    description: 'Onboarding 100% completo (perfil + agenda + 1ª consulta)',
  },
  admin_grant: {
    basePoints: 0, // valor passado dinamicamente
    monthlyCap: null,
    oneTime: false,
    description: 'Concessão manual via admin',
  },
  login_streak_bonus: {
    basePoints: 0, // dinâmico — depende do threshold (3/7/14/30 dias)
    monthlyCap: null,
    oneTime: false,
    description: 'Bônus de login streak (3, 7, 14 ou 30 dias consecutivos)',
  },
  achievement_unlocked: {
    basePoints: 0, // dinâmico — depende do achievement
    monthlyCap: null,
    oneTime: false, // 1 reference_id = 1 award; múltiplos achievements OK
    description: 'Achievement vitalício desbloqueado',
  },
};

// Recompensas resgatáveis. Custos elevados pra incentivar acúmulo + uso real.
export type RedeemReward =
  | 'apex_credits_50'
  | 'marketplace_boost_7d'
  | 'upgrade_master_30d'
  | 'invoice_discount_50'
  | 'badge_top_nutri'
  | 'free_month'
  | 'streak_freeze_1d';

export interface RedeemConfig {
  costPoints: number;
  /** Duração em dias pra recompensas temporárias. `null` = permanente/instantânea. */
  durationDays: number | null;
  description: string;
}

export const REDEEM_CONFIG: Record<RedeemReward, RedeemConfig> = {
  // Small win — uso recorrente
  apex_credits_50: {
    costPoints: 500,
    durationDays: 30,
    description: '+50 mensagens Apex Clínico',
  },
  // Stretch goals — esforço médio
  marketplace_boost_7d: {
    costPoints: 1500,
    durationDays: 7,
    description: 'Boost no ranking do marketplace por 7 dias',
  },
  invoice_discount_50: {
    costPoints: 2500,
    durationDays: 90,
    description: 'R$ 50 de desconto na próxima fatura',
  },
  // Trophy — conquista
  badge_top_nutri: {
    costPoints: 6000,
    durationDays: null,
    description: 'Badge Top Nutricionista no perfil público (permanente)',
  },
  free_month: {
    costPoints: 10000,
    durationDays: 30,
    description: '1 mês grátis no plano atual',
  },
  // Trophy+ — maior valor monetário (R$199 pleno)
  upgrade_master_30d: {
    costPoints: 15000,
    durationDays: 30,
    description: 'Upgrade Pro → Master por 30 dias',
  },
  // Utility — proteção de streak (consume 1 dia perdido sem resetar)
  streak_freeze_1d: {
    costPoints: 300,
    durationDays: 30, // válido por 30 dias pra ser consumido
    description: 'Proteção de streak: anula 1 dia perdido nos próximos 30 dias',
  },
};

// Níveis de loyalty. Limiares aumentados vs design original pra dificultar
// progressão (dar peso ao status).
export type RewardLevel = 'bronze' | 'prata' | 'ouro' | 'platina';

export interface LevelConfig {
  minPoints: number;
  perk: string;
  /** Multiplicador adicional aplicado em cima do tier (Prata = +10%, Ouro/Platina = passivo). */
  bonusMultiplier: number;
}

export const LEVEL_CONFIG: Record<RewardLevel, LevelConfig> = {
  bronze: { minPoints: 0, perk: 'Acesso ao programa', bonusMultiplier: 1.0 },
  prata: { minPoints: 1_000, perk: '+10% pontos em consultas', bonusMultiplier: 1.1 },
  ouro: { minPoints: 5_000, perk: 'Boost permanente no marketplace (top 25%)', bonusMultiplier: 1.0 },
  platina: { minPoints: 20_000, perk: 'Acesso early a features novas + canal direto', bonusMultiplier: 1.0 },
};

const LEVEL_ORDER: RewardLevel[] = ['bronze', 'prata', 'ouro', 'platina'];

export function calcLevelFromLifetimePoints(lifetimePoints: number): RewardLevel {
  let level: RewardLevel = 'bronze';
  for (const lvl of LEVEL_ORDER) {
    if (lifetimePoints >= LEVEL_CONFIG[lvl].minPoints) level = lvl;
  }
  return level;
}

export function nextLevelInfo(currentLevel: RewardLevel, lifetimePoints: number): {
  next: RewardLevel | null;
  pointsToNext: number;
} {
  const idx = LEVEL_ORDER.indexOf(currentLevel);
  const next = idx < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[idx + 1] : null;
  if (!next) return { next: null, pointsToNext: 0 };
  return { next, pointsToNext: Math.max(0, LEVEL_CONFIG[next].minPoints - lifetimePoints) };
}

// Programa de indicação — valores pro indicador.
export const REFERRAL_CONFIG = {
  referrerCreditBRL: 30,
  referrerPoints: 300,
  /** Desconto na primeira fatura do indicado. */
  referredFirstInvoiceDiscountPct: 10,
  /** A partir desse N de indicações pagantes, doctor ganha 1 mês grátis bônus. */
  bonusFreeMonthThreshold: 5,
} as const;
