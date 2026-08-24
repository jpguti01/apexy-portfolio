import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export function computeQuotaUpdate(input: {
  usedCount: number
  quotaMonth: string | null
  now: Date
}): { usedCount: number; quotaMonth: string } {
  const currentMonth = input.now.toISOString().slice(0, 7)
  if (input.quotaMonth !== currentMonth) {
    return { usedCount: 1, quotaMonth: currentMonth }
  }
  return { usedCount: input.usedCount + 1, quotaMonth: currentMonth }
}

/**
 * Incrementa o contador de cota Master pro paciente. Chamado no booking flow
 * quando o paciente é Master e está agendando com seu assigned_doctor.
 *
 * Lazy reset: se mês mudou, count vira 1.
 */
export async function incrementConsultationQuota(
  supabase: SupabaseClient<Database>,
  patientId: string,
  now: Date = new Date(),
): Promise<void> {
  const { data: patient } = await supabase
    .from('patients')
    .select('master_consultations_used_count, master_consultations_quota_month, subscription_tier, assigned_doctor_id')
    .eq('id', patientId)
    .maybeSingle()

  if (!patient || patient.subscription_tier !== 'master') return

  const update = computeQuotaUpdate({
    usedCount: patient.master_consultations_used_count ?? 0,
    quotaMonth: patient.master_consultations_quota_month ?? null,
    now,
  })

  await supabase
    .from('patients')
    .update({
      master_consultations_used_count: update.usedCount,
      master_consultations_quota_month: update.quotaMonth,
    })
    .eq('id', patientId)
}
