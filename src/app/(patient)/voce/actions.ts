'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function setProfileVisibilityAction(isPublic: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, error: 'unauthenticated' }

  const { error } = await supabase
    .from('profiles')
    .update({ is_public: isPublic })
    .eq('user_id', user.id)

  if (error) return { ok: false as const, error: error.message }

  revalidatePath('/voce')
  return { ok: true as const }
}
