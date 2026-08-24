import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/doctor/page-header'
import { type Reward } from '@/components/patient/conquistas/reward-card'
import { RecompensasView } from './_components/recompensas-view'

export default async function RecompensasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) redirect('/conquistas')

  const { data: rawRewards } = await supabase
    .from('patient_rewards')
    .select('id, reward_type, reward_payload, status, granted_at, expires_at, external_ref, created_at')
    .eq('patient_id', patient.id)
    .order('created_at', { ascending: false })

  const list = (rawRewards ?? []) as unknown as Reward[]

  return (
    <div data-design="2.0" className="max-w-3xl mx-auto px-4 md:px-6 pt-8 md:pt-10 pb-40">
      <PageHeader title="Recompensas" subtitle="Ganhos das suas conquistas e tiers" />
      <RecompensasView rewards={list} />
    </div>
  )
}
