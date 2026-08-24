import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface SparklinePoint {
  monthKey: string; // YYYY-MM
  monthLabel: string; // ex "Nov"
  avgStars: number | null;
  count: number;
}

const MONTH_LABELS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export async function getDoctorRatingSparkline(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<SparklinePoint[]> {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const { data: rows } = await supabase
    .from('doctor_reviews')
    .select('stars, created_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'visible')
    .gte('created_at', sixMonthsAgo.toISOString())
    .order('created_at', { ascending: true });

  const buckets: Record<string, { sum: number; count: number }> = {};
  for (const r of rows ?? []) {
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!buckets[key]) buckets[key] = { sum: 0, count: 0 };
    buckets[key].sum += r.stars;
    buckets[key].count += 1;
  }

  const points: SparklinePoint[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = buckets[key];
    points.push({
      monthKey: key,
      monthLabel: MONTH_LABELS_PT[d.getMonth()],
      avgStars: bucket && bucket.count > 0 ? bucket.sum / bucket.count : null,
      count: bucket?.count ?? 0,
    });
  }
  return points;
}
