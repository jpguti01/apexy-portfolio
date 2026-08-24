import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { dispatchAppointmentReminders } from '@/lib/push'

const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const result = await dispatchAppointmentReminders(supabase)
  return NextResponse.json({ ok: true, ...result })
}
