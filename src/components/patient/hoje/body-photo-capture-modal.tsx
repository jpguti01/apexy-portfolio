'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Check, ImageUp, Loader2, X } from 'lucide-react'

type Angle = 'front' | 'side' | 'back' | 'other'

const ANGLE_LABELS: Record<Angle, string> = {
  front: 'Frente',
  side: 'Lateral',
  back: 'Costas',
  other: 'Outra',
}

const ANGLE_HINTS: Record<Angle, string> = {
  front: 'De frente, braços ao lado, postura natural',
  side: 'De lado, perfil completo',
  back: 'De costas, espelhe a postura da frente',
  other: 'Detalhe ou ângulo livre',
}

const MAX_PHOTO_MB = 12

interface Props {
  open: boolean
  onClose: () => void
}

export function BodyPhotoCaptureModal({ open, onClose }: Props) {
  const router = useRouter()
  const [files, setFiles] = useState<Partial<Record<Angle, File>>>({})
  const [previews, setPreviews] = useState<Partial<Record<Angle, string>>>({})
  const [weight, setWeight] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadInputs = useRef<Record<Angle, HTMLInputElement | null>>({
    front: null,
    side: null,
    back: null,
    other: null,
  })
  const cameraInputs = useRef<Record<Angle, HTMLInputElement | null>>({
    front: null,
    side: null,
    back: null,
    other: null,
  })

  if (!open) return null

  const submittedCount = (Object.keys(files) as Angle[]).filter((a) => files[a]).length
  const canSubmit = submittedCount > 0 && !submitting

  function handleFile(angle: Angle, file: File | null) {
    if (!file) return
    setError(null)
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setError(`Foto acima de ${MAX_PHOTO_MB}MB. Tente uma menor.`)
      return
    }
    setFiles((prev) => ({ ...prev, [angle]: file }))
    // Cria preview blob URL (limpa o anterior pra não vazar)
    setPreviews((prev) => {
      if (prev[angle]) URL.revokeObjectURL(prev[angle]!)
      return { ...prev, [angle]: URL.createObjectURL(file) }
    })
  }

  function clearAngle(angle: Angle) {
    setPreviews((prev) => {
      if (prev[angle]) URL.revokeObjectURL(prev[angle]!)
      const next = { ...prev }
      delete next[angle]
      return next
    })
    setFiles((prev) => {
      const next = { ...prev }
      delete next[angle]
      return next
    })
    const uploadInput = uploadInputs.current[angle]
    const cameraInput = cameraInputs.current[angle]
    if (uploadInput) uploadInput.value = ''
    if (cameraInput) cameraInput.value = ''
  }

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true)
    setError(null)
    try {
      const fd = new FormData()
      for (const angle of Object.keys(files) as Angle[]) {
        const f = files[angle]
        if (f) fd.append(angle, f)
      }
      if (weight.trim()) fd.append('weight_kg', weight.trim())
      if (notes.trim()) fd.append('notes', notes.trim())

      const res = await fetch('/api/progress-photos', { method: 'POST', body: fd })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? 'falhou')
      }

      // Cleanup blob URLs antes de fechar
      for (const url of Object.values(previews)) {
        if (url) URL.revokeObjectURL(url)
      }
      router.refresh()
      onClose()
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'file_too_large'
          ? `Uma das fotos é muito grande (máx ${MAX_PHOTO_MB}MB).`
          : 'Não foi possível salvar. Tente novamente.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleClose() {
    if (submitting) return
    for (const url of Object.values(previews)) {
      if (url) URL.revokeObjectURL(url)
    }
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enviar fotos 360°"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 p-0 md:p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full md:max-w-3xl max-h-[94vh] overflow-y-auto rounded-t-[20px] md:rounded-[20px] bg-surface border border-[var(--color-border)] shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--color-border)] bg-surface px-5 py-4">
          <div>
            <p className="font-syne text-base font-extrabold text-text-primary">
              Enviar fotos 360°
            </p>
            <p className="text-[11px] text-text-muted">
              Upload em alta qualidade ou camera. Frente · lateral · costas (+ outra opcional).
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={submitting}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:text-text-primary disabled:opacity-50"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </header>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['front', 'side', 'back', 'other'] as Angle[]).map((angle) => {
              const preview = previews[angle]
              return (
                <div key={angle} className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                    {ANGLE_LABELS[angle]}
                  </p>
                  <button
                    type="button"
                    onClick={() => uploadInputs.current[angle]?.click()}
                    className="relative aspect-[3/4] w-full overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--material-control)] transition-all hover:border-brand-primary/40"
                  >
                    {preview ? (
                      <>
                        { }
                        <img
                          src={preview}
                          alt={ANGLE_LABELS[angle]}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-on-primary">
                          <Check size={12} strokeWidth={3} />
                        </div>
                      </>
                    ) : (
                      <>
                        <SilhouetteOverlay angle={angle} />
                        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-0.5 bg-gradient-to-t from-black/60 to-transparent p-2">
                          <ImageUp size={14} className="text-white" />
                          <span className="text-[9px] font-medium text-white/90">
                            Escolher foto
                          </span>
                        </div>
                      </>
                    )}
                  </button>
                  <p className="text-[9px] leading-tight text-text-faint">
                    {ANGLE_HINTS[angle]}
                  </p>
                  {preview && (
                    <button
                      type="button"
                      onClick={() => clearAngle(angle)}
                      className="text-[10px] text-text-muted hover:text-text-primary underline"
                    >
                      Trocar
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => uploadInputs.current[angle]?.click()}
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] font-semibold text-text-muted hover:border-brand-primary/30 hover:text-brand-primary"
                    >
                      <ImageUp size={11} />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputs.current[angle]?.click()}
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--color-border)] px-2 py-1 text-[10px] font-semibold text-text-muted hover:border-brand-primary/30 hover:text-brand-primary"
                    >
                      <Camera size={11} />
                      Camera
                    </button>
                  </div>
                  <input
                    ref={(el) => {
                      uploadInputs.current[angle] = el
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleFile(angle, e.target.files?.[0] ?? null)}
                  />
                  <input
                    ref={(el) => {
                      cameraInputs.current[angle] = el
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleFile(angle, e.target.files?.[0] ?? null)}
                  />
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                Peso (kg) — opcional
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                max="400"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="mt-1 inp"
                placeholder="ex: 78.4"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                Notas — opcional
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 inp"
                placeholder="ex: Após treino, sem máscara"
                maxLength={500}
              />
            </label>
          </div>

          {error && (
            <div className="rounded-[12px] border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>

        <footer className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-surface px-5 py-3">
          <p className="text-xs text-text-muted">
            {submittedCount === 0
              ? 'Adicione ao menos uma foto'
              : `${submittedCount} ${submittedCount === 1 ? 'foto pronta' : 'fotos prontas'}`}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-text-primary disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={submit}
              disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-syne text-xs font-bold bg-brand-primary text-on-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              {submitting ? 'Salvando...' : 'Salvar sessão'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function SilhouetteOverlay({ angle }: { angle: Angle }) {
  // SVG simples com forma humana ajudando o paciente a se posicionar.
  // Stroke leve em rgb(var(--color-primary-rgb) / 0.35).
  return (
    <svg
      viewBox="0 0 100 140"
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {angle === 'front' || angle === 'back' ? (
        // Frontal/costas: cabeça + tronco simétrico + pernas
        <g
          fill="none"
          stroke="rgb(var(--color-primary-rgb) / 0.35)"
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="50" cy="22" r="9" />
          <path d="M 36 38 Q 50 32 64 38 L 68 70 L 60 92 L 56 130 L 44 130 L 40 92 L 32 70 Z" />
          <path d="M 36 40 L 24 70 L 22 90" />
          <path d="M 64 40 L 76 70 L 78 90" />
        </g>
      ) : angle === 'side' ? (
        // Perfil
        <g
          fill="none"
          stroke="rgb(var(--color-primary-rgb) / 0.35)"
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="48" cy="22" r="9" />
          <path d="M 48 31 Q 54 40 56 60 Q 60 80 56 95 L 53 130 M 53 130 L 50 130" />
          <path d="M 56 60 L 50 80 L 46 92" />
        </g>
      ) : (
        // Other: ícone de câmera neutro
        <g
          fill="none"
          stroke="rgb(var(--color-primary-rgb) / 0.35)"
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(50,70)"
        >
          <rect x="-18" y="-12" width="36" height="24" rx="4" />
          <circle cx="0" cy="0" r="6" />
          <path d="M -10 -12 L -8 -16 L 8 -16 L 10 -12" />
        </g>
      )}
    </svg>
  )
}
