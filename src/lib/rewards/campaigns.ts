/**
 * Apex Rewards — Campaigns (Sprint 12).
 *
 * Campanhas sazonais criadas pelo admin: multiplier boost em actions
 * específicas, desconto em recompensas, banner promocional no dashboard.
 *
 * Best-effort: getter falhar = sem campaign aplicada. Não bloqueia awardPoints.
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';
import type { EarnAction, RedeemReward } from './config';

export interface ActiveCampaign {
  id: string;
  name: string;
  description: string | null;
  bannerText: string | null;
  bannerRgb: string;
  startsAt: string;
  endsAt: string;
  multiplierAction: 'all' | EarnAction | null;
  multiplierValue: number | null;
  discountReward: RedeemReward | null;
  discountPct: number | null;
}

interface RawCampaignRow {
  id: string;
  name: string;
  description: string | null;
  banner_text: string | null;
  banner_rgb: string;
  starts_at: string;
  ends_at: string;
  multiplier_action: string | null;
  multiplier_value: number | string | null;
  discount_reward: string | null;
  discount_pct: number | null;
}

/**
 * Busca campanhas ativas no momento (active=TRUE + dentro da janela).
 * Resultados ordenados por starts_at desc (mais recentes primeiro).
 */
export async function getActiveCampaigns(): Promise<ActiveCampaign[]> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data } = await admin
    .from('doctor_rewards_campaigns')
    .select(
      'id, name, description, banner_text, banner_rgb, starts_at, ends_at, multiplier_action, multiplier_value, discount_reward, discount_pct'
    )
    .eq('active', true)
    .lte('starts_at', nowIso)
    .gt('ends_at', nowIso)
    .order('starts_at', { ascending: false });

  return (data ?? []).map(toActiveCampaign);
}

function toActiveCampaign(row: RawCampaignRow): ActiveCampaign {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    bannerText: row.banner_text,
    bannerRgb: row.banner_rgb,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    multiplierAction: row.multiplier_action as ActiveCampaign['multiplierAction'],
    multiplierValue: row.multiplier_value === null ? null : Number(row.multiplier_value),
    discountReward: row.discount_reward as RedeemReward | null,
    discountPct: row.discount_pct,
  };
}

/**
 * Calcula multiplier de campaigns ativas pra uma action específica.
 * Aplicado em cima do tier × level multipliers (multiplicação).
 *
 * Se múltiplas campaigns ativas afetam a mesma action, usa a maior
 * (não compõem — evita exploit absurdo).
 */
export async function getCampaignMultiplier(action: EarnAction): Promise<number> {
  try {
    const campaigns = await getActiveCampaigns();
    let max = 1.0;
    for (const c of campaigns) {
      if (!c.multiplierValue) continue;
      if (c.multiplierAction === 'all' || c.multiplierAction === action) {
        if (c.multiplierValue > max) max = c.multiplierValue;
      }
    }
    return max;
  } catch {
    return 1.0;
  }
}

/**
 * Versão que retorna multiplier + id da campanha aplicada — pra rastreio em earnings.metadata.
 */
export async function getCampaignMultiplierWithId(action: EarnAction): Promise<{
  multiplier: number;
  campaignId: string | null;
}> {
  try {
    const campaigns = await getActiveCampaigns();
    let maxMult = 1.0;
    let appliedId: string | null = null;
    for (const c of campaigns) {
      if (!c.multiplierValue) continue;
      if (c.multiplierAction === 'all' || c.multiplierAction === action) {
        if (c.multiplierValue > maxMult) {
          maxMult = c.multiplierValue;
          appliedId = c.id;
        }
      }
    }
    return { multiplier: maxMult, campaignId: appliedId };
  } catch {
    return { multiplier: 1.0, campaignId: null };
  }
}

/**
 * Versão com id da campanha pra discount em recompensa.
 */
export async function getCampaignDiscountWithId(reward: RedeemReward): Promise<{
  discountPct: number;
  campaignId: string | null;
}> {
  try {
    const campaigns = await getActiveCampaigns();
    let maxPct = 0;
    let appliedId: string | null = null;
    for (const c of campaigns) {
      if (!c.discountReward || c.discountReward !== reward) continue;
      if (c.discountPct && c.discountPct > maxPct) {
        maxPct = c.discountPct;
        appliedId = c.id;
      }
    }
    return { discountPct: maxPct, campaignId: appliedId };
  } catch {
    return { discountPct: 0, campaignId: null };
  }
}

/**
 * Calcula desconto de campaigns ativas pra uma reward específica.
 * Retorna percentual (0-100) — caller aplica em cost_points.
 *
 * Múltiplas campaigns: usa o maior desconto (mais vantagem pro doctor).
 */
export async function getCampaignDiscount(reward: RedeemReward): Promise<number> {
  try {
    const campaigns = await getActiveCampaigns();
    let max = 0;
    for (const c of campaigns) {
      if (!c.discountReward || c.discountReward !== reward) continue;
      if (c.discountPct && c.discountPct > max) max = c.discountPct;
    }
    return max;
  } catch {
    return 0;
  }
}

/**
 * Pega a campanha de banner ativa de maior visibilidade (com banner_text).
 * Apenas 1 banner é mostrado por vez no dashboard pra evitar poluição.
 */
export async function getFeaturedBanner(): Promise<ActiveCampaign | null> {
  try {
    const campaigns = await getActiveCampaigns();
    return campaigns.find((c) => c.bannerText && c.bannerText.length > 0) ?? null;
  } catch {
    return null;
  }
}
