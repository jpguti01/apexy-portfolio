export interface SeedContentItem {
  id: string;
  title: string;
  kicker: string;
  description: string;
  creator: string;
  metric: string;
  tags: string[];
  cues: string[];
  accent: 'lime' | 'violet' | 'amber' | 'rose';
}

export const SEED_PULSE_CONTENT: SeedContentItem[] = [
  {
    id: 'seed-pulse-supino',
    title: 'Supino reto: barra no caminho certo',
    kicker: 'Dica rápida de supino',
    description: 'Escápulas firmes, punho neutro e descida controlada para ativar peito sem roubar no ombro.',
    creator: 'Equipe Apexy',
    metric: '0:32',
    tags: ['supino', 'peito', 'tecnica'],
    cues: ['Escápulas travadas', 'Pé no chão', 'Barra controlada'],
    accent: 'lime',
  },
  {
    id: 'seed-pulse-agachamento',
    title: 'Agachamento sem perder postura',
    kicker: 'Execução perfeita',
    description: 'Um modelo curto para mostrar amplitude, joelho acompanhando o pé e tronco estável.',
    creator: 'Equipe Apexy',
    metric: '0:41',
    tags: ['perna', 'força', 'mobilidade'],
    cues: ['Respira e trava', 'Desce em controle', 'Sobe empurrando o solo'],
    accent: 'lime',
  },
  {
    id: 'seed-pulse-remada',
    title: 'Remada curvada: costas trabalhando',
    kicker: 'Rotina de treino',
    description: 'Cotovelos para trás, coluna firme e pausa curta no pico para tirar o impulso da série.',
    creator: 'Equipe Apexy',
    metric: '0:28',
    tags: ['costas', 'hipertrofia', 'controle'],
    cues: ['Coluna neutra', 'Puxa com cotovelos', 'Pausa no topo'],
    accent: 'violet',
  },
];

export const SEED_RECIPE_CONTENT: SeedContentItem[] = [
  {
    id: 'seed-recipe-panqueca',
    title: 'Panqueca proteica de banana',
    kicker: 'Café da manhã',
    description: 'Aveia, ovo, banana e whey em uma receita rápida para bater macros sem complicar.',
    creator: '@_jpguti',
    metric: '32g proteína',
    tags: ['proteico', 'café', 'pre-treino'],
    cues: ['12 min', 'Poucos ingredientes', 'Boa saciedade'],
    accent: 'amber',
  },
  {
    id: 'seed-recipe-shake',
    title: 'Shake pós-treino cremoso',
    kicker: 'Receita rápida',
    description: 'Leite, cacau, whey e pasta de amendoim para recuperar energia com sabor de sobremesa.',
    creator: 'Equipe Apexy',
    metric: '5 min',
    tags: ['shake', 'pos-treino', 'prático'],
    cues: ['38g proteína', 'Sem fogão', 'Alta adesão'],
    accent: 'rose',
  },
];

export const SEED_WORKOUT_CONTENT: SeedContentItem[] = [
  {
    id: 'seed-workout-peito',
    title: 'Peito, ombro e tríceps em 45 min',
    kicker: 'Treino modelo',
    description: 'Estrutura de treino enxuta para quem quer sair da tela e executar com clareza.',
    creator: 'Equipe Apexy',
    metric: '45 min',
    tags: ['peito', 'push', 'hipertrofia'],
    cues: ['4 exercícios', 'Progressão simples', 'Descanso guiado'],
    accent: 'lime',
  },
  {
    id: 'seed-workout-fullbody',
    title: 'Full body para voltar ao ritmo',
    kicker: 'Rotina do dia',
    description: 'Base completa com movimentos grandes para destravar a semana sem inventar moda.',
    creator: '@_jpguti',
    metric: '35 min',
    tags: ['full-body', 'retorno', 'consistência'],
    cues: ['Corpo inteiro', 'RPE moderado', 'Ideal para reinício'],
    accent: 'lime',
  },
];
