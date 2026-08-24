// POST /api/dashboard-layout/collab/end
// Marca ended_at + opcional layout_snapshot da sessão atual.

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

const BodySchema = z.object({
  session_id: z.string().uuid(),
  layout_snapshot: z.unknown().optional(),
})

export async function POST(req: Request): Promise<NextResponse> {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: z.infer<typeof BodySchema>
  try {
    body = BodySchema.parse(await req.json())
  } catch (err) {
    return NextResponse.json({ error: 'invalid_body', detail: String(err).slice(0, 300) }, { status: 400 })
  }

  const { data: profileRaw } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  const profile = profileRaw as { id: string } | null
  if (!profile) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 })

  const admin = createAdminClient()
  // Only participants (patient or specialist) podem encerrar a session
  type SessionRow = { id: string; patient_profile_id: string; specialist_profile_id: string }
  const { data: sessionRaw } = await admin
    .from('dashboard_collab_sessions' as never)
    .select('id, patient_profile_id, specialist_profile_id')
    .eq('id', body.session_id)
    .maybeSingle()
  const session = sessionRaw as SessionRow | null
  if (!session) return NextResponse.json({ error: 'session_not_found' }, { status: 404 })
  if (session.patient_profile_id !== profile.id && session.specialist_profile_id !== profile.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const { error } = await admin
    .from('dashboard_collab_sessions' as never)
    .update({
      ended_at: new Date().toISOString(),
      layout_snapshot: body.layout_snapshot ?? null,
    } as never)
    .eq('id', body.session_id)
  if (error) {
    return NextResponse.json({ error: 'update_failed', detail: error.message.slice(0, 200) }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
