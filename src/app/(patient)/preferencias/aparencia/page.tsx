import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ReduceMotionSection } from './_components/reduce-motion-section'

export default async function AparenciaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('reduce_motion_override')
    .eq('user_id', user.id)
    .maybeSingle()

  return (
    <div className="max-w-2xl mx-auto px-6 pt-10 md:pt-16 pb-40">
      <h1 className="font-syne text-3xl font-extrabold text-text-primary mb-6">Aparência</h1>
      <ReduceMotionSection initial={(profile?.reduce_motion_override ?? null) as 'off' | 'on' | null} />
    </div>
  )
}
