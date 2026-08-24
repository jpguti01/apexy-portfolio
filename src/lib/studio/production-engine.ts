export type StudioTemplateId = 'technique' | 'protein-myths' | 'client-case' | 'quick-recipe' | 'trend-react' | 'compare';

export type StudioRecordingMode = 'teleprompter' | 'guided';

export type StudioPlatform = 'instagram' | 'tiktok' | 'youtube';

export interface StudioQuestion {
  id: string;
  prompt: string;
}

export interface StudioTemplate {
  id: StudioTemplateId;
  title: string;
  durationSeconds: number;
  label: string;
  hookOptions: string[];
  valuePromise: string;
  cta: string;
  script: string[];
  questions: StudioQuestion[];
  overlays: StudioOverlay[];
  bRoll: string[];
  tags: string[];
  trendSignal: string;
}

export interface StudioOverlay {
  label: string;
  detail: string;
  macros?: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface StudioPackage {
  title: string;
  description: string;
  caption: string;
  hashtags: string[];
  hook: string;
  overlays: StudioOverlay[];
  bRoll: string[];
  cuts: string[];
  viralScore: number;
  platforms: StudioPlatform[];
}

export interface StudioReadinessSignal {
  id: 'camera' | 'mic' | 'light' | 'noise' | 'framing';
  label: string;
  status: 'ok' | 'warn' | 'idle';
  detail: string;
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'technique',
    title: 'Explicar 1 tecnica em 30s',
    durationSeconds: 30,
    label: 'Hook + valor + CTA',
    hookOptions: [
      'Se voce faz isso no prato, seu resultado trava.',
      'Uma troca simples que melhora sua semana inteira.',
      'O erro silencioso que quase todo paciente comete.',
    ],
    valuePromise: 'Ensino rapido, direto e com chamada para consulta.',
    cta: 'Salve para testar hoje e me chame se quiser adaptar ao seu caso.',
    script: [
      'Abra com uma dor clara do paciente.',
      'Mostre a tecnica em uma frase simples.',
      'Diga quando usar e quando evitar.',
      'Feche com uma acao pequena para hoje.',
    ],
    questions: [
      { id: 'pain', prompt: 'Qual erro voce mais ve seus pacientes cometendo?' },
      { id: 'fix', prompt: 'Qual ajuste simples resolve esse erro?' },
      { id: 'proof', prompt: 'Que sinal mostra que a tecnica funcionou?' },
      { id: 'cta', prompt: 'Qual proximo passo o paciente deve tomar?' },
    ],
    overlays: [
      { label: 'Regra pratica', detail: '1 acao clara para aplicar hoje' },
      { label: 'Quando usar', detail: 'Antes da refeicao ou no planejamento semanal' },
    ],
    bRoll: ['Mesa de preparo', 'Checklist rapido', 'Close em refeicao real'],
    tags: ['nutricao', 'educacao-nutricional', 'rotina-saudavel'],
    trendSignal: 'Buscas por dicas praticas subiram nos ultimos 7 dias.',
  },
  {
    id: 'protein-myths',
    title: '3 mitos sobre proteina',
    durationSeconds: 45,
    label: 'Mitos em sequencia',
    hookOptions: [
      'Proteina nao e so para quem treina pesado.',
      'Tres frases sobre proteina que estao te confundindo.',
      'Se voce acredita nisso, pode estar comendo pior.',
    ],
    valuePromise: 'Quebra objeções comuns e aumenta autoridade.',
    cta: 'Compartilhe com alguem que ainda tem medo de proteina.',
    script: [
      'Liste o mito 1 e corrija em uma frase.',
      'Liste o mito 2 com exemplo de refeicao.',
      'Liste o mito 3 com criterio de individualizacao.',
      'Feche lembrando que quantidade depende do objetivo.',
    ],
    questions: [
      { id: 'myth1', prompt: 'Qual mito sobre proteina voce quer derrubar primeiro?' },
      { id: 'myth2', prompt: 'Qual exemplo real mostra o contrario?' },
      { id: 'myth3', prompt: 'Qual cuidado evita generalizacao perigosa?' },
      { id: 'cta', prompt: 'Como o paciente pode descobrir sua meta segura?' },
    ],
    overlays: [
      { label: '100g frango', detail: 'Base visual para explicar porcao', macros: { kcal: 165, protein: 31, carbs: 0, fat: 3 } },
      { label: '1 ovo', detail: 'Opcao simples para cafe da manha', macros: { kcal: 70, protein: 6, carbs: 1, fat: 5 } },
    ],
    bRoll: ['Prato com fonte proteica', 'Tabela simples de porcoes', 'Comparativo lanche x refeicao'],
    tags: ['proteina', 'hipertrofia', 'emagrecimento'],
    trendSignal: 'Topico recorrente em duvidas de pacientes iniciantes.',
  },
  {
    id: 'client-case',
    title: 'Antes e depois com consentimento',
    durationSeconds: 20,
    label: 'Case curto',
    hookOptions: [
      'O que mudou quando paramos de perseguir dieta perfeita.',
      'Esse resultado veio de consistencia, nao de radicalismo.',
      'Antes e depois tambem precisa mostrar processo.',
    ],
    valuePromise: 'Prova social com consentimento e foco no processo.',
    cta: 'Quer entender qual primeiro passo faz sentido para voce?',
    script: [
      'Contextualize o objetivo sem expor dados sensiveis.',
      'Mostre o primeiro obstaculo.',
      'Explique a decisao tecnica central.',
      'Feche com aprendizado do caso.',
    ],
    questions: [
      { id: 'context', prompt: 'Qual era a dificuldade inicial do paciente?' },
      { id: 'decision', prompt: 'Qual decisao sua destravou o caso?' },
      { id: 'result', prompt: 'Qual resultado pode ser mostrado com consentimento?' },
      { id: 'lesson', prompt: 'Qual aprendizado serve para outros pacientes?' },
    ],
    overlays: [
      { label: 'Consentimento', detail: 'Usar apenas dados autorizados' },
      { label: 'Processo', detail: 'Antes, decisao, consistencia, resultado' },
    ],
    bRoll: ['Linha do tempo', 'Check-ins aprovados', 'Grafico de adesao'],
    tags: ['case-real', 'evolucao', 'acompanhamento'],
    trendSignal: 'Cases com contexto convertem melhor que resultado isolado.',
  },
  {
    id: 'quick-recipe',
    title: 'Receita rapida com macros',
    durationSeconds: 60,
    label: 'Receita + tabela',
    hookOptions: [
      'Cafe da manha de hipertrofia sem complicar.',
      'Uma receita rapida para bater proteina sem enjoar.',
      'Essa receita resolve fome e praticidade ao mesmo tempo.',
    ],
    valuePromise: 'Entrega utilidade imediata e gera salvamentos.',
    cta: 'Salve e adapte as porcoes com seu nutricionista.',
    script: [
      'Mostre o prato final nos primeiros 3 segundos.',
      'Liste ingredientes e porcoes.',
      'Diga macros aproximados.',
      'Explique uma substituicao segura.',
      'Feche com contexto de uso.',
    ],
    questions: [
      { id: 'dish', prompt: 'Qual receita voce quer mostrar?' },
      { id: 'ingredients', prompt: 'Quais ingredientes entram no prato?' },
      { id: 'macros', prompt: 'Quais macros aproximados importam aqui?' },
      { id: 'swap', prompt: 'Qual substituicao ajuda quem tem restricao?' },
    ],
    overlays: [
      { label: 'Banana', detail: 'Energia rapida para pre-treino', macros: { kcal: 89, protein: 1, carbs: 23, fat: 0 } },
      { label: 'Iogurte natural', detail: 'Base proteica leve', macros: { kcal: 61, protein: 4, carbs: 5, fat: 3 } },
      { label: 'Aveia 30g', detail: 'Fibra e saciedade', macros: { kcal: 117, protein: 4, carbs: 20, fat: 2 } },
    ],
    bRoll: ['Ingredientes na bancada', 'Mistura no bowl', 'Macro card animado'],
    tags: ['receita-fit', 'macros', 'pre-treino'],
    trendSignal: 'Receitas com macros puxam salvamentos e leads qualificados.',
  },
  {
    id: 'trend-react',
    title: 'Reagir a tendencia nutricional',
    durationSeconds: 35,
    label: 'Trend tracker',
    hookOptions: [
      'Essa tendencia parece boa, mas tem uma pegadinha.',
      'Antes de copiar essa dieta do TikTok, veja isso.',
      'O que faz sentido e o que eu cortaria nessa trend.',
    ],
    valuePromise: 'Aproveita demanda social sem virar conteudo sensacionalista.',
    cta: 'Mande a trend que voce quer que eu analise.',
    script: [
      'Nomeie a trend de forma objetiva.',
      'Diga o que tem de util.',
      'Aponte o risco ou exagero.',
      'Mostre alternativa segura.',
    ],
    questions: [
      { id: 'trend', prompt: 'Qual trend voce quer analisar?' },
      { id: 'useful', prompt: 'O que nela pode fazer sentido?' },
      { id: 'risk', prompt: 'Onde mora o risco para o paciente comum?' },
      { id: 'safe', prompt: 'Qual alternativa voce recomenda?' },
    ],
    overlays: [
      { label: 'Sinal de alerta', detail: 'Promessa rapida sem individualizacao' },
      { label: 'Alternativa', detail: 'Troca segura e aplicavel' },
    ],
    bRoll: ['Print conceitual da trend', 'Selo mito ou fato', 'Checklist de seguranca'],
    tags: ['trend-nutricao', 'mito-ou-fato', 'tiktok-nutri'],
    trendSignal: 'Alta afinidade com TikTok, Reels e Shorts.',
  },
  {
    id: 'compare',
    title: 'Isso vs aquilo',
    durationSeconds: 30,
    label: 'Comparativo split',
    hookOptions: [
      'Suco natural ou suco de caixinha: qual faz sentido?',
      'A troca saudavel que nem sempre e melhor.',
      'Compare antes de demonizar qualquer alimento.',
    ],
    valuePromise: 'Template visual de comparacao para decisao pratica.',
    cta: 'Comente qual comparativo voce quer ver no proximo video.',
    script: [
      'Mostre os dois lados da tela.',
      'Compare calorias, saciedade e contexto.',
      'Explique a melhor escolha por objetivo.',
      'Feche sem terrorismo alimentar.',
    ],
    questions: [
      { id: 'left', prompt: 'Qual opcao vai do lado esquerdo?' },
      { id: 'right', prompt: 'Qual opcao vai do lado direito?' },
      { id: 'criteria', prompt: 'Quais criterios importam na decisao?' },
      { id: 'verdict', prompt: 'Qual e o veredito por contexto?' },
    ],
    overlays: [
      { label: 'Opcao A', detail: 'Sabor, praticidade e custo' },
      { label: 'Opcao B', detail: 'Calorias, fibras e saciedade' },
    ],
    bRoll: ['Tela dividida', 'Setas de troca', 'Resumo final em 3 bullets'],
    tags: ['comparativo', 'escolhas-inteligentes', 'educacao-alimentar'],
    trendSignal: 'Comparativos aumentam retencao por criar curiosidade imediata.',
  },
];

