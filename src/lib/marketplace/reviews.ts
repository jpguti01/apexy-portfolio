import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ReviewSort } from "./review-filters-url";

export interface DoctorReviewSummary {
  average: number;
  total: number;
  breakdown: { 1: number; 2: number; 3: number; 4: number; 5: number };
}

export interface DoctorReviewItem {
  id: string;
  display_name: string;
  stars: number;
  comment: string | null;
  photo_url: string | null;
  created_at: string;
  reply_text: string | null;
  reply_created_at: string | null;
  doctor_name: string;
}

export interface ReviewListOptions {
  sort?: ReviewSort;
  starsFilter?: number[];
  limit?: number;
  offset?: number;
}

export async function getDoctorReviewSummary(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<DoctorReviewSummary | null> {
  const { data, error } = await sb
    .from("doctor_reviews")
    .select("stars")
    .eq("doctor_id", doctorId)
    .eq("status", "published");
  if (error || !data || data.length === 0) return null;

  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of data) {
    const k = r.stars as 1 | 2 | 3 | 4 | 5;
    breakdown[k] = (breakdown[k] ?? 0) + 1;
    sum += r.stars;
  }
  const average = Math.round((sum / data.length) * 10) / 10;
  return { average, total: data.length, breakdown };
}

export async function listDoctorReviews(
  sb: SupabaseClient<Database>,
  doctorId: string,
  options: ReviewListOptions = {},
): Promise<DoctorReviewItem[]> {
  const sort = options.sort ?? "recent";
  const limit = options.limit ?? 5;
  const offset = options.offset ?? 0;

  let q = sb
    .from("doctor_reviews")
    .select(`
      id, display_name, stars, comment, photo_url, created_at,
      reply_text, reply_created_at,
      doctor:doctors ( profile:profiles!doctors_profile_id_fkey ( name ) )
    `)
    .eq("doctor_id", doctorId)
    .eq("status", "published");

  if (options.starsFilter && options.starsFilter.length > 0) {
    q = q.in("stars", options.starsFilter);
  }

  if (sort === "recent") q = q.order("created_at", { ascending: false });
  else if (sort === "oldest") q = q.order("created_at", { ascending: true });
  else if (sort === "highest") q = q.order("stars", { ascending: false }).order("created_at", { ascending: false });
  else q = q.order("stars", { ascending: true }).order("created_at", { ascending: false });

  q = q.range(offset, offset + limit - 1);

  const { data } = await q;
  type RowShape = {
    id: string; display_name: string; stars: number; comment: string | null; photo_url: string | null; created_at: string;
    reply_text: string | null; reply_created_at: string | null;
    doctor: { profile: { name: string } | { name: string }[] | null } | { profile: { name: string } | { name: string }[] | null }[] | null;
  };
  return ((data ?? []) as unknown as RowShape[]).map((r) => {
    const docWrap = Array.isArray(r.doctor) ? r.doctor[0] : r.doctor;
    const docProfile = docWrap?.profile && (Array.isArray(docWrap.profile) ? docWrap.profile[0] : docWrap.profile);
    return {
      id: r.id,
      display_name: r.display_name,
      stars: r.stars,
      comment: r.comment,
      photo_url: r.photo_url,
      created_at: r.created_at,
      reply_text: r.reply_text,
      reply_created_at: r.reply_created_at,
      doctor_name: docProfile?.name ?? "Profissional",
    };
  });
}

export async function countDoctorReviews(
  sb: SupabaseClient<Database>,
  doctorId: string,
  starsFilter?: number[],
): Promise<number> {
  let q = sb
    .from("doctor_reviews")
    .select("id", { count: "exact", head: true })
    .eq("doctor_id", doctorId)
    .eq("status", "published");

  if (starsFilter && starsFilter.length > 0) {
    q = q.in("stars", starsFilter);
  }

  const { count } = await q;
  return count ?? 0;
}
