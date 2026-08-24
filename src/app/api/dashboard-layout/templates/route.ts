// Dashboard Layout Templates — marketplace de layouts compartilháveis.
//
// GET  list templates (filtros: public, mine, popular)
// POST publish current layout as template (com nome + descrição)

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { DashboardLayout } from '@/lib/cockpit/edit-mode'

export const runtime = 'nodejs'

const PublishSchema = z.object({
  name: z.string().min(3).max(60),
  description: z.string().max(300).optional(),
  layout: z
    .object({
      panels: z.array(z.unknown()).min(1),
      version: z.number().optional(),
    })
    .passthrough(),
  is_public: z.boolean().default(true),
})

// ─── GET: lista templates ─────────────────────────────────────────────────
export async function GET(req: Request): Promise<NextResponse> {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const filter = url.searchParams.get('filter') ?? 'popular' // 'popular' | 'mine' | 'recent'
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 50)

  const admin = createAdminClient()

  type TemplateRow = {
    id: string
    name: string
    description: string | null
    layout_data: DashboardLayout
    copies_count: number
    author_profile_id: string
    created_at: string
  }

  let q = admin
    .from('dashboard_layout_templates' as never)
    .select('id, name, description, layout_data, copies_count, author_profile_id, created_at')
    .eq('is_public', true)
    .limit(limit)

  if (filter === 'mine') {
    const { data: profileRaw } = await sb
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()
    const profileId = (profileRaw as { id: string } | null)?.id
    if (!profileId) return NextResponse.json({ templates: [] })
    q = admin
      .from('dashboard_layout_templates' as never)
      .select('id, name, description, layout_data, copies_count, author_profile_id, created_at')
      .eq('author_profile_id', profileId)
      .limit(limit)
  } else if (filter === 'recent') {
    q = q.order('created_at', { ascending: false })
  } else {
    // popular (default)
    q = q.order('copies_count', { ascending: false })
  }

  const { data, error } = await q
  if (error) {
    return NextResponse.json({ error: 'query_failed', detail: error.message }, { status: 500 })
  }

  // Fetch author names em batch
  const rows = (data as TemplateRow[] | null) ?? []
  const authorIds = Array.from(new Set(rows.map((t) => t.author_profile_id)))
  const { data: authorsRaw } =
    authorIds.length > 0
      ? await admin.from('profiles').select('id, name, role').in('id', authorIds)
      : { data: [] }
  type AuthorRow = { id: string; name: string | null; role: string | null }
  const authorMap = new Map<string, { name: string | null; role: string | null }>()
  for (const a of (authorsRaw as AuthorRow[] | null) ?? []) {
    authorMap.set(a.id, { name: a.name, role: a.role })
  }

  return NextResponse.json({
    templates: rows.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      copies_count: t.copies_count,
      author_name: authorMap.get(t.author_profile_id)?.name ?? 'Anônimo',
      author_role: authorMap.get(t.author_profile_id)?.role ?? null,
      created_at: t.created_at,
      panels_count: Array.isArray(t.layout_data?.panels) ? t.layout_data.panels.length : 0,
    })),
  })
}

// ─── POST: publica template ───────────────────────────────────────────────
export async function POST(req: Request): Promise<NextResponse> {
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

  let body: z.infer<typeof PublishSchema>
  try {
    body = PublishSchema.parse(await req.json())
  } catch (err) {
    return NextResponse.json({ error: 'invalid_body', detail: String(err).slice(0, 400) }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: insertedRaw, error } = await admin
    .from('dashboard_layout_templates' as never)
    .insert({
      author_profile_id: profile.id,
      name: body.name,
      description: body.description ?? null,
      layout_data: body.layout,
      is_public: body.is_public,
    } as never)
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ error: 'insert_failed', detail: error.message }, { status: 500 })
  }
  const inserted = insertedRaw as { id: string } | null

  await admin.from('apex_audit').insert({
    profile_id: profile.id,
    scope: 'dashboard',
    tool_name: 'layout_template_published',
    tool_input: { template_id: inserted?.id, name: body.name, is_public: body.is_public },
    success: true,
  })

  return NextResponse.json({ template_id: inserted?.id })
}
