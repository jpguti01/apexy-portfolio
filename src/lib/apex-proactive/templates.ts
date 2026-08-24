// src/lib/apex-proactive/templates.ts
import type { TriggerType } from './types';

export interface RenderedMessage {
  title: string;
  body: string;
  cta_label?: string;
  cta_href?: string;
}

type Vars = Record<string, string | number | undefined>;

function interp(tpl: string, vars: Vars): string {
  return tpl
    .replace(/\{(\w+)\}/g, (_, k) => {
      const v = vars[k];
      return v === undefined || v === null ? '' : String(v);
    })
    .replace(/\s+\.\s*/g, '. ')
    .trim();
}

const TEMPLATES: Partial<
  Record<TriggerType, { title: string; body: string; cta_label?: string; cta_href?: string }>
> = {
  morning_briefing: {
    title: 'Bom dia',
    body: 'Bom dia, {profileName}. Hoje e {trainingName} e sua refeicao-destaque e {highlightMeal}. Bora?',
    cta_label: 'Ver plano',
    cta_href: '/meu-plano',
  },
  missed_checkin_2d: {
    title: 'Senti sua falta',
    body: 'Oi, {profileName} — senti sua falta. Tudo bem por ai? Um check-in rapido e a gente continua.',
    cta_label: 'Fazer check-in',
    cta_href: '/hoje#checkin',
  },
  streak_breaking: {
    title: 'Sua streak esta em risco',
    body: 'Faltam {hoursLeft}h pra sua streak de {streakCount} dias quebrar. Bora manter?',
    cta_label: 'Fazer check-in',
    cta_href: '/hoje#checkin',
  },
  streak_milestone: {
    title: 'Marco de streak atingido',
    body: '{streakCount} dias seguidos, {profileName}! Quer compartilhar essa conquista?',
    cta_label: 'Compartilhar',
    cta_href: '/voce',
  },
  achievement_unlocked: {
    title: 'Voce desbloqueou: {title}',
    body: '{description}',
    cta_label: 'Ver conquistas',
    cta_href: '/progresso',
  },
  new_plan_generated: {
    title: 'Seu plano foi atualizado',
    body: 'Principais mudancas: {diffSummary}. Bora comecar?',
    cta_label: 'Ver plano',
    cta_href: '/hoje',
  },
  subscription_renewal_due: {
    title: 'Sua assinatura esta perto do fim',
    body: 'Sua assinatura {tierLabel} expira em {daysLeft} dia(s). Renove agora pra manter os beneficios.',
    cta_label: 'Renovar agora',
    cta_href: '/plano-profissional',
  },
  tier_promoted: {
    title: 'Voce subiu de tier!',
    body: 'Parabens, {profileName}! Voce chegou ao nivel {atLevel} e entrou no tier {toTier}. Continue!',
    cta_label: 'Ver progresso',
    cta_href: '/progresso',
  },
};

export function renderTemplate(trigger: TriggerType, vars: Vars): RenderedMessage {
  const tpl = TEMPLATES[trigger];
  if (!tpl) {
    throw new Error(
      `Template nao registrado para trigger: ${trigger}. Use claude-messages.ts.`,
    );
  }
  return {
    title: interp(tpl.title, vars),
    body: interp(tpl.body, vars),
    cta_label: tpl.cta_label,
    cta_href: tpl.cta_href,
  };
}

export function hasTemplate(trigger: TriggerType): boolean {
  return trigger in TEMPLATES;
}
