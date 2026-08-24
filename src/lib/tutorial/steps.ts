export type TourStep = {
  id: string;
  /** CSS selector para spotlight. Null = modal centralizado (sem spotlight). */
  target: string | null;
  /** Rota para navegar antes de mostrar. Se igual à atual, não navega. */
  route: string;
  title: string;
  body: string;
  /** Posição do tooltip relativa ao target. Default: bottom. */
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
};

export const PATIENT_STEPS: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    route: '/hoje',
    title: 'Bem-vindo ao APEXY',
    body: 'Em menos de 1 minuto você vê tudo que pode fazer por aqui. Pule a qualquer momento.',
    placement: 'center',
  },
  {
    id: 'menu',
    target: '[data-tour="nav-hoje"]',
    route: '/hoje',
    title: 'Seu dia',
    body: 'Check-in, streak, treino e refeições do dia — tudo num só lugar.',
    placement: 'right',
  },
  {
    id: 'meu-plano',
    target: '[data-tour="nav-meu-plano"]',
    route: '/hoje',
    title: 'Meu Plano',
    body: 'Dieta e treino completos em abas. Tudo o que seu nutri/personal montou para você.',
    placement: 'right',
  },
  {
    id: 'catalogo',
    target: '[data-tour="nav-catalogo"]',
    route: '/hoje',
    title: 'Catálogo da comunidade',
    body: 'Receitas, treinos e shorts criados por outros atletas e especialistas. Salve, curta e adicione ao seu dia com 1 toque.',
    placement: 'right',
  },
  {
    id: 'criar',
    target: '[data-tour="nav-criar"]',
    route: '/hoje',
    title: 'Crie e ganhe XP',
    body: 'Compartilhe seus treinos e receitas. Cada post vira conquistas, XP e te leva de Iniciante a Ápice.',
    placement: 'right',
  },
  {
    id: 'chat',
    target: '[data-tour="nav-suporte"]',
    route: '/hoje',
    title: 'Chat com o Apex',
    body: 'Coach IA para tirar dúvidas de treino e nutrição, registrar check-in pelo WhatsApp e te apoiar em tempo real.',
    placement: 'right',
  },
  {
    id: 'progresso',
    target: '[data-tour="nav-progresso"]',
    route: '/hoje',
    title: 'Seu Progresso',
    body: 'Evolução de peso, composição corporal, conquistas e XP — tudo em um só lugar. Suba de nível e desbloqueie troféus.',
    placement: 'right',
  },
  {
    id: 'voce',
    target: '[data-tour="nav-voce"]',
    route: '/hoje',
    title: 'Seu perfil',
    body: 'Dados pessoais, integrações com WhatsApp e configurações. Bora começar?',
    placement: 'right',
  },
  {
    id: 'finish-patient',
    target: null,
    route: '/hoje',
    title: 'Tudo pronto',
    body: 'Você pode refazer este tour a qualquer momento em Você → Ajuda. Bons treinos!',
    placement: 'center',
  },
];

export const DOCTOR_STEPS: TourStep[] = [
  {
    id: 'welcome-doctor',
    target: null,
    route: '/dashboard',
    title: 'Bem-vindo ao APEXY Pro',
    body: 'Em menos de 1 minuto você vê onde tudo acontece. Pule a qualquer momento.',
    placement: 'center',
  },
  {
    id: 'dashboard',
    target: '[data-tour="nav-dashboard"]',
    route: '/dashboard',
    title: 'Visão geral',
    body: 'Consultas do dia, faturamento, pacientes ativos e alertas — sua central de comando.',
    placement: 'right',
  },
  {
    id: 'pacientes',
    target: '[data-tour="nav-pacientes"]',
    route: '/dashboard',
    title: 'Seus pacientes',
    body: 'Ficha completa de cada um: histórico, exames, composição corporal e plano em vigor.',
    placement: 'right',
  },
  {
    id: 'agenda',
    target: '[data-tour="nav-agenda"]',
    route: '/dashboard',
    title: 'Agenda e slots',
    body: 'Configure horários, confirme consultas pagas via AbacatePay e gerencie cancelamentos com 1 clique.',
    placement: 'right',
  },
  {
    id: 'prescricoes',
    target: '[data-tour="nav-prescricoes"]',
    route: '/dashboard',
    title: 'Prescrições',
    body: 'Monte planos nutricionais por refeição com macros calculados e exporte para o paciente.',
    placement: 'right',
  },
  {
    id: 'alimentos',
    target: '[data-tour="nav-alimentos"]',
    route: '/dashboard',
    title: 'Base TACO',
    body: 'Tabela completa de alimentos brasileiros para montar dietas com macros corretos.',
    placement: 'right',
  },
  {
    id: 'clinico',
    target: '[data-tour="nav-clinico"]',
    route: '/dashboard',
    title: 'Apex Clínico',
    body: 'Assistente de IA para estruturar planos, registrar composição e anamnese. Tudo passa por revisão antes de salvar.',
    placement: 'right',
  },
  {
    id: 'pulse',
    target: '[data-tour="nav-pulse"]',
    route: '/dashboard',
    title: 'Pulse Live',
    body: 'Stream biométrico ao vivo dos seus pacientes — HRV, FC, sono e stress em tempo real (beta).',
    placement: 'right',
  },
  {
    id: 'studio',
    target: '[data-tour="nav-studio"]',
    route: '/dashboard',
    title: 'Apex Studio',
    body: 'Grave 30 segundos e a IA edita, legenda e gera 5 reels prontos pra Instagram, TikTok e YouTube Shorts (beta).',
    placement: 'right',
  },
  {
    id: 'palette',
    target: null,
    route: '/dashboard',
    title: 'Comando rápido — ⌘K',
    body: 'Aperte ⌘K (ou Ctrl+K) em qualquer tela pra buscar páginas, ações e atalhos. Pressione ? a qualquer momento pra ver todos os atalhos disponíveis.',
    placement: 'center',
  },
  {
    id: 'finish-doctor',
    target: null,
    route: '/dashboard',
    title: 'Pronto para atender',
    body: 'Você pode refazer este tour em Configurações. Bons atendimentos!',
    placement: 'center',
  },
];
