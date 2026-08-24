import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface DoctorPlan {
  id: string;
  doctor_id: string;
  title: string;
  description: string | null;
  price_brl_cents: number;
  duration_min: number | null;
  is_featured: boolean;
  display_order: number;
  is_active: boolean;
}

export async function listDoctorPlans(
  supabase: SupabaseClient,
  doctorId: string,
): Promise<DoctorPlan[]> {
  const { data } = await supabase
    .from('doctor_plans')
    .select('id, doctor_id, title, description, price_brl_cents, duration_min, is_featured, display_order, is_active')
    .eq('doctor_id', doctorId)
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  return (data ?? []) as DoctorPlan[];
}

export async function listOwnPlans(
  supabase: SupabaseClient,
  doctorId: string,
): Promise<DoctorPlan[]> {
  // Inclui inativos (rascunhos) pro doctor gerenciar
  const { data } = await supabase
    .from('doctor_plans')
    .select('id, doctor_id, title, description, price_brl_cents, duration_min, is_featured, display_order, is_active')
    .eq('doctor_id', doctorId)
    .order('display_order', { ascending: true });
  return (data ?? []) as DoctorPlan[];
}

export interface PlanInput {
  title: string;
  description?: string | null;
  price_brl_cents: number;
  duration_min?: number | null;
  is_featured?: boolean;
  display_order?: number;
}

export async function upsertDoctorPlan(
  supabase: SupabaseClient,
  doctorId: string,
  planId: string | null,
  input: PlanInput,
): Promise<DoctorPlan> {
  if (planId) {
    const { data, error } = await supabase
      .from('doctor_plans')
      .update({
        title: input.title,
        description: input.description ?? null,
        price_brl_cents: input.price_brl_cents,
        duration_min: input.duration_min ?? null,
        is_featured: input.is_featured ?? false,
        display_order: input.display_order ?? 0,
      })
      .eq('id', planId)
      .eq('doctor_id', doctorId)
      .select()
      .single();
    if (error) throw new Error(`update_plan_failed: ${error.message}`);
    return data as DoctorPlan;
  }
  const { data, error } = await supabase
    .from('doctor_plans')
    .insert({
      doctor_id: doctorId,
      title: input.title,
      description: input.description ?? null,
      price_brl_cents: input.price_brl_cents,
      duration_min: input.duration_min ?? null,
      is_featured: input.is_featured ?? false,
      display_order: input.display_order ?? 0,
    })
    .select()
    .single();
  if (error) throw new Error(`insert_plan_failed: ${error.message}`);
  return data as DoctorPlan;
}

export async function deactivateDoctorPlan(
  supabase: SupabaseClient,
  doctorId: string,
  planId: string,
): Promise<void> {
  const { error } = await supabase
    .from('doctor_plans')
    .update({ is_active: false })
    .eq('id', planId)
    .eq('doctor_id', doctorId);
  if (error) throw new Error(`deactivate_plan_failed: ${error.message}`);
}
