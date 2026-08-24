import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export type SearchResultType = 'patient' | 'doctor' | 'food' | 'appointment'

export type SearchResult = {
  id: string
  type: SearchResultType
  title: string
  href: string
  icon: 'User' | 'Apple' | 'Calendar' | 'Stethoscope'
  subtitle?: string
}

type SearchBody = {
  query?: unknown
  scope?: unknown
}

type PatientSearchRow = {
  id: string
  subscription_tier: string | null
  profiles: { name: string | null; phone: string | null } | null
}

type DoctorSearchRow = {
  id: string
  specialty: string | null
  public_city: string | null
  profiles: { name: string | null } | null
}

type FoodSearchRow = {
  id: string
  name: string
  brand: string | null
  category: string | null
}

type AppointmentSearchRow = {
  id: string
  type: string
  status: string
  created_at: string
}

function cleanQuery(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 80) : ''
}

function includesScope(scope: unknown, type: SearchResultType): boolean {
  if (scope === 'all' || scope === undefined || scope === null) return true
  if (!Array.isArray(scope)) return false
  return scope.includes(type)
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => ({}))) as SearchBody
  const query = cleanQuery(body.query)
  const scope = body.scope

  if (query.length < 2) {
    return NextResponse.json({ results: [] satisfies SearchResult[] })
  }

  const results: SearchResult[] = []

  if (includesScope(scope, 'patient')) {
    const { data } = await supabase
      .from('patients')
      .select('id, subscription_tier, profiles!patients_profile_id_fkey!inner(name, phone)')
      .ilike('profiles.name', `%${query}%`)
      .limit(6)

    for (const row of ((data ?? []) as PatientSearchRow[])) {
      results.push({
        id: row.id,
        type: 'patient',
        title: row.profiles?.name ?? 'Paciente',
        subtitle: row.profiles?.phone ?? row.subscription_tier ?? undefined,
        href: `/pacientes/${row.id}`,
        icon: 'User',
      })
    }
  }

  if (includesScope(scope, 'doctor')) {
    const { data } = await supabase
      .from('doctors')
      .select('id, specialty, public_city, profiles!doctors_profile_id_fkey!inner(name)')
      .ilike('profiles.name', `%${query}%`)
      .limit(6)

    for (const row of ((data ?? []) as DoctorSearchRow[])) {
      results.push({
        id: row.id,
        type: 'doctor',
        title: row.profiles?.name ?? 'Profissional',
        subtitle: [row.specialty, row.public_city].filter(Boolean).join(' - ') || undefined,
        href: `/especialistas/${row.id}`,
        icon: 'Stethoscope',
      })
    }
  }

  if (includesScope(scope, 'food')) {
    const { data } = await supabase
      .from('food_library')
      .select('id, name, brand, category')
      .ilike('name', `%${query}%`)
      .eq('is_public', true)
      .limit(6)

    for (const row of ((data ?? []) as FoodSearchRow[])) {
      results.push({
        id: row.id,
        type: 'food',
        title: row.name,
        subtitle: row.brand ?? row.category ?? undefined,
        href: `/catalogo/buscar?q=${encodeURIComponent(row.name)}`,
        icon: 'Apple',
      })
    }
  }

  if (includesScope(scope, 'appointment')) {
    const { data } = await supabase
      .from('appointments')
      .select('id, type, status, created_at')
      .or(`type.ilike.%${query}%,status.ilike.%${query}%`)
      .order('created_at', { ascending: false })
      .limit(4)

    for (const row of ((data ?? []) as AppointmentSearchRow[])) {
      results.push({
        id: row.id,
        type: 'appointment',
        title: row.type,
        subtitle: row.status,
        href: '/agenda',
        icon: 'Calendar',
      })
    }
  }

  return NextResponse.json({ results: results.slice(0, 12) })
}
