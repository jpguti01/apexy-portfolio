// src/lib/trust/criteria.ts
import type { MissingCriterion, Tier } from './types';

type CriterionKey =
  | 'has_validated_council'
  | 'has_cpf'
  | 'has_published_profile'
  | 'tutorial_completed_at'
  | 'essential_tutorials_watched'
  | 'confirmed_appointments_5'
  | 'reviews_avg_4_with_3'
  | 'active_slots_10'
  | 'has_payout_configured'
  | 'response_time_48h'
  | 'confirmed_appointments_30'
  | 'reviews_avg_4_7_with_10'
  | 'cancellation_5pct_90d'
  | 'response_time_24h'
  | 'has_published_portfolio';

export const CRITERION_META: Record<CriterionKey, { label: string; cta?: { href: string; text: string } }> = {
  has_validated_council: {
    label: 'Conselho profissional validado (CRM/CRN/CREF)',
    cta: { href: '/preferencias/profissional', text: 'Cadastrar' },
  },
  has_cpf: {
    label: 'CPF cadastrado',
    cta: { href: '/preferencias/conta', text: 'Cadastrar' },
  },
  has_published_profile: {
    label: 'Perfil público completo (foto, bio, especialidade, valor)',
    cta: { href: '/preferencias/perfil-publico', text: 'Completar' },
  },
  tutorial_completed_at: {
    label: 'Concluiu o tour interativo',
    cta: { href: '/dashboard?tour=1', text: 'Refazer tour' },
  },
  essential_tutorials_watched: {
    label: 'Assistiu aos 3 tutoriais essenciais',
    cta: { href: '/ajuda?filter=essential', text: 'Ver tutoriais' },
  },
  confirmed_appointments_5: {
    label: '5 consultas confirmadas',
  },
  reviews_avg_4_with_3: {
    label: '3 avaliações com média ≥ 4,0',
  },
  active_slots_10: {
    label: '10 slots ativos publicados',
    cta: { href: '/agenda', text: 'Configurar agenda' },
  },
  has_payout_configured: {
    label: 'PIX validado para recebimento',
    cta: { href: '/preferencias/recebimento', text: 'Configurar' },
  },
  response_time_48h: {
    label: 'Tempo médio de resposta ≤ 48h (últimos 30 dias)',
  },
  confirmed_appointments_30: {
    label: '30 consultas confirmadas',
  },
  reviews_avg_4_7_with_10: {
    label: '10 avaliações com média ≥ 4,7',
  },
  cancellation_5pct_90d: {
    label: 'Taxa de cancelamento ≤ 5% (últimos 90 dias)',
  },
  response_time_24h: {
    label: 'Tempo médio de resposta ≤ 24h (últimos 30 dias)',
  },
  has_published_portfolio: {
    label: 'Portfólio publicado (≥1 vídeo ou ≥3 conteúdos no marketplace)',
    cta: { href: '/marketplace/conteudo/videos/novo', text: 'Publicar' },
  },
};

export function buildMissingCriterion(key: string): MissingCriterion {
  const meta = CRITERION_META[key as CriterionKey];
  if (!meta) {
    return { key, label: key };
  }
  return { key, label: meta.label, cta: meta.cta };
}

export const TIER_LABEL: Record<Tier, string> = {
  unranked: 'Sem nível',
  bronze: 'Bronze',
  silver: 'Prata',
  gold: 'Ouro',
};

export const TIER_TAGLINE: Record<Tier, string> = {
  unranked: 'Profissional ainda não classificado',
  bronze: 'Verificado',
  silver: 'Ativo',
  gold: 'Referência',
};
