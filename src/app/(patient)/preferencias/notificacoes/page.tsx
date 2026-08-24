import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PushSettingsSection } from './_components/push-settings-section'
import { WeeklyRecapToggle } from './_components/weekly-recap-toggle'

export const dynamic = 'force-dynamic'

export default async function NotificacoesPreferenciasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profilePush } = await supabase
    .from('profiles')
    .select('push_opt_in, push_checkin_reminder_enabled, push_streak_at_risk_enabled, push_quest_available_enabled, weekly_recap_enabled')
    .eq('user_id', user.id)
    .maybeSingle()

  return (
    <div data-design="2.0" className="pb-40">
      <div className="sticky top-0 z-30 backdrop-blur-md bg-app-glass border-b border-[var(--color-hairline)]">
        <div className="max-w-2xl mx-auto px-5 py-3 flex items-center gap-2">
          <Link
            href="/conta"
            className="w-9 h-9 -ml-2 rounded-full hover:bg-[var(--material-active)] flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-syne text-base font-bold text-text-primary">Preferências de notificação</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 pt-5 space-y-4">
        <PushSettingsSection
          initialOptIn={profilePush?.push_opt_in ?? false}
          initialCheckin={profilePush?.push_checkin_reminder_enabled ?? true}
          initialStreak={profilePush?.push_streak_at_risk_enabled ?? true}
          initialQuest={profilePush?.push_quest_available_enabled ?? true}
        />
        <WeeklyRecapToggle initialEnabled={profilePush?.weekly_recap_enabled ?? true} />
      </div>
    </div>
  )
}
