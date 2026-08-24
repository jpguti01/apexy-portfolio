export const STARTER_ENGINE_VERSION = 'starter_v1';

export type StarterLevel = 1 | 2 | 3 | 4 | 5;
export type TrainingEnvironment = 'bodyweight' | 'home_basic' | 'gym';

export const TRAINING_LEVELS: Record<StarterLevel, { name: string; description: string }> = {
  1: { name: 'Fundamentos', description: 'Técnica, adaptação e consistência.' },
  2: { name: 'Base', description: 'Rotina estável e progressão simples.' },
  3: { name: 'Progressão', description: 'Mais volume e divisão estruturada.' },
  4: { name: 'Performance', description: 'Maior especificidade e controle de esforço.' },
  5: { name: 'Avançado', description: 'Alta experiência, sem técnicas de risco automáticas.' },
};

export const NUTRITION_LEVELS: Record<StarterLevel, { name: string; description: string }> = {
  1: { name: 'Essencial', description: 'Horários, porções e escolhas simples.' },
  2: { name: 'Estrutura', description: 'Distribuição mais consistente ao longo do dia.' },
  3: { name: 'Consistência', description: 'Alternativas e metas diárias organizadas.' },
  4: { name: 'Estratégia', description: 'Ajustes de distribuição conforme objetivo e treino.' },
  5: { name: 'Precisão', description: 'Maior detalhamento, ainda sujeito a revisão profissional.' },
};

export function starterLevel(value: number | null | undefined, fallback: StarterLevel = 1): StarterLevel {
  if (value == null || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(5, Math.round(value))) as StarterLevel;
}

export function inferLevelFromActivity(activity: string | null | undefined): StarterLevel {
  const levels: Record<string, StarterLevel> = {
    sedentary: 1,
    light: 2,
    moderate: 3,
    intense: 4,
    athlete: 5,
  };
  return levels[activity ?? ''] ?? 1;
}
