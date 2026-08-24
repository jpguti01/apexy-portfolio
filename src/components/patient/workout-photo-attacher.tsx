'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Check, X } from 'lucide-react'
import { WorkoutPhotoInput } from './workout-photo-input'

interface Props {
  patientId: string
  planId: string
  hasPhoto?: boolean
}

export function WorkoutPhotoAttacher({ planId, hasPhoto = false }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(hasPhoto)
  const [pending, start] = useTransition()

  function attach() {
    if (!photo) return
    setError(null)
    start(async () => {
      const form = new FormData()
      form.set('plan_id', planId)
      form.set('category', photo.type.startsWith('video/') ? 'exercise' : 'workout')
      form.set('title', photo.type.startsWith('video/') ? 'Vídeo de treino enviado' : 'Foto de treino enviada')
      form.set('file', photo)

      const res = await fetch('/api/workout/media', {
        method: 'POST',
        body: form,
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error === 'completion_not_found'
          ? 'Conclua o treino antes de anexar mídia.'
          : 'Falha ao enviar a mídia.')
        return
      }

      setSuccess(true)
      setOpen(false)
      setPhoto(null)
      router.refresh()
    })
  }

  if (success) {
    return (
      <p className="text-[11px] text-brand-primary flex items-center gap-1 mt-2">
        <Check size={11} /> Mídia enviada
      </p>
    )
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[11px] text-text-muted hover:text-brand-primary flex items-center gap-1 mt-2 transition-colors"
      >
        <Camera size={11} /> Adicionar mídia
      </button>
    )
  }

  return (
    <div className="mt-2 space-y-2">
      <WorkoutPhotoInput value={photo} onChange={setPhoto} disabled={pending} />
      {error && <p className="text-[11px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setPhoto(null)
            setError(null)
          }}
          disabled={pending}
          className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] text-text-muted border border-[var(--color-border)] rounded-input py-1.5 disabled:opacity-50"
        >
          <X size={11} /> Cancelar
        </button>
        <button
          type="button"
          onClick={attach}
          disabled={!photo || pending}
          className="flex-1 inline-flex items-center justify-center gap-1 text-[11px] font-medium bg-brand-primary text-on-primary rounded-input py-1.5 disabled:opacity-40"
        >
          {pending ? 'Enviando...' : 'Enviar mídia'}
        </button>
      </div>
    </div>
  )
}
