import { PrimaryPanel } from './primary-panel'

interface Props {
  name: string
  goal: string | null
  /** Greeting dinâmico do Apex. Quando null, usa fallback baseado em hora. */
  greeting?: string | null
}

function fallbackGreeting(name: string): string {
  const hour = new Date().getHours()
  const period = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  return `${period}, ${name.split(' ')[0]}`
}

export function WelcomePanel({ name, goal, greeting }: Props) {
  const text = greeting || fallbackGreeting(name)
  const date = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })

  return (
    <PrimaryPanel>
      <div className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.16em] font-bold text-text-muted flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-primary inline-block" />
          {date}
        </p>
        <h1 className="max-w-full break-words font-syne text-3xl font-extrabold leading-[1.12] text-text-primary xl:text-4xl">
          {text}
        </h1>
        {goal && (
          <p className="text-sm text-text-muted">
            Meta: <span className="text-text-primary font-medium">{goal}</span>
          </p>
        )}
      </div>
    </PrimaryPanel>
  )
}
