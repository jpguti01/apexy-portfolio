import { Camera } from 'lucide-react'

interface FoodLogRow {
  id: string
  logged_at: string
  meal_slot: string | null
  total_kcal: number | null
  photo_path: string | null
}

const SLOT_LABEL: Record<string, string> = {
  cafe: 'Café',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  outro: 'Refeição',
}

export function TodayFoodLogList({ logs }: { logs: FoodLogRow[] }) {
  return (
    <section>
      <h2 className="font-syne text-sm font-extrabold text-text-primary mb-3 px-1">
        Registradas hoje
      </h2>
      <div className="space-y-2">
        {logs.map((l) => (
          <div
            key={l.id}
            className="flex items-center gap-3 p-3 rounded-2xl bg-surface border border-[var(--color-border)]"
          >
            <div className="w-10 h-10 rounded-lg bg-brand-primary/15 flex items-center justify-center flex-shrink-0">
              <Camera size={14} className="text-brand-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-text-primary">
                {SLOT_LABEL[l.meal_slot ?? 'outro'] ?? 'Refeição'}
              </p>
              <p className="text-xs text-text-muted">
                {new Date(l.logged_at).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'America/Sao_Paulo',
                })}
              </p>
            </div>
            <p className="text-sm font-syne font-bold text-brand-primary">
              {Math.round(l.total_kcal ?? 0)} kcal
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
