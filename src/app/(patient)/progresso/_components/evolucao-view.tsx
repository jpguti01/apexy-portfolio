import { WeightChart } from '@/components/patient/weight-chart'
import { BiometricProfileCard } from '@/components/patient/biometric-profile-card'
import { PostureCard } from '@/components/patient/posture-card'
import { PlanAdjustmentTimeline } from '@/components/patient/plan-adjustment-timeline'
import { Droplets, Dumbbell, Utensils } from 'lucide-react'
import { moodLabel, moodColor } from '@/lib/checkin/mood-labels'
import { WeekStatsGrid } from '../../voce/_components/week-stats-grid'
import { ActivityChart } from '../../voce/_components/activity-chart'
import { StreakCalendar } from '../../voce/_components/streak-calendar'
import type { WeeklySnapshot } from '../page'

interface Props {
  profileName: string
  patient: {
    id: string
    birthDate: string | null
    goal: string | null
    observations: string | null
    heightCm: number | null
  }
  evolution: {
    checkins: Array<{
      date: string
      weight_kg: number | null
      sleep_hours: number | null
      trained: boolean | null
      mood: number | null
      water_ml: number | null
    }>
    bodyComps: Array<{
      recorded_at: string
      body_fat_pct: number | null
      muscle_mass_kg: number | null
      visceral_fat_level: number | null
    }>
    plans: Array<{ id: string; title: string; valid_from: string }>
    foodLogsByDate?: Record<string, number>
  }
  weeklySnapshot: WeeklySnapshot | null
}

