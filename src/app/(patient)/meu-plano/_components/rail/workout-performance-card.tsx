import { Activity, BarChart3, Trophy } from 'lucide-react'
import type { Json } from '@/types/database'

type Exercise = {
  id: string
  name: string
}

type WorkoutPlan = {
  id: string
  title: string
  workout_plan_exercises: Exercise[]
}

type Completion = {
  id: string
  title?: string | null
  completed_at: string
  logs_json?: Json | null
}

type SetLog = {
  exerciseName?: string | null
  weightKg: number | null
  reps: number | null
}

type Logs = Record<string, SetLog[]>

function parseLogs(json: Json | null | undefined): Logs | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null
  const out: Logs = {}
  for (const [exerciseId, rawSets] of Object.entries(json)) {
    if (!Array.isArray(rawSets)) continue
    const sets: SetLog[] = []
    for (const raw of rawSets) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
      const item = raw as { [key: string]: Json | undefined }
      sets.push({
        exerciseName:
          typeof item.exerciseName === 'string'
            ? item.exerciseName
            : typeof item.name === 'string'
              ? item.name
              : typeof item.exercise === 'string'
                ? item.exercise
                : null,
        weightKg: typeof item.weightKg === 'number' ? item.weightKg : null,
        reps: typeof item.reps === 'number' ? item.reps : null,
      })
    }
    if (sets.length > 0) out[exerciseId] = sets
  }
  return Object.keys(out).length > 0 ? out : null
}

function volumeFromLogs(logs: Logs | null): number {
  if (!logs) return 0
  let total = 0
  for (const sets of Object.values(logs)) {
    for (const set of sets) {
      total += (set.weightKg ?? 0) * (set.reps ?? 0)
    }
  }
  return Math.round(total)
}

function startOfWeekMonday(): Date {
  const today = new Date()
  const dow = today.getDay()
  const diff = dow === 0 ? -6 : 1 - dow
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff, 0, 0, 0, 0)
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function shortKg(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}t`
  return `${value}kg`
}

export function PersonalRecordsCard({
  workoutPlans,
  completions,
}: {
  workoutPlans: WorkoutPlan[]
  completions: Completion[]
}) {
  const exerciseNames = new Map<string, string>()
  for (const plan of workoutPlans) {
    for (const exercise of plan.workout_plan_exercises) {
      exerciseNames.set(exercise.id, exercise.name)
    }
  }

  const fallbackNames = Array.from(exerciseNames.values())
  let fallbackIndex = 0
  const records = new Map<string, { exerciseId: string; name: string; weightKg: number; reps: number; score: number }>()
  for (const completion of completions) {
    const logs = parseLogs(completion.logs_json)
    if (!logs) continue
    for (const [exerciseId, sets] of Object.entries(logs)) {
      for (const set of sets) {
        const weightKg = set.weightKg ?? 0
        const reps = set.reps ?? 0
        const score = weightKg * reps
        if (score <= 0) continue
        const previous = records.get(exerciseId)
        if (!previous || score > previous.score) {
          records.set(exerciseId, {
            exerciseId,
            name:
              exerciseNames.get(exerciseId) ??
              set.exerciseName ??
              fallbackNames[fallbackIndex++] ??
              completion.title ??
              'Treino registrado',
            weightKg,
            reps,
            score,
          })
        }
      }
    }
  }

  const topRecords = Array.from(records.values()).sort((a, b) => b.score - a.score).slice(0, 3)
  const nextExercises = Array.from(exerciseNames.values()).slice(0, 3)

  return (
    <div className="apex-card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-syne text-sm font-bold">
        <Trophy size={14} className="text-brand-primary" />
        Recordes pessoais
      </h3>

      {topRecords.length > 0 ? (
        <div className="space-y-2">
          {topRecords.map((record) => (
            <div key={record.exerciseId} className="rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-2">
              <p className="truncate text-xs font-bold text-text-primary">{record.name}</p>
              <p className="mt-1 font-syne text-lg font-black leading-none text-brand-primary">
                {record.weightKg}kg
                <span className="ml-1 text-[11px] font-semibold text-text-muted">x {record.reps}</span>
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.03] p-3">
          <p className="text-xs font-semibold text-text-primary">PRs em construção</p>
          <p className="mt-1 text-[11px] leading-relaxed text-text-muted">
            Registre carga e repetições ao executar o treino para ativar seus recordes.
          </p>
          {nextExercises.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {nextExercises.map((name) => (
                <p key={name} className="truncate text-[11px] text-text-faint">
                  {name}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function WorkoutVolumeCard({ completions }: { completions: Completion[] }) {
  const weekStart = startOfWeekMonday()
  const values = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)
    return { label: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'][index], key: dayKey(date), volume: 0 }
  })

  for (const completion of completions) {
    const key = dayKey(new Date(completion.completed_at))
    const entry = values.find((value) => value.key === key)
    if (!entry) continue
    entry.volume += volumeFromLogs(parseLogs(completion.logs_json))
  }

  const total = values.reduce((sum, value) => sum + value.volume, 0)
  const max = Math.max(1, ...values.map((value) => value.volume))
  const points = values
    .map((value, index) => {
      const x = 8 + index * 28
      const y = 62 - (value.volume / max) * 42
      return `${x},${y}`
    })
    .join(' ')

  return (
    <div className="apex-card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-syne text-sm font-bold">
        <BarChart3 size={14} className="text-brand-teal" />
        Volume semanal
      </h3>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-syne text-3xl font-black leading-none text-text-primary">{shortKg(total)}</p>
          <p className="mt-1 text-[11px] text-text-muted">tonelagem registrada</p>
        </div>
        <span className="inline-flex h-8 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 text-[10px] font-bold text-text-muted">
          <Activity size={12} />
          Semana
        </span>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
        <svg viewBox="0 0 184 76" className="h-20 w-full" role="img" aria-label="Volume de treino da semana">
          <polyline points="8,62 176,62" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <polyline points={points} fill="none" stroke="rgb(212 245 106)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {values.map((value, index) => {
            const x = 8 + index * 28
            const y = 62 - (value.volume / max) * 42
            return (
              <g key={value.key}>
                <circle cx={x} cy={y} r="3" fill="rgb(212 245 106)" />
                <text x={x} y="75" textAnchor="middle" className="fill-text-muted text-[8px] font-bold">
                  {value.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {total === 0 && (
        <p className="mt-3 text-[11px] leading-relaxed text-text-muted">
          Execute um treino registrando cargas para o gráfico começar a ganhar vida.
        </p>
      )}
    </div>
  )
}
