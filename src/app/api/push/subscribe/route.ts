import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface Body {
  endpoint?: string
  keys?: { p256dh: string; auth: string }
  userAgent?: string
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as Body | null
  if (!body?.endpoint || !body?.keys?.p256dh || !body?.keys?.auth) {
    return NextResponse.json({ error: 'Bad request: invalid subscription' }, { status: 400 })
  }

  await supabase
    .from('push_subscriptions')
    .upsert(
      {
        user_id: user.id,
        endpoint: body.endpoint,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        user_agent: body.userAgent ?? null,
        enabled: true,
      },
      { onConflict: 'user_id,endpoint' },
    )

  await supabase
    .from('profiles')
    .update({ push_opt_in: true })
    .eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}
