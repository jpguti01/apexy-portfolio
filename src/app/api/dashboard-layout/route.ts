import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) return NextResponse.json({ layout: null })

  const { data: patient } = await supabase
    .from('patients')
    .select('dashboard_layout')
    .eq('profile_id', profile.id)
    .maybeSingle()

  return NextResponse.json({ layout: patient?.dashboard_layout ?? null })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null) as { layout?: DashboardLayout } | null
  if (!body?.layout || !Array.isArray(body.layout.panels)) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  for (const p of body.layout.panels) {
    if (typeof p.id !== 'string' || typeof p.hidden !== 'boolean' || typeof p.slot_index !== 'number') {
      return NextResponse.json({ error: 'Invalid panel shape' }, { status: 400 })
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await supabase
    .from('patients')
    .update({ dashboard_layout: body.layout as unknown as Database['public']['Tables']['patients']['Update']['dashboard_layout'] })
    .eq('profile_id', profile.id)

  return NextResponse.json({ ok: true })
}