const DEFAULT_PLATFORMS: StudioPlatform[] = ['instagram', 'tiktok', 'youtube'];

export function getStudioTemplate(templateId: string): StudioTemplate {
  return STUDIO_TEMPLATES.find((template) => template.id === templateId) ?? STUDIO_TEMPLATES[0];
}

export function generateStudioPackage(
  template: StudioTemplate,
  mode: StudioRecordingMode,
  durationSeconds = template.durationSeconds,
): StudioPackage {
  const hook = template.hookOptions[0];
  const safeDuration = Math.max(1, Math.round(durationSeconds));
  const hashtags = normalizeHashtags([
    ...template.tags,
    mode === 'guided' ? 'video-guiado' : 'teleprompter-ia',
    safeDuration <= 35 ? 'reels30s' : 'conteudo-nutri',
  ]);
  const cuts = [
    'Remover pausas acima de 900ms',
    'Reduzir vicios de linguagem sem cortar raciocinio',
    'Manter cortes nos pontos de respiracao natural',
  ];

  return {
    title: template.title,
    description: [
      hook,
      template.valuePromise,
      template.cta,
    ].join('\n\n'),
    caption: `${hook} ${template.cta}`,
    hashtags,
    hook,
    overlays: template.overlays,
    bRoll: template.bRoll,
    cuts,
    viralScore: scoreStudioPackage(template, mode, safeDuration),
    platforms: DEFAULT_PLATFORMS,
  };
}

