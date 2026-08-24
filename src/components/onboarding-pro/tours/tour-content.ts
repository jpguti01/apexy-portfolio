/**
 * Content for the 4 onboarding tours shown on Step 5 of the pro onboarding.
 * Each tour has 3-4 slides that auto-advance, totaling the duration shown
 * on the card (60s / 90s / 60s / 60s).
 */

import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard,
  BrainCircuit,
  TrendingUp,
  Globe,
  Bell,
  Zap,
  ShieldCheck,
  FolderOpen,
  Lightbulb,
  LineChart,
  Sparkles,
  Award,
  Target,
} from 'lucide-react'

export type TourVisualKind =
  | 'kpis-dashboard'
  | 'alerts'
  | 'quick-actions'
  | 'clinico-chat'
  | 'clinico-prompts'
  | 'clinico-audit'
  | 'clinico-context'
  | 'cfo-revenue'
  | 'cfo-insights'
  | 'cfo-forecast'
  | 'marketplace-profile'
  | 'marketplace-match'
  | 'marketplace-funnel'

export interface TourSlide {
  /** Section badge above the title (e.g. "operação", "clínico"). */
  kicker: string
  title: string
  description: string
  /** Inline icon for the slide tag. */
  icon: LucideIcon
  /** Which inline mock visual to render for this slide. */
  visual: TourVisualKind
}

export interface Tour {
  id: 'dashboard' | 'clinico' | 'cfo' | 'marketplace'
  label: string
  shortLabel: string
  /** Where the user lands when they finish this tour. */
  destination: string
  durationSec: number
  slides: TourSlide[]
}

export const TOURS: Record<Tour['id'], Tour> = {
  dashboard: {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    destination: '/dashboard',
    durationSec: 60,
    slides: [
      {
        kicker: '01 · KPIs do dia',
        title: 'Sua tela principal',
        description:
          'Quatro indicadores no topo: pacientes ativos, consultas confirmadas hoje, receita do mês e planos criados. Atualizam em tempo real conforme o seu dia anda.',
        icon: LayoutDashboard,
        visual: 'kpis-dashboard',
      },
      {
        kicker: '02 · Alertas clínicos',
        title: 'Você nunca perde um paciente',
        description:
          'Quem está sem check-in há 5+ dias aparece aqui automaticamente. Planos vencendo nos próximos 7 dias também. Clica e vai direto pra ficha.',
        icon: Bell,
        visual: 'alerts',
      },
      {
        kicker: '03 · Ações rápidas',
        title: 'Tudo a 1 clique',
        description:
          'Liberar horário, criar plano nutricional ou de treino, abrir o Apex Clínico — sem navegar pelo menu. Os atalhos aprendem o que você mais usa.',
        icon: Zap,
        visual: 'quick-actions',
      },
    ],
  },

  clinico: {
    id: 'clinico',
    label: 'Apex Clínico',
    shortLabel: 'Apex Clínico',
    destination: '/apex',
    durationSec: 90,
    slides: [
      {
        kicker: '01 · Copiloto IA',
        title: 'Cole, revise, salve',
        description:
          'Cola um plano, treino, exame ou anamnese — o Apex Clínico estrutura, sugere ajustes e gera follow-ups. Você fica no controle: nada é persistido sem você aprovar.',
        icon: BrainCircuit,
        visual: 'clinico-chat',
      },
      {
        kicker: '02 · Prompts curados',
        title: '8 atalhos prontos pro dia-a-dia',
        description:
          'Gerar plano cutting, recomp, interpretar exame, sugerir suplementação, estruturar anamnese, registrar composição… Os prompts já vêm com o tom da sua especialidade.',
        icon: Sparkles,
        visual: 'clinico-prompts',
      },
      {
        kicker: '03 · Audit log sempre visível',
        title: 'Toda ação rastreada',
        description:
          'Ações aprovadas pelo Apex aparecem no painel direito com horário e paciente. Conformidade clínica sem você ter que pensar nisso.',
        icon: ShieldCheck,
        visual: 'clinico-audit',
      },
      {
        kicker: '04 · Contexto carregado',
        title: 'Cada paciente é um briefing pronto',
        description:
          'Anamnese, check-ins de 30 dias, histórico de planos, stream de wearables e food logs do Apex Vision — tudo carregado quando você seleciona o paciente.',
        icon: FolderOpen,
        visual: 'clinico-context',
      },
    ],
  },

  cfo: {
    id: 'cfo',
    label: 'Apex CFO',
    shortLabel: 'Apex CFO',
    destination: '/ganhos',
    durationSec: 60,
    slides: [
      {
        kicker: '01 · Receita do mês',
        title: 'Pago, pendente, projetado',
        description:
          'Hero card mostra recebido + aguardando pagamento + projeção fim do mês. Comissão da plataforma já descontada. Tudo de qualquer pontinho da sua agenda.',
        icon: TrendingUp,
        visual: 'cfo-revenue',
      },
      {
        kicker: '02 · Insights da IA',
        title: 'A planilha pensa por você',
        description:
          'Comparativo mês-a-mês, concentração de receita por paciente, driver de consultas, sugestões de empacotamento (LTV). Tudo derivado dos seus dados — sem precisar de planilha.',
        icon: Lightbulb,
        visual: 'cfo-insights',
      },
      {
        kicker: '03 · Forecast 90 dias',
        title: 'Quanto você vai faturar',
        description:
          'Apex Twin cruza match score atual + sazonalidade + capacidade aberta da agenda e projeta uma faixa de pacientes e receita pros próximos 3 meses.',
        icon: LineChart,
        visual: 'cfo-forecast',
      },
    ],
  },

  marketplace: {
    id: 'marketplace',
    label: 'Marketplace pro',
    shortLabel: 'Marketplace',
    destination: '/preferencias',
    durationSec: 60,
    slides: [
      {
        kicker: '01 · Seu perfil público',
        title: 'Hero lime no apexy.app/atleta/seu-nome',
        description:
          'Avatar grande, stats prominentes (pacientes, NPS, anos), bio em primeira pessoa, especialidades em pills. É a vitrine que converte visualização em consulta.',
        icon: Globe,
        visual: 'marketplace-profile',
      },
      {
        kicker: '02 · Match score IA',
        title: 'Pacientes que combinam aparecem aqui',
        description:
          'Cada paciente que faz o quiz no Apex recebe um match% por especialista. Acima de 80% você recebe no inbox. Você decide se aceita 15min de try-before-you-buy.',
        icon: Target,
        visual: 'marketplace-match',
      },
      {
        kicker: '03 · Funil de conversão',
        title: 'Visualizações → leads → conversão',
        description:
          'Acompanhe quantos viram seu perfil nos últimos 7 dias e quantos viraram consulta. Sugestões de ajuste no perfil aumentam o match score gradualmente.',
        icon: Award,
        visual: 'marketplace-funnel',
      },
    ],
  },
}

export const TOUR_ORDER: Tour['id'][] = ['dashboard', 'clinico', 'cfo', 'marketplace']

export const TOUR_ICONS: Record<Tour['id'], LucideIcon> = {
  dashboard: LayoutDashboard,
  clinico: BrainCircuit,
  cfo: TrendingUp,
  marketplace: Globe,
}

export const TOUR_SUB: Record<Tour['id'], string> = {
  dashboard: 'Sua tela principal',
  clinico: 'Copiloto IA',
  cfo: 'Receita & previsão',
  marketplace: 'Otimize seu match',
}
