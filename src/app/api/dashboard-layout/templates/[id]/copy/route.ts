// POST /api/dashboard-layout/templates/[id]/copy
//
// Aplica um template como layout do paciente + incrementa copies_count.
// Usado pelo card "Aplicar" na marketplace de templates.

import { NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'

export const runtime = 'nodejs'

type Params = Promise<{ id: string }>

export async function POST(_req: Request, { params }: { params: Params }): Promise<NextResponse> {
  const { id } = await params
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profileRaw } = await sb
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  const profile = profileRaw as { id: string } | null
  if (!profile) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 })

  const admin = createAdminClient()

  // Carrega template
  type TemplateRow = {
    id: string
    layout_data: DashboardLayout
    is_public: boolean
    author_profile_id: string
    copies_count: number
  }
  const { data: tplRaw } = await admin
    .from('dashboard_layout_templates' as never)
    .select('id, layout_data, is_public, author_profile_id, copies_count')
    .eq('id', id)
    .maybeSingle()
  const tpl = tplRaw as TemplateRow | null
  if (!tpl) return NextResponse.json({ error: 'template_not_found' }, { status: 404 })
  // Privacy: só pode copiar público OU template próprio
  if (!tpl.is_public && tpl.author_profile_id !== profile.id) {
    return NextResponse.json({ error: 'template_private' }, { status: 403 })
  }

  // Aplica como dashboard_layout do paciente (patients.dashboard_layout)
  const { data: patientRaw } = await admin
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  const patient = patientRaw as { id: string } | null
  if (!patient) return NextResponse.json({ error: 'patient_not_found' }, { status: 404 })

  const { error: updateErr } = await admin
    .from('patients')
    .update({ dashboard_layout: tpl.layout_data as never })
    .eq('id', patient.id)
  if (updateErr) {
    return NextResponse.json({ error: 'update_failed', detail: updateErr.message }, { status: 500 })
  }

  // Increment copies_count
  await admin
    .from('dashboard_layout_templates' as never)
    .update({ copies_count: tpl.copies_count + 1 } as never)
    .eq('id', id)

  // Audit
  await admin.from('apex_audit').insert({
    profile_id: profile.id,
    scope: 'dashboard',
    tool_name: 'layout_template_copied',
    tool_input: { template_id: id, author_profile_id: tpl.author_profile_id },
    success: true,
  })

  return NextResponse.json({ ok: true, layout: tpl.layout_data })
}
