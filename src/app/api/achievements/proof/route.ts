// src/app/api/achievements/proof/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { submitProof } from '@/lib/achievements/proof-verifier'

const BodySchema = z.object({
  achievement_slug: z.string().min(1),
  proof_type: z.enum(['photo', 'manual_checkin']),
  photo_url: z.string().url().optional(),
  checkin_id: z.string().uuid().optional(),
}).strict()

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let json: unknown
  try { json = await request.json() } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const parsed = BodySchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_body', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 })

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  try {
    const result = await submitProof(supabase, patient.id, parsed.data.achievement_slug, {
      proof_type: parsed.data.proof_type,
      photo_url: parsed.data.photo_url,
      checkin_id: parsed.data.checkin_id,
    })
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: 'submit_failed', message: err instanceof Error ? err.message : 'unknown' },
      { status: 500 }
    )
  }
}
