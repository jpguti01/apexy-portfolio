'use client'

import { Camera, ImageIcon } from 'lucide-react'
import { useRef } from 'react'

export function PhotoCapture({
  onFile,
  remaining,
  quota,
}: {
  onFile: (f: File) => void
  remaining: number
  quota: number
}) {
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-border)] bg-app-bg2 p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-brand-accent/15 flex items-center justify-center mb-4">
          <Camera size={28} className="text-brand-accent" />
        </div>
        <h2 className="font-syne text-base font-extrabold text-text-primary">
          Posicione o prato na foto
        </h2>
        <p className="mt-2 text-sm text-text-muted max-w-xs mx-auto leading-relaxed">
          Centralize a refeição com boa iluminação. Apex identifica os alimentos e calcula os macros.
        </p>
      </div>

      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-brand-accent text-app-bg font-syne font-extrabold text-sm hover:opacity-90 transition-opacity"
        >
          <Camera size={18} /> Tirar foto
        </button>
        <button
          type="button"
          onClick={() => galleryInput.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl border border-[var(--color-border)] bg-app-bg2 text-text-primary font-syne font-bold text-sm hover:bg-[var(--material-control)] transition-colors"
        >
          <ImageIcon size={18} /> Escolher da galeria
        </button>
      </div>

      <p className="text-center text-xs text-text-muted">
        {remaining} de {quota} fotos restantes hoje
      </p>
    </div>
  )
}