export function EvolucaoView({ profileName, patient, evolution, weeklySnapshot }: Props) {
  const { checkins, bodyComps, plans, foodLogsByDate } = evolution
  const weightPoints = checkins.filter(
    (c): c is typeof c & { weight_kg: number } => typeof c.weight_kg === 'number',
  )
  const weights = weightPoints.map((c) => c.weight_kg)
  const minWeight = weights.length ? Math.min(...weights) : null
  const firstWeight = weights[0] ?? null
  const lastWeight = weights[weights.length - 1] ?? null
  const delta =
    firstWeight != null && lastWeight != null
      ? +(lastWeight - firstWeight).toFixed(1)
      : null
  const trainedDays = checkins.filter((c) => c.trained).length
  const currentWeightKg = lastWeight

  return (
    <div className="space-y-5">
      {weeklySnapshot && (
        <section className="space-y-4">
          <div>
            <p className="text-[11px] tracking-[0.14em] uppercase text-text-muted/80 font-syne font-semibold mb-2">
              Esta semana
            </p>
            <WeekStatsGrid
              minutes={weeklySnapshot.weekStats.minutes}
              workouts={weeklySnapshot.weekStats.workouts}
              calories={weeklySnapshot.weekStats.calories}
              meals={weeklySnapshot.weekStats.meals}
              checkins={weeklySnapshot.weekStats.checkins}
              waterMl={weeklySnapshot.weekStats.waterMl}
            />
          </div>

          <ActivityChart data={weeklySnapshot.chartData} />

          <StreakCalendar
            activeDates={weeklySnapshot.monthActiveDates}
            weeksStreak={weeklySnapshot.weeklyStreakWeeks}
            activitiesInStreak={weeklySnapshot.activitiesInStreak}
          />
        </section>
      )}

      <p className="text-[11px] tracking-[0.14em] uppercase text-text-muted/80 font-syne font-semibold pt-2">
        Últimos 60 dias
      </p>

      <BiometricProfileCard
        name={profileName}
        birthDate={patient.birthDate}
        heightCm={patient.heightCm}
        currentWeightKg={currentWeightKg}
        goal={patient.goal}
      />

      <PostureCard observations={patient.observations} />

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <p className="text-xs text-text-muted mb-1">Variação de peso</p>
          {delta != null ? (
            <p
              className={`text-xl font-bold ${
                delta < 0
                  ? 'text-brand-primary'
                  : delta > 0
                    ? 'text-danger'
                    : 'text-text-primary'
              }`}
            >
              {delta > 0 ? '+' : ''}
              {delta} kg
            </p>
          ) : (
            <p className="text-xl font-bold text-text-muted">—</p>
          )}
        </div>
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <p className="text-xs text-text-muted mb-1">Menor peso</p>
          <p className="text-xl font-bold text-text-primary">
            {minWeight != null ? `${minWeight} kg` : '—'}
          </p>
        </div>
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <p className="text-xs text-text-muted mb-1">Dias treinados</p>
          <p className="text-xl font-bold text-brand-primary">{trainedDays}</p>
        </div>
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-4">
          <p className="text-xs text-text-muted mb-1">Check-ins totais</p>
          <p className="text-xl font-bold text-text-primary">{checkins.length}</p>
        </div>
      </div>

      <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
        <p className="text-sm font-semibold text-text-primary mb-4">Evolução do Peso</p>
        {weightPoints.length < 2 ? (
          <p className="text-sm text-text-muted text-center py-6">
            Registre pelo menos 2 pesos para ver o gráfico.
          </p>
        ) : (
          <WeightChart
            data={weightPoints.map((c) => ({ date: c.date, weight: c.weight_kg }))}
          />
        )}
      </div>

      {bodyComps.length > 0 && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Composição Corporal</p>
          <div className="space-y-3">
            {bodyComps.map((bc) => (
              <div
                key={bc.recorded_at}
                className="border-b border-[var(--color-hairline)] last:border-0 pb-3 last:pb-0"
              >
                <p className="text-xs text-text-muted mb-2">
                  {new Date(bc.recorded_at).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Gordura', value: bc.body_fat_pct, unit: '%' },
                    { label: 'Músculo', value: bc.muscle_mass_kg, unit: 'kg' },
                    { label: 'Visceral', value: bc.visceral_fat_level, unit: 'nv' },
                  ].map(({ label, value, unit }) => (
                    <div key={label} className="text-center">
                      <p className="text-xs text-text-muted">{label}</p>
                      <p className="text-sm font-semibold text-text-primary mt-0.5">
                        {value != null ? `${value} ${unit}` : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {checkins.length > 0 && (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Registro Diário</p>
          <div className="space-y-1">
            {[...checkins].reverse().slice(0, 14).map((c) => (
              <div
                key={c.date}
                className="flex items-center justify-between py-2 border-b border-[var(--color-hairline)] last:border-0"
              >
                <span className="text-xs text-text-muted w-24 flex-shrink-0">
                  {new Date(c.date + 'T12:00:00').toLocaleDateString('pt-BR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
                <div className="flex items-center gap-3 justify-end flex-1">
                  {c.weight_kg != null && (
                    <span className="text-xs font-medium text-text-primary">{c.weight_kg} kg</span>
                  )}
                  {c.sleep_hours != null && (
                    <span className="text-xs text-text-muted">{c.sleep_hours}h</span>
                  )}
                  {(c.water_ml ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-brand-primary" title="Agua registrada">
                      <Droplets size={12} aria-hidden /> {((c.water_ml ?? 0) / 1000).toFixed(1)}L
                    </span>
                  )}
                  {c.trained && <Dumbbell size={12} className="text-brand-primary" aria-label="Treino registrado" />}
                  {foodLogsByDate && (foodLogsByDate[c.date] ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-brand-accent" title={`${foodLogsByDate[c.date]} refeicoes registradas`}><Utensils size={12} aria-hidden /> {foodLogsByDate[c.date]}</span>
                  )}
                  {c.mood != null && (
                    <span
                      className="text-xs font-medium"
                      style={{
                        color:
                          moodColor(c.mood) === 'gradient' ? 'var(--color-primary)' : moodColor(c.mood),
                      }}
                    >
                      {moodLabel(c.mood)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <PlanAdjustmentTimeline plans={plans} />
    </div>
  )
}

