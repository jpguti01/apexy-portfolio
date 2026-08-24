import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export async function uploadWorkoutPhoto(
  supabase: SupabaseClient<Database>,
  patientId: string,
  file: File
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const ext = EXT_BY_TYPE[file.type] ?? 'jpg'
  const path = `${patientId}/${crypto.randomUUID()}.${ext}`

  const { error: upErr } = await supabase.storage
    .from('workout-photos')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' })

  if (upErr) return { ok: false, error: upErr.message }

  const { data } = supabase.storage.from('workout-photos').getPublicUrl(path)
  return { ok: true, url: data.publicUrl }
}
