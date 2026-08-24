// src/lib/notifications/server.ts
import { createAdminClient } from '@/lib/supabase/server'
import { isNotificationCategory, type NotificationCategory } from './categories'

export interface CreateNotificationInput {
  userId: string
  profileId?: string
  category: NotificationCategory
  title: string
  body?: string
  href?: string
  icon?: string
}

/**
 * Erro lançado quando o Supabase rejeita o INSERT. Preserva `code`/`details`/`hint`
 * pra callers distinguirem fk violation (23503) vs unique violation (23505)
 * vs RLS denial (42501) etc.
 */
export class NotificationFeedError extends Error {
  code?: string
  details?: string
  hint?: string
  constructor(message: string, opts: { code?: string; details?: string; hint?: string } = {}) {
    super(message)
    this.name = 'NotificationFeedError'
    this.code = opts.code
    this.details = opts.details
    this.hint = opts.hint
  }
}

/**
 * Insere uma notificação na tabela `notification_feed` (inbox cross-domain).
 *
 * Requer service role: a RLS policy `owner_read` permite SELECT pro próprio
 * user, mas INSERT só passa via service role.
 *
 * Throws:
 * - `Error('categoria inválida: <v>')` se category fora do enum
 * - `NotificationFeedError` (com code/details/hint do Postgrest) se INSERT falhar
 */
export async function createNotification(input: CreateNotificationInput): Promise<void> {
  if (!isNotificationCategory(input.category)) {
    throw new Error(`categoria inválida: ${input.category}`)
  }

  const supabase = createAdminClient()
  const { error } = await supabase.from('notification_feed').insert({
    user_id: input.userId,
    profile_id: input.profileId ?? null,
    category: input.category,
    title: input.title,
    body: input.body ?? null,
    href: input.href ?? null,
    icon: input.icon ?? null,
  })

  if (error) {
    throw new NotificationFeedError(error.message, {
      code: error.code,
      details: error.details,
      hint: error.hint,
    })
  }
}
