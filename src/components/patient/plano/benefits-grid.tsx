import {
  Activity,
  Apple,
  CalendarCheck,
  Crown,
  Dumbbell,
  HeartPulse,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'

type PatientTier = 'free' | 'pro' | 'master'

interface Benefit {
  label: string
  description: string
  icon: LucideIcon
  unlockedAt: PatientTier
}

const BENEFITS: Benefit[] = [
  { label: 'Check-in diário', description: 'Peso, sono, treino e humor — todo dia.', icon: CalendarCheck, unlockedAt: 'free' },
  { label: 'Plano alimentar (IA)', description: 'Gerado automaticamente pela Apex IA.', icon: Apple, unlockedAt: 'free' },
  { label: 'Plano de treino (IA)', description: 'Gerado pela Apex IA com base no seu objetivo.', icon: Dumbbell, unlockedAt: 'free' },
  { label: 'Plano alimentar profissional', description: 'Montado por um especialista, com revisões.', icon: Sparkles, unlockedAt: 'pro' },
  { label: 'Composição corporal', description: 'Gordura, massa magra, gordura visceral — acompanhados pelo especialista.', icon: HeartPulse, unlockedAt: 'pro' },
  { label: 'Apex IA — uso ampliado', description: 'Mais mensagens com a IA Nutri por mês.', icon: MessageCircle, unlockedAt: 'pro' },
  { label: 'Suporte prioritário', description: 'Atendimento humano com fila preferencial.', icon: ShieldCheck, unlockedAt: 'pro' },
  { label: 'Especialista dedicado', description: 'Você escolhe; ele é só seu.', icon: Crown, unlockedAt: 'master' },
  { label: 'Consulta mensal', description: 'Revisão completa do plano, todo mês.', icon: Activity, unlockedAt: 'master' },
]

const TIER_ORDER: Record<PatientTier, number> = { free: 0, pro: 1, master: 2 }

export function BenefitsGrid({ tier }: { tier: PatientTier }) {
  const userLevel = TIER_ORDER[tier]
  const unlocked = BENEFITS.filter((b) => TIER_ORDER[b.unlockedAt] <= userLevel)
  const locked = BENEFITS.filter((b) => TIER_ORDER[b.unlockedAt] > userLevel)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-syne text-lg font-extrabold text-text-primary mb-3">
          O que você tem hoje
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {unlocked.map((b) => (
            <BenefitCard key={b.label} benefit={b} state="active" />
          ))}
        </div>
      </div>

      {locked.length > 0 && (
        <div>
          <h3 className="font-syne text-sm font-bold text-text-muted mb-3 uppercase tracking-wider">
            Disponível em planos superiores
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {locked.map((b) => (
              <BenefitCard key={b.label} benefit={b} state="locked" />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function BenefitCard({ benefit, state }: { benefit: Benefit; state: 'active' | 'locked' }) {
  const Icon = state === 'active' ? benefit.icon : Lock
  return (
    <div
      className="flex items-start gap-3 rounded-card border p-3.5"
      style={{
        borderColor: state === 'active' ? 'var(--color-border)' : 'var(--color-hairline)',
        background: state === 'active' ? 'var(--color-bg2)' : 'transparent',
        opacity: state === 'locked' ? 0.65 : 1,
      }}
    >
      <div
        className="w-9 h-9 rounded-card flex items-center justify-center flex-shrink-0"
        style={{
          background: state === 'active' ? 'rgb(var(--color-primary-rgb) / 0.12)' : 'var(--color-bg3)',
          color: state === 'active' ? 'rgb(var(--color-primary-rgb))' : 'var(--color-faint)',
        }}
      >
        <Icon size={16} strokeWidth={1.85} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-syne text-sm font-bold text-text-primary leading-tight">{benefit.label}</p>
        <p className="text-[11px] text-text-muted leading-relaxed mt-0.5">{benefit.description}</p>
      </div>
    </div>
  )
}
