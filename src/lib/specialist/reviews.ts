import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export function validateReviewInput(input: { summary: string }): { ok: true } | { ok: false; error: string } {
  const s = input.summary.trim()
  if (!s) return { ok: false, error: 'Summary obrigatório' }
  if (s.length > 500) return { ok: false, error: 'Summary muito longo (max 500)' }
  return { ok: true }
}

export interface ReviewRow {
  id: string
  summary: string
  created_at: string
  doctor_name: string | null
}

export async function listReviewsForPatient(
  supabase: SupabaseClient<Database>,
  patientId: string,
  limit = 50,
): Promise<ReviewRow[]> {
  const { data } = await supabase
    .from('nutrition_plan_reviews')
    .select('id, summary, created_at, doctor:doctors(profiles:profile_id(name))')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data ?? []).map((r) => {
    const doc = Array.isArray(r.doctor) ? r.doctor[0] : r.doctor
    const docProf = doc?.profiles ? (Array.isArray(doc.profiles) ? doc.profiles[0] : doc.profiles) : null
    return {
      id: r.id,
      summary: r.summary,
      created_at: r.created_at,
      doctor_name: docProf?.name ?? null,
    }
  })
}

/**
 * Cria uma revisão de plano. Atualiza last_reviewed_at e incrementa review_count
 * no plano relacionado. Chamado pela API /api/specialist/reviews.
 *
 * Use service-role client (admin) — RLS bloqueia INSERT pra clients normais.
 */
export async function createReview(
  supabaseAdmin: SupabaseClient<Database>,
  input: { planId: string; doctorId: string; patientId: string; summary: string },
): Promise<{ ok: true; reviewId: string } | { ok: false; error: string }> {
  const validation = validateReviewInput({ summary: input.summary })
  if (!validation.ok) return { ok: false, error: validation.error }

  const now = new Date().toISOString()

  const { data: review, error: insertErr } = await supabaseAdmin
    .from('nutrition_plan_reviews')
    .insert({
      plan_id: input.planId,
      doctor_id: input.doctorId,
      patient_id: input.patientId,
      summary: input.summary.trim(),
      created_at: now,
    })
    .select('id')
    .single()

  if (insertErr || !review) return { ok: false, error: insertErr?.message ?? 'Falha ao criar revisão' }

  const { data: plan } = await supabaseAdmin
    .from('nutrition_plans')
    .select('review_count')
    .eq('id', input.planId)
    .single()

  await supabaseAdmin
    .from('nutrition_plans')
    .update({
      last_reviewed_at: now,
      review_count: (plan?.review_count ?? 0) + 1,
    })
    .eq('id', input.planId)

  return { ok: true, reviewId: review.id }
}