export function buildStudioPublicationHref(
  template: StudioTemplate,
  pkg: StudioPackage,
  source: 'studio' | 'editor' = 'studio',
): string {
  const params = new URLSearchParams();
  params.set('topic', pkg.title);
  params.set('angle', pkg.description);
  params.set('hashtags', pkg.hashtags.join(' '));
  params.set('source', source === 'studio' ? 'apex-studio' : 'apex-studio-editor');
  params.set('template', template.id);
  params.set('platforms', pkg.platforms.join(','));
  return `/marketplace/conteudo/videos/novo?${params.toString()}`;
}

export function computeStudioReadiness(input: {
  hasCamera: boolean;
  hasMic: boolean;
  brightness: number | null;
  audioLevel: number | null;
  hasFrame: boolean;
}): StudioReadinessSignal[] {
  const brightness = input.brightness ?? 0;
  const audio = input.audioLevel ?? 0;
  return [
    {
      id: 'camera',
      label: 'Camera',
      status: input.hasCamera ? 'ok' : 'idle',
      detail: input.hasCamera ? 'preview ativo' : 'aguardando permissao',
    },
    {
      id: 'mic',
      label: 'Mic',
      status: input.hasMic ? 'ok' : 'idle',
      detail: input.hasMic ? 'captando voz' : 'aguardando permissao',
    },
    {
      id: 'light',
      label: 'Luz',
      status: !input.hasCamera ? 'idle' : brightness >= 70 ? 'ok' : 'warn',
      detail: !input.hasCamera ? 'sem leitura' : brightness >= 70 ? 'iluminacao boa' : 'iluminacao baixa',
    },
    {
      id: 'noise',
      label: 'Ruido',
      status: !input.hasMic ? 'idle' : audio <= 42 ? 'ok' : 'warn',
      detail: !input.hasMic ? 'sem leitura' : audio <= 42 ? 'ambiente controlado' : 'ruido alto',
    },
    {
      id: 'framing',
      label: 'Enquadramento',
      status: input.hasFrame ? 'ok' : 'idle',
      detail: input.hasFrame ? 'rosto dentro da area segura' : 'centralize o rosto',
    },
  ];
}

export function normalizeHashtags(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
        .map((tag) => tag.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
        .map((tag) => tag.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''))
        .filter((tag) => tag.length >= 2),
    ),
  ).slice(0, 10);
}

export function scoreStudioPackage(
  template: StudioTemplate,
  mode: StudioRecordingMode,
  durationSeconds: number,
): number {
  const durationFit = Math.max(0, 18 - Math.abs(template.durationSeconds - durationSeconds));
  const hookBonus = Math.min(20, template.hookOptions[0].length > 30 ? 16 : 10);
  const visualBonus = Math.min(20, (template.overlays.length * 5) + (template.bRoll.length * 3));
  const modeBonus = mode === 'guided' ? 8 : 6;
  return Math.min(98, Math.round(46 + durationFit + hookBonus + visualBonus + modeBonus));
}
