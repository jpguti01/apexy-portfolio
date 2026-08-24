'use client'

import { useRef, useState } from 'react'
import { Camera, FileVideo, X, AlertCircle } from 'lucide-react'

interface Props {
  value: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
}

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']
const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_BYTES = 50 * 1024 * 1024

export function WorkoutPhotoInput({ value, onChange, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    const isVideo = file.type.startsWith('video/')
    if (!ALLOWED.includes(file.type)) {
      setError('Use JPG, PNG, WebP, MP4, WebM ou MOV.')
      return
    }
    if (!isVideo && file.size > MAX_IMAGE_BYTES) {
      setError('Imagem maior que 8 MB.')
      return
    }
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setError('Vídeo maior que 50 MB.')
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(file))
    onChange(file)
  }

  function clear() {
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
    setError(null)
    onChange(null)
  }

  if (value && preview) {
    const isVideo = value.type.startsWith('video/')
    return (
      <div className="relative">
        { }
        {isVideo ? (
          <video
            src={preview}
            controls
            className="w-full max-h-72 object-cover rounded-xl border border-[var(--color-border)] bg-black"
          />
        ) : (
          <img
            src={preview}
            alt="Pré-visualização do treino"
            className="w-full max-h-72 object-cover rounded-xl border border-[var(--color-border)]"
          />
        )}
        <button
          type="button"
          onClick={clear}
          disabled={disabled}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white hover:bg-black/85 transition-colors disabled:opacity-50"
          aria-label="Remover mídia"
        >
          <X size={14} />
        </button>
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--material-control)] text-text-muted text-[12px] hover:border-[var(--color-border-mid)] hover:text-text-primary transition-colors disabled:opacity-50"
      >
        <span className="inline-flex items-center gap-1">
          <Camera size={14} />
          <FileVideo size={14} />
        </span>
        Adicionar foto ou vídeo
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handle}
        disabled={disabled}
      />
      {error && (
        <p className="text-[11px] text-danger mt-1.5 flex items-center gap-1">
          <AlertCircle size={11} /> {error}
        </p>
      )}
    </div>
  )
}
