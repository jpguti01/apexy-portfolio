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

export async function toggleLikeAction(workoutCompletionId: string, currentlyLiked: boolean) {
  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return { ok: false, error: 'unauthorized' as const }

  if (currentlyLiked) {
    const { error } = await supabase
      .from('workout_likes')
      .delete()
      .eq('workout_completion_id', workoutCompletionId)
      .eq('profile_id', profileId)
    if (error) return { ok: false, error: error.message }
  } else {
    const { error } = await supabase
      .from('workout_likes')
      .insert({ workout_completion_id: workoutCompletionId, profile_id: profileId })
    if (error) return { ok: false, error: error.message }
  }
  revalidatePath('/voce/feed')
  revalidatePath('/voce/treino', 'layout')
  return { ok: true }
}

export async function addCommentAction(workoutCompletionId: string, content: string) {
  const trimmed = content.trim()
  if (trimmed.length === 0) return { ok: false, error: 'empty' as const }
  if (trimmed.length > 500) return { ok: false, error: 'too_long' as const }

  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return { ok: false, error: 'unauthorized' as const }

  const { data, error } = await supabase
    .from('workout_comments')
    .insert({
      workout_completion_id: workoutCompletionId,
      profile_id: profileId,
      content: trimmed,
    })
    .select('id, content, created_at')
    .single()

  if (error) return { ok: false, error: error.message }
  revalidatePath('/voce/feed')
  revalidatePath('/voce/treino', 'layout')
  return { ok: true, comment: data }
}

export async function deleteCommentAction(commentId: string) {
  const { supabase, profileId } = await resolveMyProfileId()
  if (!profileId) return { ok: false, error: 'unauthorized' as const }

  const { error } = await supabase
    .from('workout_comments')
    .delete()
    .eq('id', commentId)
    .eq('profile_id', profileId)

  if (error) return { ok: false, error: error.message }
  revalidatePath('/voce/feed')
  revalidatePath('/voce/treino', 'layout')
  return { ok: true }
}

export async function fetchCommentsAction(workoutCompletionId: string) {
  const supabase = await createClient()
  const { data: comments } = await supabase
    .from('workout_comments')
    .select('id, content, created_at, profile_id')
    .eq('workout_completion_id', workoutCompletionId)
    .order('created_at', { ascending: true })

  if (!comments || comments.length === 0) return { comments: [] }

  const profileIds = [...new Set(comments.map(c => c.profile_id))]
  const { data: profs } = await supabase
    .from('profiles')
    .select('id, user_id, name, avatar_url')
    .in('id', profileIds)

  const profById = new Map((profs ?? []).map(p => [p.id, p]))

  const { data: { user } } = await supabase.auth.getUser()
  const myProfileId = user
    ? (await supabase.from('profiles').select('id').eq('user_id', user.id).maybeSingle()).data?.id ?? null
    : null

  return {
    comments: comments.map(c => {
      const author = profById.get(c.profile_id)
      return {
        id: c.id,
        content: c.content,
        created_at: c.created_at,
        author_user_id: author?.user_id ?? '',
        author_name: author?.name ?? 'Atleta',
        author_avatar_url: author?.avatar_url ?? null,
        is_mine: c.profile_id === myProfileId,
      }
    }),
  }
}
