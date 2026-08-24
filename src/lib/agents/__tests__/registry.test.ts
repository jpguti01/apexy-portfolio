import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { canAccessAgent, getAgentRequiredTier, listTemplatesForSpecialty } from '../registry';

type TemplateRow = {
  kind: string;
  specialty: string;
  name: string;
  description: string;
  category: string;
  is_premium: boolean;
  default_schedule: Record<string, unknown>;
};

const NUTRI_ROWS: TemplateRow[] = [
  {
    kind: 'resumo_manha',
    specialty: 'nutricionista',
    name: 'Resumo da Manha',
    description: 'Resumo original',
    category: 'insight',
    is_premium: false,
    default_schedule: { type: 'daily', time: '07:00', days: [1, 2, 3, 4, 5] },
  },
  {
    kind: 'rascunho_plano',
    specialty: 'nutricionista',
    name: 'Rascunho de Plano',
    description: 'Plano alimentar original',
    category: 'plan',
    is_premium: true,
    default_schedule: { type: 'on_demand' },
  },
  {
    kind: 'analise_adesao',
    specialty: 'nutricionista',
    name: 'Analise de Adesao',
    description: 'Analise original',
    category: 'analytics',
    is_premium: true,
    default_schedule: { type: 'weekly', time: '08:00', days: [1] },
  },
];

function mockSupabase(rowsBySpecialty: Record<string, TemplateRow[]>): SupabaseClient<Database> {
  return {
    from: () => {
      let specialty = '';
      let orderCount = 0;
      const query = {
        select: () => query,
        eq: (_column: string, value: string) => {
          specialty = value;
          return query;
        },
        order: () => {
          orderCount += 1;
          if (orderCount < 2) return query;
          return Promise.resolve({ data: rowsBySpecialty[specialty] ?? [] });
        },
      };
      return query;
    },
  } as unknown as SupabaseClient<Database>;
}

describe('agent registry specialty fallback', () => {
  it('adapts cross-specialty agents when a specialty has no dedicated templates', async () => {
    const templates = await listTemplatesForSpecialty(mockSupabase({ nutricionista: NUTRI_ROWS }), 'medico');

    expect(templates.map((template) => template.kind)).toEqual(['resumo_manha', 'analise_adesao']);
    expect(templates[0]).toMatchObject({
      specialty: 'medico',
      name: 'Resumo Clínico da Manhã',
    });
    expect(templates.some((template) => template.kind === 'rascunho_plano')).toBe(false);
  });

  it('aplica matriz de acesso por plano para agentes', () => {
    expect(getAgentRequiredTier({ kind: 'resumo_manha', isPremium: false })).toBe('free');
    expect(getAgentRequiredTier({ kind: 'analise_adesao', isPremium: true })).toBe('pro');
    expect(getAgentRequiredTier({ kind: 'radar_oportunidade', isPremium: true })).toBe('pro');
    expect(getAgentRequiredTier({ kind: 'cobranca_educada', isPremium: true })).toBe('master');
    expect(getAgentRequiredTier({ kind: 'campanhas_inteligentes', isPremium: true })).toBe('master');
    expect(getAgentRequiredTier({ kind: 'copiloto_aprovacoes', isPremium: true })).toBe('master');

    expect(canAccessAgent('free', { kind: 'resumo_manha', isPremium: false })).toBe(true);
    expect(canAccessAgent('free', { kind: 'analise_adesao', isPremium: true })).toBe(false);
    expect(canAccessAgent('free', { kind: 'radar_oportunidade', isPremium: true })).toBe(false);
    expect(canAccessAgent('pro', { kind: 'analise_adesao', isPremium: true })).toBe(true);
    expect(canAccessAgent('pro', { kind: 'radar_oportunidade', isPremium: true })).toBe(true);
    expect(canAccessAgent('pro', { kind: 'cobranca_educada', isPremium: true })).toBe(false);
    expect(canAccessAgent('pro', { kind: 'campanhas_inteligentes', isPremium: true })).toBe(false);
    expect(canAccessAgent('master', { kind: 'cobranca_educada', isPremium: true })).toBe(true);
    expect(canAccessAgent('master', { kind: 'copiloto_aprovacoes', isPremium: true })).toBe(true);
    expect(canAccessAgent('free', { kind: 'cobranca_educada', isPremium: true }, true)).toBe(true);
  });
});
