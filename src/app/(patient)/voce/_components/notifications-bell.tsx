import { createClient } from '@/lib/supabase/server'
import { RealtimeBell } from './realtime-bell'

export async function NotificationsBell() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: prof } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!prof) return null

  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', prof.id)
    .is('read_at', null)

  return <RealtimeBell profileId={prof.id} initialUnread={count ?? 0} />
}
