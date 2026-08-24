import {
  Bot,
  Frown,
  HeartHandshake,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserX,
  Zap,
  type LucideIcon,
} from 'lucide-react'

interface PainPoint {
  pain: {
    icon: LucideIcon
    title: string
    text: string
  }
  solution: {
    icon: LucideIcon
    title: string
    text: string
  }
}

const PAIN_POINTS: PainPoint[] = [
  {
    pain: {
      icon: Frown,
      title: 'Plano alimentar genérico que ninguém segue',
      text: 'Tabela copiada de PDF, mesmo cardápio pra todo mundo, sem ajuste pra rotina ou paladar.',
    },
    solution: {
      icon: Sparkles,
      title: 'Plano montado pra você, ajustado todo mês',
      text: 'No Pro, um especialista monta seu plano olhando seu objetivo, restrições e dia a dia. No Master, ele revisa todo mês com você.',
    },
  },
  {
    pain: {
      icon: UserX,
      title: 'Especialista some depois que você paga',
      text: 'Você manda mensagem, ele responde 3 dias depois. Quando bate dúvida real, não tem pra quem perguntar.',
    },
    solution: {
      icon: HeartHandshake,
      title: 'Especialista dedicado + Apex IA 24/7',
      text: 'No Master, você escolhe seu nutri e fala direto com ele. Em qualquer plano, a Apex Nutri (IA) responde dúvidas no mesmo segundo, dia ou noite.',
    },
  },
  {
    pain: {
      icon: TrendingDown,
      title: 'Não sei se estou progredindo de verdade',
      text: 'Balança subiu? Desceu? E composição corporal? Sem dados objetivos, fica fácil desistir achando que nada está mudando.',
    },
    solution: {
      icon: TrendingUp,
      title: 'Composição corporal + check-in diário',
      text: 'Peso, sono, treino, humor — todo dia. Gordura, massa magra, gordura visceral acompanhados pelo especialista. Gráficos mostram pra onde você está indo.',
    },
  },
  {
    pain: {
      icon: Zap,
      title: 'App vira cobrança que você esquece',
      text: 'Mensalidade descontada, app abandonado. Você paga e não usa porque nada te puxa de volta.',
    },
    solution: {
      icon: Bot,
      title: 'Engajamento que vira economia',
      text: 'Cada check-in, refeição marcada e conquista vira tokens pra usar com a IA. Tiers de conquista desbloqueiam dias Pro grátis. Quanto mais você usa, mais o app paga você de volta.',
    },
  },
]

export function WhyApexy() {
  return (
    <div>
      <div className="mb-5">
        <h2 className="font-syne text-lg font-extrabold text-text-primary">
          Por que assinar o Apexy?
        </h2>
        <p className="text-sm text-text-muted mt-1">
          As dores que a gente resolve — e por que o jeito tradicional não estava funcionando.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {PAIN_POINTS.map((item, i) => (
          <PainCard key={i} item={item} />
        ))}
      </div>
    </div>
  )
}

function PainCard({ item }: { item: PainPoint }) {
  const PainIcon = item.pain.icon
  const SolutionIcon = item.solution.icon

  return (
    <div className="rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] overflow-hidden">
      {/* Pain (top half — subdued) */}
      <div className="px-5 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-bg)]/30">
        <div className="flex items-start gap-3">
          <span
            className="w-8 h-8 rounded-card flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgb(239 68 68 / 0.1)', color: 'rgb(239 68 68)' }}
          >
            <PainIcon size={15} strokeWidth={1.85} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-text-faint font-bold mb-1">
              A dor
            </p>
            <p className="font-syne text-sm font-bold text-text-primary leading-tight">
              {item.pain.title}
            </p>
            <p className="text-xs text-text-muted mt-1.5 leading-relaxed">{item.pain.text}</p>
          </div>
        </div>
      </div>

      {/* Solution (bottom half — branded) */}
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <span
            className="w-8 h-8 rounded-card flex items-center justify-center flex-shrink-0"
            style={{
              background: 'rgb(var(--color-primary-rgb) / 0.12)',
              color: 'rgb(var(--color-primary-rgb))',
            }}
          >
            <SolutionIcon size={15} strokeWidth={1.85} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-brand-primary font-bold mb-1">
              Como o Apexy resolve
            </p>
            <p className="font-syne text-sm font-bold text-text-primary leading-tight">
              {item.solution.title}
            </p>
            <p className="text-xs text-text-muted mt-1.5 leading-relaxed">
              {item.solution.text}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
