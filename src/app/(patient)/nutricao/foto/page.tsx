import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getDailySnapsQuota, type FoodLogTier } from '@/lib/food-log/limits'
import { FotoExperience } from './_components/foto-experience'

export const dynamic = 'force-dynamic'

export default async function NutricaoFotoPage() {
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
    .select('id, subscription_tier')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) redirect('/onboarding')

  const tier = (patient.subscription_tier ?? 'free') as FoodLogTier
  const quota = getDailySnapsQuota(tier)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const { data: usage } = await supabase
    .from('food_log_daily_usage')
    .select('count')
    .eq('patient_id', patient.id)
    .eq('date', today)
    .maybeSingle()
  const used = usage?.count ?? 0
  const remaining = Math.max(0, quota - used)

  return (
    <div data-design="2.0" className="min-h-[100dvh] flex flex-col max-w-2xl mx-auto w-full">
      <header className="flex items-center gap-3 pt-6 pb-4 px-5 border-b border-white/5">
        <Link
          href="/hoje"
          aria-label="Voltar"
          className="p-2 -ml-2 rounded-lg hover:bg-[var(--material-active)] text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="font-syne text-lg font-extrabold text-text-primary">Registrar refeição</h1>
          <p className="text-[11px] text-text-muted">{remaining} de {quota} fotos hoje</p>
        </div>
      </header>
      <FotoExperience tier={tier} quota={quota} remaining={remaining} />
    </div>
  )
}
