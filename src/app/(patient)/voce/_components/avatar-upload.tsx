'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Camera } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  userId: string
  initialUrl: string
  initials: string
  size?: number
}

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const MAX_BYTES = 5 * 1024 * 1024

export function AvatarUpload({ userId, initialUrl, initials, size = 96 }: Props) {
  const router = useRouter()
  const [avatar, setAvatar] = useState(initialUrl)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setError(null)

    const ext = ALLOWED_TYPES[file.type]
    if (!ext) {
      setError('Use JPG, PNG ou WebP.')
      input.value = ''
      return
    }

    if (file.size > MAX_BYTES) {
      setError('Imagem maior que 5 MB.')
      input.value = ''
      return
    }

    const previewUrl = URL.createObjectURL(file)
    setAvatar(previewUrl)
    setUploading(true)

    const supabase = createClient()
    const stamp = Date.now()
    const path = `${userId}/avatar-${stamp}.${ext}`

    try {
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: false, cacheControl: '31536000' })

      if (uploadError) {
        setAvatar(initialUrl)
        setError('Não foi possível enviar a foto. Confira o formato ou tente outra imagem.')
        return
      }

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path)
      const publicUrl = `${urlData.publicUrl}?v=${stamp}`

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', userId)

      if (updateError) {
        setAvatar(initialUrl)
        setError('Foto enviada, mas não foi salva no perfil.')
        return
      }

      setAvatar(publicUrl)
      router.refresh()
    } finally {
      setUploading(false)
      URL.revokeObjectURL(previewUrl)
      input.value = ''
    }
  }

  return (
    <div className="relative group" style={{ width: size, height: size }}>
      {avatar ? (
        <img
          src={avatar}
          alt="Foto de perfil"
          className="w-full h-full rounded-full object-cover border-2 border-brand-primary-soft-40"
        />
      ) : (
        <div className="w-full h-full rounded-full bg-brand-primary-soft-10 border-2 border-brand-primary-soft-40 flex items-center justify-center">
          <span className="font-syne font-extrabold text-brand-primary" style={{ fontSize: size * 0.3 }}>
            {initials}
          </span>
        </div>
      )}

      <label className="absolute inset-0 rounded-full cursor-pointer flex items-center justify-center bg-black/0 hover:bg-black/55 transition-colors">
        <Camera
          size={size * 0.22}
          className="text-white opacity-0 group-hover:opacity-100 transition-opacity"
        />
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={uploading}
          onChange={handleUpload}
        />
      </label>

      <span
        aria-hidden
        className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-brand-primary border-2 border-[var(--color-bg)] flex items-center justify-center pointer-events-none shadow-md"
      >
        <Camera size={13} className="text-app-bg" />
      </span>

      {uploading && (
        <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] text-danger flex items-center gap-1">
          <AlertCircle size={10} /> {error}
        </div>
      )}
    </div>
  )
}
