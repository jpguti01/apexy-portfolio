import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { PHYSICAL_SKUS, type ShippingInfo } from '@/lib/rewards-engine/physical-skus'

const REQUIRED_FIELDS = [
  'recipient_name',
  'cep',
  'address',
  'number',
  'neighborhood',
  'city',
  'state',
  'phone',
] as const

interface ClaimBody {
  reward_id: string
  shipping: Partial<ShippingInfo>
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as ClaimBody | null
  if (!body?.reward_id || !body?.shipping) {
    return NextResponse.json({ error: 'reward_id e shipping obrigatórios' }, { status: 400 })
  }

  // Valida campos obrigatórios
  for (const field of REQUIRED_FIELDS) {
    const v = body.shipping[field]
    if (typeof v !== 'string' || v.trim().length === 0) {
      return NextResponse.json({ error: `Campo obrigatório: ${field}` }, { status: 400 })
    }
  }

  // Resolve patient_id
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!profile) return NextResponse.json({ error: 'profile não encontrado' }, { status: 404 })

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) return NextResponse.json({ error: 'patient não encontrado' }, { status: 404 })

  // Busca o reward — verifica ownership + status pending + tipo physical
  const { data: reward, error: rewardErr } = await supabase
    .from('patient_rewards')
    .select('id, status, reward_type, reward_payload, patient_id')
    .eq('id', body.reward_id)
    .eq('patient_id', patient.id)
    .maybeSingle()

  if (rewardErr || !reward) {
    return NextResponse.json({ error: 'reward não encontrado' }, { status: 404 })
  }
  if (reward.reward_type !== 'physical') {
    return NextResponse.json({ error: 'reward não é físico' }, { status: 400 })
  }
  if (reward.status !== 'pending') {
    return NextResponse.json({ error: `reward já está em status ${reward.status}` }, { status: 400 })
  }

  // Valida SKU + tamanho se necessário
  const sku = (reward.reward_payload as { sku?: string })?.sku
  const skuConfig = sku ? PHYSICAL_SKUS[sku] : null
  if (!skuConfig) {
    return NextResponse.json({ error: 'SKU desconhecido' }, { status: 400 })
  }
  if (skuConfig.needsSize && !body.shipping.size) {
    return NextResponse.json({ error: 'Tamanho obrigatório pra esse SKU' }, { status: 400 })
  }

  // Cooldown: paciente não pode resgatar mesmo SKU duas vezes em < cooldownDays
  const cooldownStart = new Date(Date.now() - skuConfig.cooldownDays * 24 * 60 * 60 * 1000).toISOString()
  const { count: recentClaims } = await supabase
    .from('patient_rewards')
    .select('*', { count: 'exact', head: true })
    .eq('patient_id', patient.id)
    .eq('reward_type', 'physical')
    .in('status', ['pending_shipping', 'shipped'])
    .gte('created_at', cooldownStart)
    .filter('reward_payload->>sku', 'eq', sku)

  if ((recentClaims ?? 0) > 0) {
    return NextResponse.json({
      error: `Cooldown de ${skuConfig.cooldownDays} dias ativo. Aguarde antes de resgatar mesmo brinde.`,
    }, { status: 429 })
  }

  // Atualiza reward_payload.shipping + status pending_shipping
  const shippingInfo: ShippingInfo = {
    recipient_name: body.shipping.recipient_name!,
    cep: body.shipping.cep!,
    address: body.shipping.address!,
    number: body.shipping.number!,
    complement: body.shipping.complement,
    neighborhood: body.shipping.neighborhood!,
    city: body.shipping.city!,
    state: body.shipping.state!,
    phone: body.shipping.phone!,
    size: body.shipping.size,
    notes: body.shipping.notes,
    submitted_at: new Date().toISOString(),
  }

  const updatedPayload = {
    ...(reward.reward_payload as Record<string, unknown>),
    shipping: shippingInfo as unknown,
  }

  const { error: updateErr } = await supabase
    .from('patient_rewards')
    .update({
      status: 'pending_shipping',
      reward_payload: updatedPayload as never,
      notes: `Resgatado em ${shippingInfo.submitted_at}`,
    })
    .eq('id', reward.id)

  if (updateErr) {
    return NextResponse.json({ error: 'falha ao salvar' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, status: 'pending_shipping' })
}
