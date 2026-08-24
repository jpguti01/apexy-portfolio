import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await supabase
    .from('specialist_messages')
    .update({
      status: 'seen',
      seen_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'sent')

  return NextResponse.json({ ok: true })
}
