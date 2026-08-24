import { NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

type Params = Promise<{ id: string }>

export async function GET(_req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const { id } = await params
  const sb = await createClient()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profileRaw } = await admin
    .from('profiles')
    .select('id, name, role')
    .eq('id', id)
    .maybeSingle()
  const profile = profileRaw as { id: string; name: string | null; role: string | null } | null
  if (!profile) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  return NextResponse.json({
    id: profile.id,
    name: profile.name ?? 'Anônimo',
    role: profile.role ?? 'patient',
  })
}
