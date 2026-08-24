import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'
import { CONSENT_DOCUMENTS } from '@/lib/privacy/consent-documents'

const schema = z.object({
  document_type: z.enum(['terms_of_use', 'privacy_policy', 'whatsapp_marketing', 'health_data', 'sensitive_data']),
  terms_accepted: z.record(z.string(), z.unknown()),
})

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload', issues: parsed.error.issues }, { status: 400 })
  }

  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0].trim() : null

  const admin = createAdminClient()
  const { error } = await admin
    .from('consent_records')
    .insert({
      user_id: user.id,
      document_type: parsed.data.document_type,
      document_version: CONSENT_DOCUMENTS[parsed.data.document_type],
      terms_accepted: parsed.data.terms_accepted as Json,
      ip_address: ip,
      user_agent: req.headers.get('user-agent') ?? null,
    })

  if (error?.code === '23505') return NextResponse.json({ ok: true, existing: true })
  if (error) return NextResponse.json({ error: 'consent_write_failed' }, { status: 500 })

  return NextResponse.json({ ok: true }, { status: 201 })
}
