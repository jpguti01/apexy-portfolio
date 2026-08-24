import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 })

  const { data: patient } = await supabase
    .from('patients')
    .select('id, subscription_tier, goal, target_weight_kg')
    .eq('profile_id', profile.id)
    .maybeSingle()

  if (!patient) return NextResponse.json({ error: 'no_patient' }, { status: 404 })

  const tier = (patient.subscription_tier ?? 'free') as 'free' | 'pro' | 'master'

  const [{ data: history }, usageData, { data: todayCheckin }] = await Promise.all([
    supabase
      .from('chat_histories')
      .select('id, role, content, created_at')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false })
      .limit(30)
      .then((res) => ({ data: (res.data ?? []).reverse() })),
    tier === 'free'
      ? supabase
          .from('nutri_chat_usage')
          .select('message_count')
          .eq('patient_id', patient.id)
          .eq('date', new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }))
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('daily_checkins')
      .select('weight_kg, water_ml, trained, mood')
      .eq('patient_id', patient.id)
      .eq('date', new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }))
      .maybeSingle(),
  ])

  const freeUsed = (usageData as { data: { message_count: number } | null })?.data?.message_count ?? 0

  return NextResponse.json({
    patientId: patient.id,
    name: profile.name ?? '',
    tier,
    freeUsed,
    freeLimit: 10,
    goal: patient.goal ?? null,
    targetWeightKg: patient.target_weight_kg ?? null,
    todayCheckin: todayCheckin ?? null,
    history: history ?? [],
  })
}
