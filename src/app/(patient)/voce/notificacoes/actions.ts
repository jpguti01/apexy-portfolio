'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

async function resolveMyProfileId() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, profileId: null as string | null }
  const { data: prof } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  return { supabase, profileId: prof?.id ?? null }
}

export async function markAllReadAction() {
  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return { ok: false, error: 'unauthorized' as const }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', profileId)
    .is('read_at', null)

  if (error) return { ok: false, error: error.message }
  revalidatePath('/voce/notificacoes')
  revalidatePath('/voce')
  return { ok: true }
}

export async function markReadAction(notificationId: string) {
  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return { ok: false, error: 'unauthorized' as const }

  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('recipient_id', profileId)

  if (error) return { ok: false, error: error.message }
  revalidatePath('/voce/notificacoes')
  revalidatePath('/voce')
  return { ok: true }
}

export async function getUnreadCountAction(): Promise<number> {
  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return 0

  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', profileId)
    .is('read_at', null)

  return count ?? 0
}
