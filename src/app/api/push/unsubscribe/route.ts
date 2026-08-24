import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface Body {
  endpoint?: string
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as Body | null

  if (body?.endpoint) {
    await supabase
      .from('push_subscriptions')
      .update({ enabled: false })
      .eq('user_id', user.id)
      .eq('endpoint', body.endpoint)
  } else {
    await supabase
      .from('push_subscriptions')
      .update({ enabled: false })
      .eq('user_id', user.id)

    await supabase
      .from('profiles')
      .update({ push_opt_in: false })
      .eq('user_id', user.id)
  }

  return NextResponse.json({ ok: true })
}
