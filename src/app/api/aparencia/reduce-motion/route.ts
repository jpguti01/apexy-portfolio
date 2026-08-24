import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as { value?: 'off' | 'on' | null } | null
  if (!body) return NextResponse.json({ error: 'Bad request' }, { status: 400 })

  const value = body.value
  if (value !== null && value !== 'off' && value !== 'on') {
    return NextResponse.json({ error: 'Invalid value' }, { status: 400 })
  }

  await supabase
    .from('profiles')
    .update({ reduce_motion_override: value })
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}
