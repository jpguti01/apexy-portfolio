import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface PortfolioRow {
  id: string;
  title: string;
  description: string | null;
  before_url: string | null;
  after_url: string;
  duration_label: string | null;
  consent_obtained: boolean;
  consent_acknowledged_at: string | null;
  status: 'draft' | 'published' | 'archived';
  display_order: number;
  created_at: string;
  updated_at: string;
}

export async function listOwnPortfolio(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<PortfolioRow[]> {
  const { data } = await supabase
    .from('doctor_portfolio')
    .select('id, title, description, before_url, after_url, duration_label, consent_obtained, consent_acknowledged_at, status, display_order, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  return (data ?? []) as PortfolioRow[];
}

export async function getOwnPortfolioById(
  supabase: SupabaseClient<Database>,
  doctorId: string,
  id: string,
): Promise<PortfolioRow | null> {
  const { data } = await supabase
    .from('doctor_portfolio')
    .select('id, title, description, before_url, after_url, duration_label, consent_obtained, consent_acknowledged_at, status, display_order, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .eq('id', id)
    .maybeSingle();
  return (data as PortfolioRow | null) ?? null;
}

export async function listPublishedPortfolio(
  supabase: SupabaseClient<Database>,
  doctorId: string,
  limit = 20,
): Promise<PortfolioRow[]> {
  const { data } = await supabase
    .from('doctor_portfolio')
    .select('id, title, description, before_url, after_url, duration_label, consent_obtained, consent_acknowledged_at, status, display_order, created_at, updated_at')
    .eq('doctor_id', doctorId)
    .eq('status', 'published')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as PortfolioRow[];
}
