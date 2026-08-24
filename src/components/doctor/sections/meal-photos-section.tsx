'use client'

import { useState } from 'react'
import { Camera, X } from 'lucide-react'

export interface DoctorMealLog {
  id: string
  date: string
  meal_slot: string
  photo_path: string | null
  signed_url: string | null
  total_kcal: number
  total_protein_g: number
  total_carb_g: number
  total_fat_g: number
  notes: string | null
  confidence: string
  source: string
  logged_at: string
}

const SLOT_LABELS: Record<string, string> = {
  cafe: 'Café',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  outro: 'Outra',
}

function fmtDate(iso: string): string {
  // ISO yyyy-mm-dd → "8 de mai" formatado pra pt-BR
  const [y, m, d] = iso.split('-').map((s) => parseInt(s, 10))
  if (!y || !m || !d) return iso
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

function dayLabel(iso: string, todayIso: string): string {
  if (iso === todayIso) return 'Hoje'
  const today = new Date(todayIso + 'T12:00:00')
  const day = new Date(iso + 'T12:00:00')
  const diffDays = Math.round((today.getTime() - day.getTime()) / (24 * 60 * 60 * 1000))
  if (diffDays === 1) return 'Ontem'
  if (diffDays >= 2 && diffDays <= 6) {
    const dow = day.toLocaleDateString('pt-BR', { weekday: 'long' })
    return dow.charAt(0).toUpperCase() + dow.slice(1)
  }
  return fmtDate(iso)
}

export function MealPhotosSection({ mealLogs }: { mealLogs: DoctorMealLog[] }) {
  const [preview, setPreview] = useState<DoctorMealLog | null>(null)

  if (mealLogs.length === 0) {
    return (
      <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
        <Camera size={28} className="mx-auto text-text-muted mb-3" />
        <p className="text-sm font-medium text-text-primary">Sem refeições registradas ainda</p>
        <p className="mt-1 text-xs text-text-muted">
          Quando o paciente registrar refeições com foto, elas aparecem aqui agrupadas por dia.
        </p>
      </div>
    )
  }

  // Agrupa por data
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const groups = new Map<string, DoctorMealLog[]>()
  for (const log of mealLogs) {
    const list = groups.get(log.date) ?? []
    list.push(log)
    groups.set(log.date, list)
  }
  const sortedDays = Array.from(groups.keys()).sort((a, b) => b.localeCompare(a))

  return (
    <div className="space-y-5">
      {sortedDays.map((date) => {
        const logs = groups.get(date) ?? []
        const dayKcal = logs.reduce((sum, l) => sum + l.total_kcal, 0)
        return (
          <div
            key={date}
            className="bg-surface rounded-card border border-[var(--color-border)] p-4"
          >
            <header className="flex items-center justify-between mb-3">
              <div>
                <p className="font-syne text-sm font-bold text-text-primary">
                  {dayLabel(date, today)}
                </p>
                <p className="text-[11px] text-text-muted">{fmtDate(date)}</p>
              </div>
              <p className="text-xs text-text-muted">
                {logs.length} {logs.length === 1 ? 'refeição' : 'refeições'} ·{' '}
                <span className="text-text-primary">{Math.round(dayKcal)} kcal</span>
              </p>
            </header>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {logs.map((log) => {
                const slotLabel = SLOT_LABELS[log.meal_slot] ?? log.meal_slot
                return (
                  <button
                    key={log.id}
                    onClick={() => setPreview(log)}
                    className="group relative aspect-square overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--material-control)] transition-all hover:border-brand-primary/40 hover:shadow-lg"
                    aria-label={`${slotLabel} — ${Math.round(log.total_kcal)} kcal`}
                  >
                    {log.signed_url ? (

                      <img
                        src={log.signed_url}
                        alt={`${slotLabel} ${fmtDate(log.date)}`}
                        className="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-[1.04]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Camera size={20} className="text-text-muted" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-1.5">
                      <p className="text-[10px] font-bold text-white truncate">{slotLabel}</p>
                      <p className="text-[9px] text-white/80 truncate">
                        {Math.round(log.total_kcal)} kcal
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}

      {preview && <PhotoLightbox log={preview} onClose={() => setPreview(null)} />}
    </div>
  )
}

function PhotoLightbox({ log, onClose }: { log: DoctorMealLog; onClose: () => void }) {
  const slotLabel = SLOT_LABELS[log.meal_slot] ?? log.meal_slot
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${slotLabel} — ${fmtDate(log.date)}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-[16px] bg-surface border border-[var(--color-border)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>

        <div className="flex flex-col md:flex-row">
          <div className="relative aspect-square md:aspect-auto md:flex-1 md:max-w-[55%] bg-black">
            {log.signed_url ? (

              <img
                src={log.signed_url}
                alt={`${slotLabel} ${fmtDate(log.date)}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-text-muted">
                <Camera size={32} />
              </div>
            )}
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
                {slotLabel} · {fmtDate(log.date)}
              </p>
              <p className="font-syne text-xl font-extrabold text-text-primary mt-1">
                {Math.round(log.total_kcal)} kcal
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                Logado às {log.logged_at.slice(11, 16)} · {log.source} · confiança {log.confidence}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Macro label="Proteína" value={log.total_protein_g} unit="g" />
              <Macro label="Carbo" value={log.total_carb_g} unit="g" />
              <Macro label="Gordura" value={log.total_fat_g} unit="g" />
            </div>

            {log.notes && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted mb-1">
                  Notas
                </p>
                <p className="text-sm text-text-primary leading-relaxed">{log.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Macro({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="rounded-[12px] border border-[var(--color-border)] bg-[var(--material-control)] p-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">{label}</p>
      <p className="numeric mt-1 font-syne text-base font-bold text-text-primary">
        {Math.round(value)}
        <span className="ml-0.5 text-[10px] font-normal text-text-muted">{unit}</span>
      </p>
    </div>
  )
}
