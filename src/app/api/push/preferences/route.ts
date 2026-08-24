import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { TablesUpdate } from '@/types/database'

const ALLOWED_FIELDS = [
  'push_checkin_reminder_enabled',
  'push_streak_at_risk_enabled',
  'push_quest_available_enabled',
  'push_appointment_reminder_enabled',
  'weekly_recap_enabled',
] as const

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Bad request' }, { status: 400 })

  const update: TablesUpdate<'profiles'> = {}
  for (const field of ALLOWED_FIELDS) {
    if (typeof body[field] === 'boolean') {
      update[field] = body[field] as boolean
    }
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'No valid fields' }, { status: 400 })
  }

  await supabase
    .from('profiles')
    .update(update)
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}
