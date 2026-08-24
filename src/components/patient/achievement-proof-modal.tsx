// src/components/patient/achievement-proof-modal.tsx
'use client'

import { useState } from 'react'
import { X, Upload, Stethoscope } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Achievement } from '@/types/achievements'

interface Props {
  achievement: Achievement
  onClose: () => void
  onSubmitted: () => void
}

export function AchievementProofModal({ achievement, onClose, onSubmitted }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (achievement.proof_type === 'doctor_measured') {
    return (
      <Overlay onClose={onClose}>
        <div className="flex flex-col items-center text-center gap-4">
          <Stethoscope size={48} className="text-brand-accent" />
          <h2 className="font-syne text-xl font-bold">Aguardando medição</h2>
          <p className="text-sm text-text-muted">
            Esta conquista requer medição profissional. Na sua próxima consulta, o médico
            registrará e você receberá automaticamente.
          </p>
          <button
            onClick={onClose}
            className="bg-brand-accent text-app-bg font-syne text-sm font-bold px-6 py-2.5 rounded-card"
          >
            Entendi
          </button>
        </div>
      </Overlay>
    )
  }

  const handleSubmit = async () => {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const supabase = createClient()
      const path = `achievement-proofs/${achievement.slug}/${Date.now()}-${file.name}`
      const { error: upErr } = await supabase.storage.from('public').upload(path, file)
      if (upErr) throw upErr
      const { data: { publicUrl } } = supabase.storage.from('public').getPublicUrl(path)

      const res = await fetch('/api/achievements/proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          achievement_slug: achievement.slug,
          proof_type: 'photo',
          photo_url: publicUrl,
        }),
      })
      if (!res.ok) throw new Error('Falha ao enviar prova')
      onSubmitted()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro desconhecido')
    } finally {
      setUploading(false)
    }
  }

  return (
    <Overlay onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-syne text-lg font-bold">{achievement.title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="size-11 -mr-2 grid place-items-center"><X size={20} className="text-text-muted" /></button>
        </div>
        <p className="text-sm text-text-muted">{achievement.description}</p>
        <label className="flex flex-col items-center gap-2 border-2 border-dashed border-border-strong rounded-card p-6 cursor-pointer hover:border-brand-accent transition-colors">
          <Upload size={24} className="text-text-muted" />
          <span className="text-sm">{file ? file.name : 'Selecionar foto'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button
          onClick={handleSubmit}
          disabled={!file || uploading}
          className="bg-brand-accent text-app-bg font-syne text-sm font-bold px-6 py-2.5 rounded-card disabled:opacity-50"
        >
          {uploading ? 'Enviando...' : 'Enviar prova'}
        </button>
      </div>
    </Overlay>
  )
}

function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-app-bg2 border border-border-strong rounded-cardLg p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
