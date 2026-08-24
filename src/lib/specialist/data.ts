import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { appDay } from '@/lib/date/app-day'
import { createAdminClient } from '@/lib/supabase/server'

export interface SpecialistContext {
  doctor: {
    id: string
    name: string
    specialty: string
    crn: string | null
    avatarUrl: string | null
    tagline: string | null
    tags: Array<{ slug: string; label: string; emoji: string | null }>
    /** Slug público pra montar links pro marketplace/agendamento. */
    publicSlug: string | null
    /** Telefone do nutri (formato BR sem +55). Usado pra link WhatsApp direto. */
    phone: string | null
  }
  /** Última atividade observável do nutri (revisão > view de check-in > null) */
  lastActivity: {
    type: 'plan_review' | 'checkin_view' | null
    at: string | null
    /** Texto pronto pra UI: "Revisou seu plano há 3 dias" */
    label: string | null
  }
  /** Cadência de revisão */
  lastReviewAt: string | null
  nextReviewDueAt: string | null  // last_reviewed_at + 30 dias OU plan.valid_from + 30 dias
  daysUntilNextReview: number | null
  /** Cota mensal de consulta */
  consultationsUsed: number
  consultationsAvailable: number  // 1 - used (clamped)
  consultationsQuotaMonth: string  // YYYY-MM corrente (lazy)
  /** Próxima consulta agendada, se houver */
  nextAppointment: { date: string; time: string; status: string } | null
}

export function computeLastActivityLabel(lastReviewAt: string | null): {
  type: 'plan_review' | 'checkin_view' | null
  at: string | null
  label: string | null
} {
  if (!lastReviewAt) return { type: null, at: null, label: null }
  const days = Math.floor((Date.now() - new Date(lastReviewAt).getTime()) / 86400000)
  const label = days === 0
    ? 'Revisou seu plano hoje'
    : days === 1
    ? 'Revisou seu plano ontem'
    : `Revisou seu plano há ${days} dias`
  return { type: 'plan_review' as const, at: lastReviewAt, label }
}

