import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').trim()
  const limit = Math.min(20, Math.max(1, parseInt(searchParams.get('limit') ?? '5', 10)))

  if (q.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const { data } = await supabase
    .from('food_library')
    .select('id, name, category, brand, calories')
    .ilike('name', `%${q}%`)
    .eq('is_public', true)
    .limit(limit)

  return NextResponse.json({ results: data ?? [] })
}
