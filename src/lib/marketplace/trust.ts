import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface TrustMetrics {
  total_reviews: number;
  verified_count: number; // reviews com appointment_id (sempre = total no nosso schema, mas calculamos)
  average: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  pct_5star: number;
}

export async function getTrustMetrics(
  supabase: SupabaseClient,
  doctorId: string,
): Promise<TrustMetrics> {
  const { data } = await supabase
    .from('doctor_reviews')
    .select('stars, appointment_id')
    .eq('doctor_id', doctorId)
    .eq('status', 'published');

  const rows = (data ?? []) as Array<{ stars: number | null; appointment_id: string | null }>;
  const total = rows.length;
  const verified = rows.filter((r) => r.appointment_id).length;

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of rows) {
    const s = r.stars as 1 | 2 | 3 | 4 | 5 | null;
    if (s != null && s >= 1 && s <= 5) {
      distribution[s] = (distribution[s] ?? 0) + 1;
      sum += s;
    }
  }

  return {
    total_reviews: total,
    verified_count: verified,
    average: total > 0 ? sum / total : 0,
    distribution,
    pct_5star: total > 0 ? (distribution[5] / total) * 100 : 0,
  };
}