export async function getSpecialistContext(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<SpecialistContext | null> {
  const { data: patient } = await supabase
    .from('patients')
    .select('assigned_doctor_id, master_consultations_used_count, master_consultations_quota_month')
    .eq('id', patientId)
    .maybeSingle()

  if (!patient?.assigned_doctor_id) return null

  const doctorId = patient.assigned_doctor_id

  const [doctorRes, marketplaceRes, planRes, apptRes] = await Promise.all([
    supabase
      .from('doctors')
      .select(`
        id, specialty, crn, public_slug,
        profiles:profile_id(name, avatar_url, phone),
        doctor_settings(tagline, photo_url),
        doctor_tags(specialty_tags(slug, label, emoji))
      `)
      .eq('id', doctorId)
      .maybeSingle(),
    supabase
      .from('doctors_marketplace')
      .select(`
        id, specialty, crn, public_slug, profile_name, profile_avatar_url,
        settings_photo_url, settings_tagline, tags
      `)
      .eq('id', doctorId)
      .maybeSingle(),
    supabase
      .from('nutrition_plans')
      .select('id, valid_from, last_reviewed_at')
      .eq('patient_id', patientId)
      .order('valid_from', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('appointments')
      .select('slot:available_slots(date, time), status')
      .eq('patient_id', patientId)
      .eq('doctor_id', doctorId)
      .in('status', ['confirmed', 'aguardando_pagamento', 'pre_reservado'])
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  if (!doctorRes.data) return null

  let resolvedDoctor = doctorRes.data
  const rawProfile = Array.isArray(resolvedDoctor.profiles)
    ? resolvedDoctor.profiles[0]
    : resolvedDoctor.profiles
  const rawSettings = Array.isArray(resolvedDoctor.doctor_settings)
    ? resolvedDoctor.doctor_settings[0]
    : resolvedDoctor.doctor_settings

  // Assigned patients are allowed to see their own specialist identity. Some
  // installations keep the nested profile relations private under RLS, so the
  // server resolves only the already-assigned doctor as a scoped fallback.
  if (!rawProfile?.name || (!rawSettings?.photo_url && !rawProfile?.avatar_url)) {
    const { data: adminDoctor } = await createAdminClient()
      .from('doctors')
      .select(`
        id, specialty, crn, public_slug,
        profiles:profile_id(name, avatar_url, phone),
        doctor_settings(tagline, photo_url),
        doctor_tags(specialty_tags(slug, label, emoji))
      `)
      .eq('id', doctorId)
      .maybeSingle()
    if (adminDoctor) resolvedDoctor = adminDoctor
  }

  const docProfile = Array.isArray(resolvedDoctor.profiles)
    ? resolvedDoctor.profiles[0]
    : resolvedDoctor.profiles
  const doctorSettings = Array.isArray(resolvedDoctor.doctor_settings)
    ? resolvedDoctor.doctor_settings[0]
    : resolvedDoctor.doctor_settings
  const listedDoctor = marketplaceRes.data
  type RawDoctorTag = {
    specialty_tags:
      | { slug: string; label: string; emoji: string | null }
      | Array<{ slug: string; label: string; emoji: string | null }>
      | null
  }
  const relationTags = ((resolvedDoctor.doctor_tags ?? []) as RawDoctorTag[])
    .map((row) =>
      Array.isArray(row.specialty_tags)
        ? row.specialty_tags[0] ?? null
        : row.specialty_tags,
    )
    .filter((tag): tag is { slug: string; label: string; emoji: string | null } => !!tag)
  const listedTags = Array.isArray(listedDoctor?.tags)
    ? listedDoctor.tags.filter(
        (tag): tag is { slug: string; label: string; emoji: string | null } =>
          typeof tag === 'object' &&
          tag !== null &&
          !Array.isArray(tag) &&
          typeof tag.slug === 'string' &&
          typeof tag.label === 'string',
      )
    : []
  const tags = relationTags.length > 0 ? relationTags : listedTags

  // Cota mensal — lazy reset
  const currentMonth = new Date().toISOString().slice(0, 7)  // YYYY-MM
  const quotaMonth = patient.master_consultations_quota_month ?? currentMonth
  const used = quotaMonth === currentMonth ? (patient.master_consultations_used_count ?? 0) : 0

  // Cadência
  const lastReviewAt = planRes.data?.last_reviewed_at ?? null
  const baseDate = lastReviewAt ?? planRes.data?.valid_from ?? null
  const nextReviewDueAt = baseDate
    ? new Date(new Date(baseDate).getTime() + 30 * 86400000).toISOString()
    : null
  const daysUntilNextReview = nextReviewDueAt
    ? Math.ceil((new Date(nextReviewDueAt).getTime() - Date.now()) / 86400000)
    : null

  // Last activity label
  const lastActivity = computeLastActivityLabel(lastReviewAt)

  // Next appointment: created_at is not enough because an older row can point to
  // the nearest future slot. Sort by slot date/time after filtering past slots.
  const today = appDay()
  type AppointmentRow = {
    status: string | null
    slot: { date: string; time: string } | Array<{ date: string; time: string }> | null
  }
  const nextAppointment = ((apptRes.data as AppointmentRow[] | null) ?? [])
    .map((row) => {
      const slot = Array.isArray(row.slot) ? row.slot[0] : row.slot
      if (!slot || slot.date < today) return null
      return { date: slot.date, time: slot.time.slice(0, 5), status: row.status ?? 'confirmed' }
    })
    .filter((row): row is { date: string; time: string; status: string } => row !== null)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] ?? null

  return {
    doctor: {
      id: resolvedDoctor.id,
      name: docProfile?.name ?? listedDoctor?.profile_name ?? 'Especialista',
      specialty: resolvedDoctor.specialty ?? listedDoctor?.specialty ?? 'Nutricionista',
      crn: resolvedDoctor.crn ?? listedDoctor?.crn ?? null,
      avatarUrl:
        doctorSettings?.photo_url ??
        docProfile?.avatar_url ??
        listedDoctor?.settings_photo_url ??
        listedDoctor?.profile_avatar_url ??
        null,
      tagline: doctorSettings?.tagline ?? listedDoctor?.settings_tagline ?? null,
      tags,
      publicSlug: resolvedDoctor.public_slug ?? listedDoctor?.public_slug ?? null,
      phone: (docProfile as { phone?: string | null } | null)?.phone ?? null,
    },
    lastActivity,
    lastReviewAt,
    nextReviewDueAt,
    daysUntilNextReview,
    consultationsUsed: used,
    consultationsAvailable: Math.max(0, 1 - used),
    consultationsQuotaMonth: currentMonth,
    nextAppointment,
  }
}
