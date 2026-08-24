'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, ArrowRight, Check, Loader2, Ruler, X } from 'lucide-react'

type Variant = 'primary' | 'secondary'

interface Props {
  label?: string
  variant?: Variant
}

type FieldKey =
  | 'weight_kg'
  | 'body_fat_pct'
  | 'muscle_mass_kg'
  | 'waist_cm'
  | 'hip_cm'
  | 'chest_cm'
  | 'arm_cm'
  | 'thigh_cm'

const FIELD_LABELS: Array<{ key: FieldKey; label: string; placeholder: string; unit: string }> = [
  { key: 'weight_kg', label: 'Peso', placeholder: '81.0', unit: 'kg' },
  { key: 'body_fat_pct', label: 'Gordura corporal', placeholder: '18.5', unit: '%' },
  { key: 'muscle_mass_kg', label: 'Massa magra', placeholder: '61.2', unit: 'kg' },
  { key: 'waist_cm', label: 'Cintura', placeholder: '82', unit: 'cm' },
  { key: 'hip_cm', label: 'Quadril', placeholder: '96', unit: 'cm' },
  { key: 'chest_cm', label: 'Torax', placeholder: '101', unit: 'cm' },
  { key: 'arm_cm', label: 'Braco', placeholder: '34', unit: 'cm' },
  { key: 'thigh_cm', label: 'Coxa', placeholder: '58', unit: 'cm' },
]

const EMPTY_VALUES: Record<FieldKey, string> = {
  weight_kg: '',
  body_fat_pct: '',
  muscle_mass_kg: '',
  waist_cm: '',
  hip_cm: '',
  chest_cm: '',
  arm_cm: '',
  thigh_cm: '',
}

function appToday(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

function normalizeDecimal(value: string): number | null {
  const cleaned = value.trim().replace(',', '.')
  if (!cleaned) return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : NaN
}

export function BodyMeasurementsButton({ label = 'Adicionar medidas', variant = 'primary' }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(appToday)
  const [values, setValues] = useState<Record<FieldKey, string>>(EMPTY_VALUES)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const hasAnyMeasure = useMemo(
    () => FIELD_LABELS.some(({ key }) => values[key].trim().length > 0),
    [values],
  )

  const buttonClass =
    variant === 'primary'
      ? 'mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 font-syne text-xs font-bold text-on-primary transition hover:scale-[1.02]'
      : 'inline-flex items-center gap-1.5 rounded-full border border-brand-primary/25 bg-brand-primary/[0.08] px-3 py-1.5 font-syne text-[11px] font-bold text-brand-primary transition hover:bg-brand-primary/[0.14]'

  function updateField(key: FieldKey, value: string) {
    setError(null)
    setSuccess(null)
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function close() {
    if (submitting) return
    setOpen(false)
  }

  async function submit() {
    setError(null)
    setSuccess(null)
    if (!hasAnyMeasure) {
      setError('Adicione pelo menos uma medida para salvar.')
      return
    }

    const payload: Record<string, unknown> = { recorded_at: date }
    for (const { key, label: fieldLabel } of FIELD_LABELS) {
      const parsed = normalizeDecimal(values[key])
      if (Number.isNaN(parsed)) {
        setError(`Revise o campo "${fieldLabel}". Use apenas numeros.`)
        return
      }
      if (parsed !== null) payload[key] = parsed
    }
    if (notes.trim()) payload.notes = notes.trim()

    setSubmitting(true)
    try {
      const res = await fetch('/api/patient/body-composition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (body?.error === 'no_assigned_doctor') {
          throw new Error('Para entrar no historico clinico, suas medidas precisam de um especialista ativo.')
        }
        throw new Error(body?.error ?? 'save_failed')
      }

      setValues(EMPTY_VALUES)
      setNotes('')
      setDate(appToday())
      setSuccess('Medidas salvas e enviadas para validacao do especialista.')
      router.refresh()
      window.setTimeout(() => setOpen(false), 700)
    } catch (err) {
      setError(
        err instanceof Error && err.message !== 'save_failed'
          ? err.message
          : 'Nao foi possivel salvar agora. Tente novamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClass}>
        <Ruler size={13} />
        {label}
        <ArrowRight size={13} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar medidas corporais"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm md:items-center md:p-4"
          onClick={close}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-[22px] border border-[var(--color-border)] bg-surface shadow-2xl md:max-w-3xl md:rounded-[22px]"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[var(--color-border)] bg-surface px-5 py-4">
              <div>
                <p className="label-caps text-brand-primary">Auto-relato</p>
                <h2 className="font-syne text-xl font-extrabold text-text-primary">
                  Atualizar medidas
                </h2>
                <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-text-muted">
                  Registre medidas entre consultas. Elas aparecem como auto-relatadas ate o especialista validar.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                disabled={submitting}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-text-muted hover:text-text-primary disabled:opacity-50"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </header>

            <div className="space-y-5 p-5">
              <label className="block max-w-xs">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                  Data da medicao
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="mt-1 inp"
                />
              </label>

              <div className="rounded-[18px] border border-brand-primary/20 bg-brand-primary/[0.06] p-4">
                <div className="flex items-start gap-3">
                  <div className="apex-icon-tile">
                    <Activity size={16} className="text-brand-primary" />
                  </div>
                  <div>
                    <p className="font-syne text-sm font-bold text-text-primary">
                      O que o paciente pode medir?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-text-muted">
                      Peso e circunferencias fazem sentido para acompanhar tendencia. Gordura e massa magra entram quando vierem de balanca ou avaliacao confiavel.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {FIELD_LABELS.map(({ key, label: fieldLabel, placeholder, unit }) => (
                  <label key={key} className="block">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                      {fieldLabel}
                    </span>
                    <div className="mt-1 flex overflow-hidden rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] focus-within:border-brand-primary">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={values[key]}
                        onChange={(event) => updateField(key, event.target.value)}
                        placeholder={placeholder}
                        className="min-w-0 flex-1 bg-transparent px-3 py-3 font-syne text-sm font-bold text-text-primary outline-none placeholder:text-text-faint"
                      />
                      <span className="inline-flex w-11 items-center justify-center border-l border-[var(--color-border)] text-[10px] font-bold uppercase text-text-muted">
                        {unit}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                  Observacao opcional
                </span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="mt-1 inp min-h-[86px] resize-none"
                  maxLength={500}
                  placeholder="Ex: medida feita em jejum, balanca de bioimpedancia, fita na linha do umbigo..."
                />
              </label>

              {error && (
                <div className="rounded-[14px] border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-[14px] border border-brand-primary/30 bg-brand-primary/10 px-3 py-2 text-xs font-semibold text-brand-primary">
                  {success}
                </div>
              )}
            </div>

            <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-[var(--color-border)] bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-relaxed text-text-muted">
                O especialista ve a origem do registro antes de usar em conduta.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={close}
                  disabled={submitting}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-text-muted hover:text-text-primary disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={submitting || !hasAnyMeasure}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-5 py-2 font-syne text-xs font-bold text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  {submitting ? 'Salvando...' : 'Salvar medidas'}
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  )
}
