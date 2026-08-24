import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

interface ShipBody {
  tracking_code: string
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  // Auth: somente admin
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden — admin only' }, { status: 403 })
  }

  const body = (await request.json().catch(() => null)) as ShipBody | null
  if (!body?.tracking_code || body.tracking_code.trim().length === 0) {
    return NextResponse.json({ error: 'tracking_code obrigatório' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Valida que o reward existe e está em pending_shipping
  const { data: reward } = await admin
    .from('patient_rewards')
    .select('id, status, reward_type')
    .eq('id', id)
    .maybeSingle()

  if (!reward) return NextResponse.json({ error: 'reward não encontrado' }, { status: 404 })
  if (reward.reward_type !== 'physical') {
    return NextResponse.json({ error: 'reward não é físico' }, { status: 400 })
  }
  if (reward.status !== 'pending_shipping') {
    return NextResponse.json({
      error: `reward está em status ${reward.status}, esperado pending_shipping`,
    }, { status: 400 })
  }

  const { error: updateErr } = await admin
    .from('patient_rewards')
    .update({
      status: 'shipped',
      external_ref: body.tracking_code.trim(),
      notes: `Enviado por admin em ${new Date().toISOString()}`,
    })
    .eq('id', id)

  if (updateErr) {
    return NextResponse.json({ error: 'falha ao salvar' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, status: 'shipped' })
}
